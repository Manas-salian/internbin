import { NextRequest, NextResponse } from "next/server";
import { adminDb } from "@/lib/firebase-admin";
import { FieldValue } from "firebase-admin/firestore";
import type { ScamCase, SearchResult } from "@/lib/types";

/**
 * GET /api/search
 * Search for scam cases by company name, email, domain, job title, or email body
 *
 * Query params:
 * - q: search query (required)
 * - type: search type (optional) - company, email, domain, job, email_body
 * - limit: max results (optional, default 20)
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const query = searchParams.get("q");
    const type = searchParams.get("type");
    const limit = Math.min(parseInt(searchParams.get("limit") || "20"), 50);

    if (!query || query.trim().length === 0) {
      return NextResponse.json({ results: [] });
    }

    const normalizedQuery = query.toLowerCase().trim();
    const casesRef = adminDb.collection("scam_cases");

    // Build results from different search strategies
    const results: Map<string, SearchResult> = new Map();

    // Search by company name (prefix match)
    if (!type || type === "company") {
      const companySnapshot = await casesRef
        .where("companyNameLower", ">=", normalizedQuery)
        .where("companyNameLower", "<=", normalizedQuery + "\uf8ff")
        .orderBy("companyNameLower")
        .limit(limit)
        .get();

      companySnapshot.docs.forEach((doc) => {
        const data = doc.data() as ScamCase;
        if (!results.has(data.caseId)) {
          results.set(data.caseId, {
            caseId: data.caseId,
            companyName: data.companyName,
            confidenceScore: data.confidenceScore,
            reportCount: data.reportCount,
            lastSeenAt: data.lastSeenAt,
            domains: data.domains,
            matchedOn: ["company_name"],
          });
        }
      });
    }

    // Search by domain (array-contains)
    if (!type || type === "domain" || type === "email") {
      // Extract domain from email if needed
      const searchDomain = type === "email" && query.includes("@")
        ? query.split("@")[1].toLowerCase()
        : normalizedQuery;

      const domainSnapshot = await casesRef
        .where("domains", "array-contains", searchDomain)
        .orderBy("confidenceScore", "desc")
        .limit(limit)
        .get();

      domainSnapshot.docs.forEach((doc) => {
        const data = doc.data() as ScamCase;
        if (results.has(data.caseId)) {
          const existing = results.get(data.caseId)!;
          existing.matchedOn.push("email_domain");
        } else {
          results.set(data.caseId, {
            caseId: data.caseId,
            companyName: data.companyName,
            confidenceScore: data.confidenceScore,
            reportCount: data.reportCount,
            lastSeenAt: data.lastSeenAt,
            domains: data.domains,
            matchedOn: ["email_domain"],
          });
        }
      });
    }

    // Search by job title (array-contains)
    if (!type || type === "job") {
      const jobSnapshot = await casesRef
        .where("jobTitles", "array-contains", normalizedQuery)
        .orderBy("confidenceScore", "desc")
        .limit(limit)
        .get();

      jobSnapshot.docs.forEach((doc) => {
        const data = doc.data() as ScamCase;
        if (results.has(data.caseId)) {
          const existing = results.get(data.caseId)!;
          existing.matchedOn.push("job_title");
        } else {
          results.set(data.caseId, {
            caseId: data.caseId,
            companyName: data.companyName,
            confidenceScore: data.confidenceScore,
            reportCount: data.reportCount,
            lastSeenAt: data.lastSeenAt,
            domains: data.domains,
            matchedOn: ["job_title"],
          });
        }
      });
    }

    // Search by keywords (for email body search)
    if (!type || type === "email_body") {
      // Extract keywords from query
      const queryWords = normalizedQuery
        .split(/\s+/)
        .filter((word) => word.length > 2)
        .slice(0, 5); // Limit to 5 keywords

      for (const keyword of queryWords) {
        const keywordSnapshot = await casesRef
          .where("keywords", "array-contains", keyword)
          .orderBy("confidenceScore", "desc")
          .limit(10)
          .get();

        keywordSnapshot.docs.forEach((doc) => {
          const data = doc.data() as ScamCase;
          if (results.has(data.caseId)) {
            const existing = results.get(data.caseId)!;
            if (!existing.matchedOn.includes("keyword")) {
              existing.matchedOn.push("keyword");
            }
          } else {
            results.set(data.caseId, {
              caseId: data.caseId,
              companyName: data.companyName,
              confidenceScore: data.confidenceScore,
              reportCount: data.reportCount,
              lastSeenAt: data.lastSeenAt,
              domains: data.domains,
              matchedOn: ["keyword"],
            });
          }
        });
      }
    }

    // Sort results by confidence score and match strength
    const sortedResults = Array.from(results.values())
      .sort((a, b) => {
        // Prioritize by number of match types, then by confidence
        const matchDiff = b.matchedOn.length - a.matchedOn.length;
        if (matchDiff !== 0) return matchDiff;
        return b.confidenceScore - a.confidenceScore;
      })
      .slice(0, limit);

    // Update search stats for trending logic
    // Only count high-quality matches (company name or domain) to avoid noise
    if (query.length >= 3) {
      const batch = adminDb.batch();
      let updateCount = 0;

      for (const result of sortedResults) {
        // Only increment if matched on company name or domain
        if (result.matchedOn.some(m => m === "company_name" || m === "email_domain")) {
          const caseRef = adminDb.collection("scam_cases").doc(result.caseId);
          batch.update(caseRef, {
            searchCount: FieldValue.increment(1)
          });
          updateCount++;
        }
      }

      if (updateCount > 0) {
        // commit batch without waiting for it to finish to speed up response? 
        // No, Vercel might kill the process. We must await.
        await batch.commit().catch(err => console.error("Failed to update search stats:", err));
      }
    }

    return NextResponse.json({ results: sortedResults });
  } catch (error) {
    console.error("Search error:", error);
    return NextResponse.json(
      { error: "Search failed", results: [] },
      { status: 500 }
    );
  }
}
