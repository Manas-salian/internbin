import { NextRequest, NextResponse } from "next/server";
import { adminAuth } from "@/lib/firebase-admin";

export interface AuthenticatedRequest extends NextRequest {
  uid: string;
}

/**
 * Verify Firebase ID token from Authorization header
 * Returns user UID if valid, null otherwise
 */
export async function verifyAuth(request: NextRequest): Promise<string | null> {
  const authHeader = request.headers.get("Authorization");

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return null;
  }

  const token = authHeader.split("Bearer ")[1];

  try {
    const decodedToken = await adminAuth.verifyIdToken(token);
    return decodedToken.uid;
  } catch (error) {
    console.error("Error verifying token:", error);
    return null;
  }
}

/**
 * Return unauthorized response
 */
export function unauthorizedResponse() {
  return NextResponse.json(
    { error: "Unauthorized. Please sign in with Google." },
    { status: 401 }
  );
}

/**
 * Return bad request response
 */
export function badRequestResponse(message: string) {
  return NextResponse.json({ error: message }, { status: 400 });
}

/**
 * Return server error response
 */
export function serverErrorResponse(message: string = "Internal server error") {
  return NextResponse.json({ error: message }, { status: 500 });
}
