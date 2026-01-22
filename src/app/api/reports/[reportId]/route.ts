import { NextRequest, NextResponse } from "next/server";
import { adminDb } from "@/lib/firebase-admin";
import {
    verifyAuth,
    unauthorizedResponse,
    badRequestResponse,
    serverErrorResponse,
} from "@/lib/api-utils";
import { FieldValue } from "firebase-admin/firestore";

/**
 * GET /api/reports/[reportId]
 * Fetch a single report (owner only)
 */
export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ reportId: string }> }
) {
    try {
        const uid = await verifyAuth(request);
        if (!uid) {
            return unauthorizedResponse();
        }

        const { reportId } = await params;
        const reportDoc = await adminDb.collection("reports").doc(reportId).get();

        if (!reportDoc.exists) {
            return NextResponse.json({ error: "Report not found" }, { status: 404 });
        }

        const report = reportDoc.data();

        // Verify ownership
        if (report?.userId !== uid) {
            return NextResponse.json({ error: "Forbidden" }, { status: 403 });
        }

        return NextResponse.json({
            report: {
                reportId: report.reportId,
                caseId: report.caseId,
                companyName: report.companyName,
                senderEmail: report.senderEmail,
                senderDomain: report.senderDomain,
                jobTitle: report.jobTitle,
                emailText: report.emailText,
                paymentRequested: report.paymentRequested,
                createdAt: report.createdAt,
            },
        });
    } catch (error) {
        console.error("Error fetching report:", error);
        return serverErrorResponse("Failed to fetch report");
    }
}

/**
 * PUT /api/reports/[reportId]
 * Update a report (owner only)
 * Only allows updating: jobTitle, emailText, paymentRequested
 */
export async function PUT(
    request: NextRequest,
    { params }: { params: Promise<{ reportId: string }> }
) {
    try {
        const uid = await verifyAuth(request);
        if (!uid) {
            return unauthorizedResponse();
        }

        const { reportId } = await params;
        const reportDoc = await adminDb.collection("reports").doc(reportId).get();

        if (!reportDoc.exists) {
            return NextResponse.json({ error: "Report not found" }, { status: 404 });
        }

        const report = reportDoc.data();

        // Verify ownership
        if (report?.userId !== uid) {
            return NextResponse.json({ error: "Forbidden" }, { status: 403 });
        }

        const body = await request.json();
        const updates: Record<string, unknown> = {};

        // Only allow updating specific fields
        if (body.jobTitle !== undefined) {
            if (typeof body.jobTitle !== "string" || body.jobTitle.trim().length === 0) {
                return badRequestResponse("Job title must be a non-empty string");
            }
            updates.jobTitle = body.jobTitle.trim();
        }

        if (body.emailText !== undefined) {
            updates.emailText = body.emailText?.trim() || "";
        }

        if (body.paymentRequested !== undefined) {
            updates.paymentRequested = Boolean(body.paymentRequested);
        }

        if (Object.keys(updates).length === 0) {
            return badRequestResponse("No valid fields to update");
        }

        await adminDb.collection("reports").doc(reportId).update(updates);

        return NextResponse.json({ success: true, message: "Report updated" });
    } catch (error) {
        console.error("Error updating report:", error);
        return serverErrorResponse("Failed to update report");
    }
}

/**
 * DELETE /api/reports/[reportId]
 * Soft-delete a report (owner only)
 * - Removes the report document
 * - Decrements the case's reportCount
 * - PRESERVES the case and its aggregated data
 */
export async function DELETE(
    request: NextRequest,
    { params }: { params: Promise<{ reportId: string }> }
) {
    try {
        const uid = await verifyAuth(request);
        if (!uid) {
            return unauthorizedResponse();
        }

        const { reportId } = await params;
        const reportDoc = await adminDb.collection("reports").doc(reportId).get();

        if (!reportDoc.exists) {
            return NextResponse.json({ error: "Report not found" }, { status: 404 });
        }

        const report = reportDoc.data();

        // Verify ownership
        if (report?.userId !== uid) {
            return NextResponse.json({ error: "Forbidden" }, { status: 403 });
        }

        const caseId = report?.caseId;
        const now = new Date().toISOString();

        // Delete the report document
        await adminDb.collection("reports").doc(reportId).delete();

        // Decrement user's report count
        await adminDb.collection("users").doc(uid).update({
            reportsCount: FieldValue.increment(-1),
            updatedAt: now,
        });

        // Decrement the case's reportCount (but preserve the case)
        if (caseId) {
            await adminDb.collection("scam_cases").doc(caseId).update({
                reportCount: FieldValue.increment(-1),
                updatedAt: now,
            });
        }

        return NextResponse.json({
            success: true,
            message: "Report deleted. Case data has been preserved.",
        });
    } catch (error) {
        console.error("Error deleting report:", error);
        return serverErrorResponse("Failed to delete report");
    }
}
