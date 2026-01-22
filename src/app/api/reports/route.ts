import { NextRequest, NextResponse } from "next/server";
import { adminDb } from "@/lib/firebase-admin";
import { verifyAuth, unauthorizedResponse, badRequestResponse, serverErrorResponse } from "@/lib/api-utils";
import {
  extractDomain,
  extractSignals,
  hashText,
  extractKeywords,
  calculateConfidenceScore,
  generateCaseId,
  generateReportId,
  isFreeEmailDomain,
} from "@/lib/scam-detection";
import type { ScamCase, Report, User, CreateReportRequest } from "@/lib/types";
import { FieldValue } from "firebase-admin/firestore";

/**
 * POST /api/reports
 * Submit a new scam report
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
    const body: CreateReportRequest = await request.json();

    // Validate required fields
    if (!body.companyName || body.companyName.trim().length === 0) {
      return badRequestResponse("Company name is required");
    }
    if (!body.senderEmail || body.senderEmail.trim().length === 0) {
      return badRequestResponse("Sender email is required");
    }
    if (!body.jobTitle || body.jobTitle.trim().length === 0) {
      return badRequestResponse("Job title is required");
    }

    const companyName = body.companyName.trim();
    const companyNameLower = companyName.toLowerCase();
    const senderEmail = body.senderEmail.trim().toLowerCase();
    const senderDomain = extractDomain(senderEmail);
    const jobTitle = body.jobTitle.trim();
    const jobTitleLower = jobTitle.toLowerCase();
    const emailText = body.emailText?.trim() || "";
    const paymentRequested = body.paymentRequested || false;

    // Extract signals from email
    const signals = extractSignals(emailText, senderDomain);
    if (paymentRequested) {
      signals.paymentRequested = true;
    }

    // Hash email text for duplicate detection
    const emailHash = emailText ? await hashText(emailText) : "";

    // Extract keywords from email
    const keywords = emailText ? extractKeywords(emailText) : [];

    // Check for duplicate report from same user
    if (emailHash) {
      const duplicateCheck = await adminDb
        .collection("reports")
        .where("userId", "==", uid)
        .where("emailHash", "==", emailHash)
        .limit(1)
        .get();

      if (!duplicateCheck.empty) {
        return badRequestResponse("You have already submitted this report");
      }
    }

    // Find existing case by domain or company name
    let existingCase: ScamCase | null = null;
    let caseId: string;

    // Search by domain first (more reliable), but skip for free email providers
    // to avoid grouping unrelated cases that use generic domains (e.g., gmail.com)
    if (senderDomain && !isFreeEmailDomain(senderDomain)) {
      const domainSearch = await adminDb
        .collection("scam_cases")
        .where("domains", "array-contains", senderDomain)
        .limit(1)
        .get();

      if (!domainSearch.empty) {
        existingCase = domainSearch.docs[0].data() as ScamCase;
      }
    }

    // If no match by domain, search by company name
    if (!existingCase) {
      const companySearch = await adminDb
        .collection("scam_cases")
        .where("companyNameLower", "==", companyNameLower)
        .limit(1)
        .get();

      if (!companySearch.empty) {
        existingCase = companySearch.docs[0].data() as ScamCase;
      }
    }

    const now = new Date().toISOString();

    if (existingCase) {
      // Update existing case
      caseId = existingCase.caseId;

      // Merge domains and job titles
      const updatedDomains = senderDomain && !existingCase.domains.includes(senderDomain)
        ? [...existingCase.domains, senderDomain]
        : existingCase.domains;

      const updatedJobTitles = !existingCase.jobTitles.includes(jobTitleLower)
        ? [...existingCase.jobTitles, jobTitleLower]
        : existingCase.jobTitles;

      // Merge keywords
      const updatedKeywords = [...new Set([...existingCase.keywords, ...keywords])].slice(0, 20);

      // Merge signals (OR logic - if any report has the signal, case has it)
      const updatedSignals = {
        paymentRequested: existingCase.signals.paymentRequested || signals.paymentRequested,
        freeEmailUsed: existingCase.signals.freeEmailUsed || signals.freeEmailUsed,
        urgencyLanguage: existingCase.signals.urgencyLanguage || signals.urgencyLanguage,
        suspiciousDomain: existingCase.signals.suspiciousDomain || signals.suspiciousDomain,
      };

      const newReportCount = existingCase.reportCount + 1;
      const newConfidenceScore = calculateConfidenceScore(
        existingCase.confirmedCount,
        newReportCount,
        updatedSignals.paymentRequested
      );

      await adminDb.collection("scam_cases").doc(caseId).update({
        domains: updatedDomains,
        jobTitles: updatedJobTitles,
        keywords: updatedKeywords,
        signals: updatedSignals,
        reportCount: newReportCount,
        confidenceScore: newConfidenceScore,
        lastSeenAt: now,
        updatedAt: now,
      });
    } else {
      // Create new case
      caseId = generateCaseId();

      const newConfidenceScore = calculateConfidenceScore(0, 1, signals.paymentRequested);

      const newCase: ScamCase = {
        caseId,
        companyName,
        companyNameLower,
        domains: senderDomain ? [senderDomain] : [],
        jobTitles: [jobTitleLower],
        keywords,
        confidenceScore: newConfidenceScore,
        reportCount: 1,
        confirmedCount: 0,
        signals,
        createdAt: now,
        lastSeenAt: now,
        updatedAt: now,
        searchCount: 0,
      };

      await adminDb.collection("scam_cases").doc(caseId).set(newCase);
    }

    // Create the report
    const reportId = generateReportId();
    const newReport: Report = {
      reportId,
      caseId,
      userId: uid,
      companyName,
      senderEmail,
      senderDomain,
      jobTitle,
      emailHash,
      emailText, // Stored but never exposed publicly
      paymentRequested,
      uploadedFiles: [],
      extractedSignals: signals,
      createdAt: now,
    };

    await adminDb.collection("reports").doc(reportId).set(newReport);

    // Update user's report count
    await adminDb.collection("users").doc(uid).update({
      reportsCount: FieldValue.increment(1),
      updatedAt: now,
    });

    return NextResponse.json({
      success: true,
      caseId,
      reportId,
      message: existingCase
        ? "Report submitted and linked to existing case"
        : "Report submitted and new case created",
    });
  } catch (error) {
    console.error("Error creating report:", error);
    return serverErrorResponse("Failed to submit report");
  }
}

/**
 * GET /api/reports
 * Fetch all reports for the authenticated user
 * Requires authentication
 */
export async function GET(request: NextRequest) {
  try {
    const uid = await verifyAuth(request);
    if (!uid) {
      return unauthorizedResponse();
    }

    const reportsSnapshot = await adminDb
      .collection("reports")
      .where("userId", "==", uid)
      .orderBy("createdAt", "desc")
      .get();

    const reports = reportsSnapshot.docs.map((doc) => {
      const data = doc.data();
      return {
        reportId: data.reportId,
        caseId: data.caseId,
        companyName: data.companyName,
        senderEmail: data.senderEmail,
        senderDomain: data.senderDomain,
        jobTitle: data.jobTitle,
        emailText: data.emailText,
        paymentRequested: data.paymentRequested,
        createdAt: data.createdAt,
      };
    });

    return NextResponse.json({ reports });
  } catch (error) {
    console.error("Error fetching user reports:", error);
    return serverErrorResponse("Failed to fetch reports");
  }
}
