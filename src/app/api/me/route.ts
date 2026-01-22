import { NextRequest, NextResponse } from "next/server";
import { adminDb, adminAuth } from "@/lib/firebase-admin";
import { verifyAuth, unauthorizedResponse, serverErrorResponse } from "@/lib/api-utils";
import type { User, UserProfile } from "@/lib/types";

/**
 * GET /api/me
 * Get current user's profile, creating if doesn't exist
 * Requires authentication
 */
export async function GET(request: NextRequest) {
  try {
    // Verify authentication
    const uid = await verifyAuth(request);
    if (!uid) {
      return unauthorizedResponse();
    }

    // Get or create user document
    const userDoc = await adminDb.collection("users").doc(uid).get();
    const now = new Date().toISOString();

    let userData: User;

    if (userDoc.exists) {
      userData = userDoc.data() as User;
    } else {
      // Get user info from Firebase Auth
      const authUser = await adminAuth.getUser(uid);

      // Create new user document
      userData = {
        uid,
        displayName: authUser.displayName || "Anonymous",
        email: authUser.email || "",
        photoURL: authUser.photoURL || undefined,
        trustScore: 0.5, // Default trust score for new users
        reportsCount: 0,
        validationsCount: 0,
        createdAt: now,
        updatedAt: now,
      };

      await adminDb.collection("users").doc(uid).set(userData);
    }

    // Return public profile (don't expose trust score directly)
    const profile: UserProfile = {
      displayName: userData.displayName,
      trustScore: userData.trustScore, // In v1, we still return it but could hide in UI
      reportsCount: userData.reportsCount,
      validationsCount: userData.validationsCount,
      joinedAt: userData.createdAt,
    };

    return NextResponse.json({ user: profile });
  } catch (error) {
    console.error("Error fetching user profile:", error);
    return serverErrorResponse("Failed to fetch user profile");
  }
}
