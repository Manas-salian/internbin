"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useAuth } from "@/contexts/auth-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import {
  extractDomain,
  containsPaymentKeywords,
  containsUrgencyLanguage,
  isFreeEmailDomain,
  isSuspiciousDomain,
} from "@/lib/scam-detection";

const reportSchema = z.object({
  companyName: z.string().min(2, "Company name must be at least 2 characters"),
  senderEmail: z.string().email("Please enter a valid email address"),
  jobTitle: z.string().min(2, "Job title must be at least 2 characters"),
  emailText: z.string().optional(),
  paymentRequested: z.boolean(),
});

type ReportFormData = z.infer<typeof reportSchema>;

export default function ReportPage() {
  const { user, signInWithGoogle, getIdToken } = useAuth();
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [detectedSignals, setDetectedSignals] = useState<{
    paymentKeywords: boolean;
    urgencyLanguage: boolean;
    freeEmail: boolean;
    suspiciousDomain: boolean;
  }>({
    paymentKeywords: false,
    urgencyLanguage: false,
    freeEmail: false,
    suspiciousDomain: false,
  });

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<ReportFormData>({
    resolver: zodResolver(reportSchema),
    defaultValues: {
      companyName: "",
      senderEmail: "",
      jobTitle: "",
      emailText: "",
      paymentRequested: false,
    },
  });

  const emailText = watch("emailText");
  const senderEmail = watch("senderEmail");
  const paymentRequested = watch("paymentRequested");

  // Auto-detect signals when email text or sender email changes
  const updateDetectedSignals = () => {
    const domain = extractDomain(senderEmail || "");
    const text = emailText || "";

    const signals = {
      paymentKeywords: containsPaymentKeywords(text),
      urgencyLanguage: containsUrgencyLanguage(text),
      freeEmail: domain ? isFreeEmailDomain(domain) : false,
      suspiciousDomain: domain ? isSuspiciousDomain(domain) : false,
    };

    setDetectedSignals(signals);

    // Auto-check payment requested if detected
    if (signals.paymentKeywords && !paymentRequested) {
      setValue("paymentRequested", true);
    }
  };

  const onSubmit = async (data: ReportFormData) => {
    if (!user) {
      toast.error("Please sign in to submit a report");
      return;
    }

    setIsSubmitting(true);

    try {
      const token = await getIdToken();
      if (!token) {
        toast.error("Authentication failed. Please try signing in again.");
        return;
      }

      const response = await fetch("/api/reports", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(data),
      });

      const result = await response.json();

      if (response.ok) {
        toast.success(result.message || "Report submitted successfully!");
        router.push(`/cases/${result.caseId}`);
      } else {
        toast.error(result.error || "Failed to submit report");
      }
    } catch (error) {
      console.error("Submit error:", error);
      toast.error("An error occurred. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!user) {
    return (
      <div className="container max-w-md mx-auto py-16 px-4">
        <div className="text-center">
          <h1 className="text-xl font-semibold mb-2">Sign in required</h1>
          <p className="text-sm text-muted-foreground mb-6">
            To submit a report, please sign in with your Google account.
          </p>
          <Button onClick={signInWithGoogle}>
            Sign in with Google
          </Button>
          <p className="text-xs text-muted-foreground mt-4">
            Your identity is kept private. Only aggregated data is shown publicly.
          </p>
        </div>
      </div>
    );
  }

  const signalCount = Object.values(detectedSignals).filter(Boolean).length;

  return (
    <div className="container max-w-xl mx-auto py-8 px-4">
      <div className="mb-8">
        <h1 className="text-2xl font-semibold mb-1">Report a scam</h1>
        <p className="text-sm text-muted-foreground">
          Help protect others by reporting suspicious internship offers.
        </p>
      </div>

      {/* Disclaimer */}
      <div className="mb-6 p-4 border rounded-lg bg-muted/30">
        <p className="text-sm text-muted-foreground">
          <span className="font-medium text-foreground">Important:</span> Reports are
          community-submitted and not verified claims. By submitting, you confirm this
          is a genuine experience.
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)}>
        <div className="space-y-6">
          {/* Company Name */}
          <div className="space-y-2">
            <Label htmlFor="companyName">Company name</Label>
            <Input
              id="companyName"
              placeholder="e.g., ABC Technologies"
              {...register("companyName")}
            />
            {errors.companyName && (
              <p className="text-sm text-red-600">{errors.companyName.message}</p>
            )}
          </div>

          {/* Sender Email */}
          <div className="space-y-2">
            <Label htmlFor="senderEmail">Sender email address</Label>
            <Input
              id="senderEmail"
              type="email"
              placeholder="e.g., hr.abctech@gmail.com"
              {...register("senderEmail")}
              onBlur={updateDetectedSignals}
            />
            {errors.senderEmail && (
              <p className="text-sm text-red-600">{errors.senderEmail.message}</p>
            )}
            {(detectedSignals.freeEmail || detectedSignals.suspiciousDomain) && (
              <p className="text-xs text-muted-foreground">
                {detectedSignals.freeEmail && "Free email domain detected. "}
                {detectedSignals.suspiciousDomain && "Suspicious domain pattern."}
              </p>
            )}
          </div>

          {/* Job Title */}
          <div className="space-y-2">
            <Label htmlFor="jobTitle">Job/Role title</Label>
            <Input
              id="jobTitle"
              placeholder="e.g., Software Development Intern"
              {...register("jobTitle")}
            />
            {errors.jobTitle && (
              <p className="text-sm text-red-600">{errors.jobTitle.message}</p>
            )}
          </div>

          <Separator />

          {/* Email Text (Optional) */}
          <div className="space-y-2">
            <Label htmlFor="emailText">
              Email content <span className="text-muted-foreground font-normal">(optional)</span>
            </Label>
            <Textarea
              id="emailText"
              placeholder="Paste the suspicious email content here..."
              rows={5}
              {...register("emailText")}
              onBlur={updateDetectedSignals}
            />
            <p className="text-xs text-muted-foreground">
              Helps identify scam patterns and improves detection accuracy.
            </p>

            {/* Detected Signals */}
            {signalCount > 0 && (
              <p className="text-xs text-muted-foreground">
                {signalCount} signal{signalCount > 1 ? "s" : ""} detected:{" "}
                {[
                  detectedSignals.paymentKeywords && "payment keywords",
                  detectedSignals.urgencyLanguage && "urgency language",
                ].filter(Boolean).join(", ")}
              </p>
            )}
          </div>

          <Separator />

          {/* Payment Requested */}
          <div className="space-y-2">
            <Label>Did they ask for payment?</Label>
            <div className="flex gap-3">
              <Button
                type="button"
                variant={paymentRequested ? "default" : "outline"}
                onClick={() => setValue("paymentRequested", true)}
                className="flex-1"
              >
                Yes
              </Button>
              <Button
                type="button"
                variant={!paymentRequested ? "default" : "outline"}
                onClick={() => setValue("paymentRequested", false)}
                className="flex-1"
              >
                No
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              Payment requests are a strong indicator of scam offers.
            </p>
          </div>
        </div>

        <div className="flex gap-3 mt-8">
          <Button type="button" variant="ghost" onClick={() => router.back()}>
            Cancel
          </Button>
          <Button type="submit" disabled={isSubmitting} className="flex-1">
            {isSubmitting ? "Submitting..." : "Submit report"}
          </Button>
        </div>
      </form>
    </div>
  );
}
