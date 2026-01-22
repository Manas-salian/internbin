import { NextRequest, NextResponse } from "next/server";
import { adminDb } from "@/lib/firebase-admin";
import type { ScamCase, CaseListItem, CaseSortOption } from "@/lib/types";

/**
 * GET /api/cases
 * Get list of scam cases with sorting options
 *
 * Query params:
 * - sort: confirmed | recent | trending (default: confirmed)
 * - limit: max results (default: 20, max: 50)
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const sort = (searchParams.get("sort") || "confirmed") as CaseSortOption;
    const limit = Math.min(parseInt(searchParams.get("limit") || "20"), 50);

    const casesRef = adminDb.collection("scam_cases");
    let query;

    switch (sort) {
      case "recent":
        // Sort by last seen date (most recent first)
        query = casesRef
          .orderBy("lastSeenAt", "desc")
          .limit(limit);
        break;

      case "trending":
        // Sort by report count in last 7 days (approximated by recent activity + high reports)
        // For MVP, we'll use a combination of recent activity and report count
        query = casesRef
          .orderBy("lastSeenAt", "desc")
          .orderBy("reportCount", "desc")
          .limit(limit);
        break;

      case "confirmed":
      default:
        // Sort by confidence score (highest first)
        query = casesRef
          .orderBy("confidenceScore", "desc")
          .limit(limit);
        break;
    }

    const snapshot = await query.get();

    const cases: CaseListItem[] = snapshot.docs.map((doc) => {
      const data = doc.data() as ScamCase;
      return {
        caseId: data.caseId,
        companyName: data.companyName,
        confidenceScore: data.confidenceScore,
        reportCount: data.reportCount,
        confirmedCount: data.confirmedCount,
        domains: data.domains,
        jobTitles: data.jobTitles,
        keywords: data.keywords.slice(0, 5), // Only return top 5 keywords
        lastSeenAt: data.lastSeenAt,
      };
    });

    return NextResponse.json({ cases });
  } catch (error) {
    console.error("Error fetching cases:", error);
    return NextResponse.json(
      { error: "Failed to fetch cases", cases: [] },
      { status: 500 }
    );
  }
}
