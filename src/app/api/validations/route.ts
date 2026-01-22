import { NextRequest, NextResponse } from "next/server";
import { adminDb } from "@/lib/firebase-admin";
import { verifyAuth, unauthorizedResponse, badRequestResponse, serverErrorResponse } from "@/lib/api-utils";
import { calculateConfidenceScore, generateValidationId } from "@/lib/scam-detection";
import type { ScamCase, User, Validation, CreateValidationRequest, ValidationType } from "@/lib/types";
import { FieldValue } from "firebase-admin/firestore";

const VALID_VALIDATION_TYPES: ValidationType[] = ["same_offer", "similar_offer", "not_matching"];

/**
 * POST /api/validations
 * Submit a validation for a scam case
 * Requires authentication
 */
export async function POST(request: NextRequest) {
  try {
    // Verify authentication
    const uid = await verifyAuth(request);
    if (!uid) {
      return unauthorizedResponse();
    }

    // Parse request body
    const body: CreateValidationRequest = await request.json();

    // Validate required fields
    if (!body.caseId || body.caseId.trim().length === 0) {
      return badRequestResponse("Case ID is required");
    }
    if (!body.type || !VALID_VALIDATION_TYPES.includes(body.type)) {
      return badRequestResponse(
        `Validation type must be one of: ${VALID_VALIDATION_TYPES.join(", ")}`
      );
    }

    const caseId = body.caseId.trim();
    const validationType = body.type;

    // Check if case exists
    const caseDoc = await adminDb.collection("scam_cases").doc(caseId).get();
    if (!caseDoc.exists) {
      return badRequestResponse("Case not found");
    }

    const caseData = caseDoc.data() as ScamCase;

    // Check for duplicate validation from same user
    const existingValidation = await adminDb
      .collection("validations")
      .where("caseId", "==", caseId)
      .where("userId", "==", uid)
      .limit(1)
      .get();

    if (!existingValidation.empty) {
      return badRequestResponse("You have already validated this case");
    }

    // Get user's trust score
    const userDoc = await adminDb.collection("users").doc(uid).get();
    const userData = userDoc.exists ? (userDoc.data() as User) : null;
    const userTrustScore = userData?.trustScore || 0.5; // Default trust score for new users

    const now = new Date().toISOString();

    // Create the validation
    const validationId = generateValidationId();
    const newValidation: Validation = {
      validationId,
      caseId,
      userId: uid,
      type: validationType,
      userTrustScore,
      createdAt: now,
    };

    await adminDb.collection("validations").doc(validationId).set(newValidation);

    // Update case based on validation type
    let updatedConfirmedCount = caseData.confirmedCount;

    if (validationType === "same_offer") {
      // Weighted confirmation based on user trust score
      updatedConfirmedCount += userTrustScore;
    } else if (validationType === "not_matching") {
      // Slight negative weight for non-matches
      updatedConfirmedCount = Math.max(0, updatedConfirmedCount - (userTrustScore * 0.5));
    }
    // "similar_offer" doesn't change confirmed count

    const updatedConfidenceScore = calculateConfidenceScore(
      updatedConfirmedCount,
      caseData.reportCount,
      caseData.signals.paymentRequested
    );

    await adminDb.collection("scam_cases").doc(caseId).update({
      confirmedCount: updatedConfirmedCount,
      confidenceScore: updatedConfidenceScore,
      updatedAt: now,
    });

    // Update user's validation count
    if (userData) {
      await adminDb.collection("users").doc(uid).update({
        validationsCount: FieldValue.increment(1),
        updatedAt: now,
      });
    }

    return NextResponse.json({
      success: true,
      validationId,
      updatedConfidenceScore,
      message: "Validation submitted successfully",
    });
  } catch (error) {
    console.error("Error creating validation:", error);
    return serverErrorResponse("Failed to submit validation");
  }
}
