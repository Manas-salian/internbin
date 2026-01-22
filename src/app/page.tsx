"use client";

import { useState } from "react";
import Image from "next/image";
import { SearchBar } from "@/components/search-bar";
import { CaseListings } from "@/components/case-listings";
import { ScamCaseCard } from "@/components/scam-case-card";
import type { SearchResult } from "@/lib/types";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function HomePage() {
  const [searchResults, setSearchResults] = useState<SearchResult[] | null>(null);
  const [isSearching, setIsSearching] = useState(false);

  const handleSearchResults = (results: SearchResult[]) => {
    setSearchResults(results.length > 0 ? results : null);
  };

  const clearSearch = () => {
    setSearchResults(null);
  };

  return (
    <div>
      {/* Hero Section */}
      <section className="py-16 md:py-24 px-4">
        <div className="container max-w-4xl mx-auto">
          <div className="flex flex-col md:flex-row items-center justify-center gap-8 md:gap-12 mb-12">
            <Image
              src="/Utility_del_trashcan.webp"
              alt="Internbin Logo"
              width={160}
              height={160}
              className="shrink-0 rounded-2xl"
            />
            <div className="text-center md:text-left">
              <h1 className="text-3xl md:text-4xl font-semibold tracking-tight mb-4">
                Verify internship offers
              </h1>
              <p className="text-lg text-muted-foreground max-w-xl">
                Check if an internship has been reported as suspicious, or share your experience to help others.
              </p>
            </div>
          </div>

          <div className="max-w-2xl mx-auto">
            <SearchBar onResults={handleSearchResults} onSearching={setIsSearching} />
          </div>
        </div>
      </section>

      {/* Search Results or Case Listings */}
      <section className="container max-w-4xl mx-auto py-8 px-4">
        {searchResults ? (
          <div>
            <div className="flex items-center justify-between mb-8">
              <h2 className="text-lg font-medium">
                {searchResults.length} result{searchResults.length !== 1 ? "s" : ""} found
              </h2>
              <Button variant="ghost" size="sm" onClick={clearSearch}>
                Clear
              </Button>
            </div>

            {searchResults.length > 0 ? (
              <div className="space-y-3">
                {searchResults.map((result) => (
                  <ScamCaseCard
                    key={result.caseId}
                    caseData={result}
                    matchedOn={result.matchedOn}
                  />
                ))}
              </div>
            ) : (
              <div className="text-center py-16">
                <p className="text-muted-foreground mb-6">
                  No matching cases found. If you received a suspicious offer, consider reporting it.
                </p>
                <Link href="/report">
                  <Button variant="outline">Report a scam</Button>
                </Link>
              </div>
            )}
          </div>
        ) : (
          <div>
            <CaseListings />
          </div>
        )}
      </section>

      {/* CTA Section */}
      <section className="py-16 px-4 border-t">
        <div className="container max-w-xl mx-auto text-center">
          <h2 className="text-xl font-medium mb-3">
            Received a suspicious offer?
          </h2>
          <p className="text-muted-foreground mb-6">
            Your report helps protect other job seekers.
          </p>
          <Link href="/report">
            <Button>Submit a report</Button>
          </Link>
        </div>
      </section>
    </div>
  );
}
