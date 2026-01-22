"use client";

import { useState, useCallback } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import type { SearchResult, SearchType } from "@/lib/types";

interface SearchBarProps {
  onResults?: (results: SearchResult[]) => void;
  onSearching?: (searching: boolean) => void;
}

export function SearchBar({ onResults, onSearching }: SearchBarProps) {
  const [query, setQuery] = useState("");
  const [searchType, setSearchType] = useState<SearchType | null>(null);
  const [isSearching, setIsSearching] = useState(false);

  // Auto-detect search type based on input
  const detectSearchType = useCallback((value: string): SearchType | null => {
    if (!value.trim()) return null;

    // Check if it's an email address
    if (value.includes("@") && value.includes(".")) {
      return "email";
    }

    // Check if it looks like a domain
    if (value.match(/^[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/)) {
      return "domain";
    }

    // Check if it's a long text (likely email body)
    if (value.length > 100 || value.includes("\n")) {
      return "email_body";
    }

    // Check if it contains job-related keywords
    const jobKeywords = ["intern", "developer", "engineer", "analyst", "manager", "associate"];
    if (jobKeywords.some((kw) => value.toLowerCase().includes(kw))) {
      return "job";
    }

    // Default to company search
    return "company";
  }, []);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const value = e.target.value;
    setQuery(value);
    setSearchType(detectSearchType(value));
  };

  const handleSearch = async () => {
    if (!query.trim()) return;

    setIsSearching(true);
    onSearching?.(true);

    try {
      const params = new URLSearchParams({ q: query });
      if (searchType) {
        params.set("type", searchType);
      }

      const response = await fetch(`/api/search?${params}`);
      const data = await response.json();

      onResults?.(data.results || []);
    } catch (error) {
      console.error("Search error:", error);
      onResults?.([]);
    } finally {
      setIsSearching(false);
      onSearching?.(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSearch();
    }
  };

  return (
    <div className="w-full max-w-2xl mx-auto">
      <div className="flex gap-2">
        <Input
          type="text"
          placeholder="Company, email, domain, or paste suspicious message..."
          value={query}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
          className="h-12 text-base"
        />
        <Button
          onClick={handleSearch}
          disabled={isSearching || !query.trim()}
          className="h-12 px-6"
        >
          {isSearching ? "Searching..." : "Search"}
        </Button>
      </div>
      {searchType && (
        <p className="text-xs text-muted-foreground mt-2 text-center">
          Searching as {searchType.replace("_", " ")}
        </p>
      )}
    </div>
  );
}
