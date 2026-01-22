import { NextRequest, NextResponse } from "next/server";
import { adminDb } from "@/lib/firebase-admin";
import type { ScamCase, Report, CaseDetail, PublicReport } from "@/lib/types";

/**
 * GET /api/cases/[caseId]
 * Get detailed information about a specific scam case
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ caseId: string }> }
) {
  try {
    const { caseId } = await params;

    if (!caseId) {
      return NextResponse.json(
        { error: "Case ID is required" },
        { status: 400 }
      );
    }

    // Fetch the case
    const caseDoc = await adminDb.collection("scam_cases").doc(caseId).get();

    if (!caseDoc.exists) {
      return NextResponse.json(
        { error: "Case not found" },
        { status: 404 }
      );
    }

    const caseData = caseDoc.data() as ScamCase;

    // Fetch recent reports (without exposing sensitive data)
    const reportsSnapshot = await adminDb
      .collection("reports")
      .where("caseId", "==", caseId)
      .orderBy("createdAt", "desc")
      .limit(10)
      .get();

    const recentReports: PublicReport[] = reportsSnapshot.docs.map((doc) => {
      const report = doc.data() as Report;
      return {
        createdAt: report.createdAt,
        jobTitle: report.jobTitle,
        paymentRequested: report.paymentRequested,
        senderDomain: report.senderDomain,
        emailText: report.emailText,
      };
    });

    // Get the most recent email body for the primary display
    const primaryEmailBody = recentReports.find((r) => r.emailText)?.emailText;

    const response: { case: CaseDetail } = {
      case: {
        ...caseData,
        recentReports,
        primaryEmailBody,
      },
    };

    return NextResponse.json(response);
  } catch (error) {
    console.error("Error fetching case:", error);
    return NextResponse.json(
      { error: "Failed to fetch case details" },
      { status: 500 }
    );
  }
}
