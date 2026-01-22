"use client";

import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { CaseListItem, SearchResult } from "@/lib/types";
import Link from "next/link";

interface ScamCaseCardProps {
  caseData: CaseListItem | SearchResult;
  matchedOn?: string[];
}

export function ScamCaseCard({ caseData, matchedOn }: ScamCaseCardProps) {
  const confidencePercent = Math.round(caseData.confidenceScore * 100);

  const getConfidenceStyle = () => {
    if (confidencePercent >= 80) return "text-red-600";
    if (confidencePercent >= 60) return "text-orange-600";
    return "text-muted-foreground";
  };

  // Type guard for CaseListItem
  const isCaseListItem = (data: CaseListItem | SearchResult): data is CaseListItem => {
    return "confirmedCount" in data;
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffDays === 0) return "Today";
    if (diffDays === 1) return "Yesterday";
    if (diffDays < 7) return `${diffDays}d ago`;
    if (diffDays < 30) return `${Math.floor(diffDays / 7)}w ago`;
    return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  };

  return (
    <Link href={`/cases/${caseData.caseId}`} className="block">
      <Card className="hover:bg-muted/50 transition-colors py-0 gap-0">
        <CardContent className="py-4 px-5">
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1 min-w-0">
              <h3 className="font-medium truncate">
                {caseData.companyName}
              </h3>
              {caseData.domains.length > 0 && (
                <p className="text-sm text-muted-foreground mt-0.5 truncate">
                  {caseData.domains[0]}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-3 text-sm text-muted-foreground">
                <span>{caseData.reportCount} reports</span>
                <span>Last seen {formatDate(caseData.lastSeenAt)}</span>
              </div>

              {/* Job titles - only show first 2 */}
              {isCaseListItem(caseData) && caseData.jobTitles.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-3">
                  {caseData.jobTitles.slice(0, 2).map((title, idx) => (
                    <Badge key={idx} variant="secondary" className="text-xs font-normal capitalize">
                      {title}
                    </Badge>
                  ))}
                  {caseData.jobTitles.length > 2 && (
                    <span className="text-xs text-muted-foreground">
                      +{caseData.jobTitles.length - 2} more
                    </span>
                  )}
                </div>
              )}

              {/* Match indicators for search results */}
              {matchedOn && matchedOn.length > 0 && (
                <div className="flex items-center gap-2 mt-3 text-xs text-muted-foreground">
                  <span>Matched:</span>
                  {matchedOn.map((match, idx) => (
                    <span key={idx}>
                      {match.replace("_", " ")}
                      {idx < matchedOn.length - 1 && ","}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="text-right shrink-0">
              <p className={`text-2xl font-semibold tabular-nums ${getConfidenceStyle()}`}>
                {confidencePercent}%
              </p>
              <p className="text-xs text-muted-foreground mt-0.5">confidence</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
