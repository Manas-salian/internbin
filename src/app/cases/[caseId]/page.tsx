"use client";

import { useEffect, useState, use } from "react";
import { useAuth } from "@/contexts/auth-context";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import type { CaseDetail, ValidationType } from "@/lib/types";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { ChevronLeft, ChevronRight } from "lucide-react";

export default function CaseDetailPage({ params }: { params: Promise<{ caseId: string }> }) {
  const { caseId } = use(params);
  const { user, signInWithGoogle, getIdToken } = useAuth();
  const [caseData, setCaseData] = useState<CaseDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [validating, setValidating] = useState(false);
  const [hasValidated, setHasValidated] = useState(false);
  const [selectedReportIdx, setSelectedReportIdx] = useState(0);

  useEffect(() => {
    const fetchCase = async () => {
      try {
        const response = await fetch(`/api/cases/${caseId}`);
        const data = await response.json();

        if (response.ok) {
          setCaseData(data.case);
        } else {
          setError(data.error || "Failed to load case");
        }
      } catch (err) {
        console.error("Error fetching case:", err);
        setError("Failed to load case details");
      } finally {
        setLoading(false);
      }
    };

    fetchCase();
  }, [caseId]);

  const handleValidation = async (type: ValidationType) => {
    if (!user) {
      toast.error("Please sign in to validate this report");
      return;
    }

    setValidating(true);

    try {
      const token = await getIdToken();
      if (!token) {
        toast.error("Authentication failed");
        return;
      }

      const response = await fetch("/api/validations", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ caseId, type }),
      });

      const result = await response.json();

      if (response.ok) {
        setHasValidated(true);
        toast.success("Thank you for your validation!");

        // Update local case data with new confidence score
        if (caseData && result.updatedConfidenceScore !== undefined) {
          setCaseData({
            ...caseData,
            confidenceScore: result.updatedConfidenceScore,
          });
        }
      } else {
        if (result.error?.includes("already validated")) {
          setHasValidated(true);
        }
        toast.error(result.error || "Failed to submit validation");
      }
    } catch (error) {
      console.error("Validation error:", error);
      toast.error("An error occurred");
    } finally {
      setValidating(false);
    }
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  const getConfidenceStyle = (score: number) => {
    const percent = score * 100;
    if (percent >= 80) return "text-red-600";
    if (percent >= 60) return "text-orange-600";
    return "text-muted-foreground";
  };

  if (loading) {
    return (
      <div className="container max-w-3xl mx-auto py-8 px-4">
        <Skeleton className="h-6 w-48 mb-6" />
        <Skeleton className="h-48 w-full mb-4" />
        <Skeleton className="h-32 w-full" />
      </div>
    );
  }

  if (error || !caseData) {
    return (
      <div className="container max-w-3xl mx-auto py-16 px-4 text-center">
        <h1 className="text-xl font-semibold mb-2">Case not found</h1>
        <p className="text-sm text-muted-foreground mb-6">{error || "This case doesn't exist or has been removed."}</p>
        <Link href="/">
          <Button variant="outline">Back to home</Button>
        </Link>
      </div>
    );
  }

  const confidencePercent = Math.round(caseData.confidenceScore * 100);

  return (
    <div className="container max-w-6xl mx-auto py-8 px-4">
      {/* Breadcrumb */}
      <div className="text-sm text-muted-foreground mb-6">
        <Link href="/" className="hover:text-foreground">
          Home
        </Link>
        {" / "}
        <span>Case</span>
      </div>

      {/* Two Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Left Column - Case Info */}
        <div>
          {/* Main Case Info */}
          <div className="mb-8">
            <div className="flex items-start justify-between gap-4 mb-4">
              <h1 className="text-2xl font-semibold">{caseData.companyName}</h1>
              <div className="text-right shrink-0">
                <p className={`text-3xl font-semibold tabular-nums ${getConfidenceStyle(caseData.confidenceScore)}`}>
                  {confidencePercent}%
                </p>
                <p className="text-xs text-muted-foreground">confidence</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
              <span>{caseData.reportCount} reports</span>
              <span>{Math.round(caseData.confirmedCount)} confirmations</span>
              <span>Last seen {formatDate(caseData.lastSeenAt)}</span>
            </div>
          </div>

          {/* Details */}
          <div className="space-y-6 mb-8">
            {/* Domains */}
            {caseData.domains.length > 0 && (
              <div>
                <h3 className="text-sm font-medium mb-2">Domains</h3>
                <div className="flex flex-wrap gap-2">
                  {caseData.domains.map((domain, idx) => (
                    <Badge key={idx} variant="secondary" className="font-normal">
                      {domain}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            {/* Job Titles */}
            {caseData.jobTitles.length > 0 && (
              <div>
                <h3 className="text-sm font-medium mb-2">Reported roles</h3>
                <div className="flex flex-wrap gap-2">
                  {caseData.jobTitles.map((title, idx) => (
                    <Badge key={idx} variant="outline" className="font-normal capitalize">
                      {title}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            <Separator />

            {/* Scam Signals */}
            <div>
              <h3 className="text-sm font-medium mb-3">Signals</h3>
              <div className="space-y-2 text-sm">
                <div className="flex items-center justify-between py-2 border-b">
                  <span>Payment requested</span>
                  <span className={caseData.signals.paymentRequested ? "text-red-600" : "text-muted-foreground"}>
                    {caseData.signals.paymentRequested ? "Yes" : "No"}
                  </span>
                </div>
                <div className="flex items-center justify-between py-2 border-b">
                  <span>Free email domain</span>
                  <span className={caseData.signals.freeEmailUsed ? "text-orange-600" : "text-muted-foreground"}>
                    {caseData.signals.freeEmailUsed ? "Yes" : "No"}
                  </span>
                </div>
                <div className="flex items-center justify-between py-2 border-b">
                  <span>Urgency language</span>
                  <span className={caseData.signals.urgencyLanguage ? "text-orange-600" : "text-muted-foreground"}>
                    {caseData.signals.urgencyLanguage ? "Detected" : "None"}
                  </span>
                </div>
                <div className="flex items-center justify-between py-2">
                  <span>Suspicious domain</span>
                  <span className={caseData.signals.suspiciousDomain ? "text-orange-600" : "text-muted-foreground"}>
                    {caseData.signals.suspiciousDomain ? "Yes" : "No"}
                  </span>
                </div>
              </div>
            </div>

            {/* Keywords */}
            {caseData.keywords.length > 0 && (
              <div>
                <h3 className="text-sm font-medium mb-2">Keywords</h3>
                <p className="text-sm text-muted-foreground">
                  {caseData.keywords.join(", ")}
                </p>
              </div>
            )}
          </div>

          {/* Validation Section */}
          <Card className="mb-6">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Validate this report</CardTitle>
              <CardDescription>
                Did you receive something similar?
              </CardDescription>
            </CardHeader>
            <CardContent>
              {!user ? (
                <div className="text-center py-2">
                  <Button onClick={signInWithGoogle} variant="outline" size="sm">
                    Sign in to validate
                  </Button>
                </div>
              ) : hasValidated ? (
                <div className="text-center py-2">
                  <p className="font-medium">Thank you for your validation</p>
                  <p className="text-sm text-muted-foreground">Your input helps protect others.</p>
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleValidation("same_offer")}
                    disabled={validating}
                  >
                    Yes, same
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleValidation("similar_offer")}
                    disabled={validating}
                  >
                    Similar
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleValidation("not_matching")}
                    disabled={validating}
                  >
                    No match
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Recent Reports */}
          {caseData.recentReports && caseData.recentReports.length > 0 && (
            <div className="mb-8">
              <h3 className="text-sm font-medium mb-3">Recent reports</h3>
              <div className="space-y-2">
                {caseData.recentReports.map((report, idx) => (
                  <div
                    key={idx}
                    onClick={() => setSelectedReportIdx(idx)}
                    className={cn(
                      "flex items-center justify-between py-2 px-3 rounded text-sm cursor-pointer transition-colors",
                      selectedReportIdx === idx
                        ? "bg-primary/10 border border-primary/20"
                        : "bg-muted/50 hover:bg-muted border border-transparent"
                    )}
                  >
                    <div className="flex items-center gap-3">
                      <span className="capitalize font-medium">{report.jobTitle}</span>
                      {report.senderDomain && (
                        <span className="text-muted-foreground">@{report.senderDomain}</span>
                      )}
                    </div>
                    <div className="flex items-center gap-3 text-muted-foreground">
                      {report.paymentRequested && (
                        <span className="text-red-600 text-xs">Payment</span>
                      )}
                      <span>{formatDate(report.createdAt)}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Disclaimer */}
          <div className="p-4 bg-muted/50 rounded-lg">
            <p className="text-xs text-muted-foreground text-center">
              <span className="font-medium">Disclaimer:</span> This information is community-submitted and not verified.
              If you believe this report is inaccurate,{" "}
              <Link href="/dispute" className="text-primary hover:underline">
                submit a dispute
              </Link>.
            </p>
          </div>
        </div>

        {/* Right Column - Email Body */}
        <div className="lg:sticky lg:top-8 lg:self-start">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Email Content</CardTitle>
              <CardDescription>
                Most recent reported email body
              </CardDescription>
            </CardHeader>
            <CardContent>
              {caseData.recentReports && caseData.recentReports[selectedReportIdx] ? (
                <>
                  <div className="flex items-center justify-between mb-4">
                    <div className="text-sm text-muted-foreground">
                      Report {selectedReportIdx + 1} of {caseData.recentReports.length}
                    </div>
                    <div className="flex items-center gap-1">
                      <Button
                        variant="outline"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => setSelectedReportIdx(Math.max(0, selectedReportIdx - 1))}
                        disabled={selectedReportIdx === 0}
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="outline"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => setSelectedReportIdx(Math.min(caseData.recentReports.length - 1, selectedReportIdx + 1))}
                        disabled={selectedReportIdx === caseData.recentReports.length - 1}
                      >
                        <ChevronRight className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>

                  {caseData.recentReports[selectedReportIdx].emailText ? (
                    <div className="bg-muted/30 rounded-lg p-4 max-h-[600px] overflow-y-auto">
                      <pre className="text-sm whitespace-pre-wrap font-sans text-foreground/90 leading-relaxed">
                        {caseData.recentReports[selectedReportIdx].emailText}
                      </pre>
                    </div>
                  ) : (
                    <div className="text-center py-12 text-muted-foreground bg-muted/30 rounded-lg">
                      <p className="text-sm">No email content available for this report</p>
                      <p className="text-xs mt-1">The reporter did not include the email body</p>
                    </div>
                  )}
                </>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <p className="text-sm">No reports available</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

