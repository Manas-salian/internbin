"use client";

import { useEffect, useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { ScamCaseCard } from "@/components/scam-case-card";
import type { CaseListItem, CaseSortOption } from "@/lib/types";

export function CaseListings() {
  const [cases, setCases] = useState<CaseListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<CaseSortOption>("confirmed");

  const fetchCases = async (sort: CaseSortOption) => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch(`/api/cases?sort=${sort}&limit=20`);
      const data = await response.json();

      if (data.error) {
        setError(data.error);
        setCases([]);
      } else {
        setCases(data.cases || []);
      }
    } catch (err) {
      console.error("Error fetching cases:", err);
      setError("Failed to load cases. Please try again.");
      setCases([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCases(activeTab);
  }, [activeTab]);

  const handleTabChange = (value: string) => {
    setActiveTab(value as CaseSortOption);
  };

  return (
    <div className="w-full">
      <Tabs value={activeTab} onValueChange={handleTabChange} className="w-full">
        <TabsList className="grid w-full grid-cols-3 mb-6">
          <TabsTrigger value="confirmed">Confirmed</TabsTrigger>
          <TabsTrigger value="recent">Recent</TabsTrigger>
          <TabsTrigger value="trending">Trending</TabsTrigger>
        </TabsList>

        <TabsContent value={activeTab} className="mt-0">
          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-28 w-full" />
              ))}
            </div>
          ) : error ? (
            <div className="py-16 text-center">
              <p className="text-muted-foreground">{error}</p>
              <button
                onClick={() => fetchCases(activeTab)}
                className="mt-3 text-sm text-primary hover:underline"
              >
                Try again
              </button>
            </div>
          ) : cases.length === 0 ? (
            <div className="py-16 text-center">
              <p className="font-medium">No cases found</p>
              <p className="text-sm text-muted-foreground mt-1">
                Be the first to report a scam internship.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {cases.map((caseItem) => (
                <ScamCaseCard key={caseItem.caseId} caseData={caseItem} />
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
