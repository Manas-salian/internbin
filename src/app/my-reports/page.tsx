"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/auth-context";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Pencil, Trash2, ExternalLink, Loader2 } from "lucide-react";
import Link from "next/link";

interface UserReport {
    reportId: string;
    caseId: string;
    companyName: string;
    senderEmail: string;
    senderDomain: string;
    jobTitle: string;
    emailText?: string;
    paymentRequested: boolean;
    createdAt: string;
}

export default function MyReportsPage() {
    const router = useRouter();
    const { user, loading: authLoading, getIdToken } = useAuth();
    const [reports, setReports] = useState<UserReport[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    // Edit state
    const [editingReport, setEditingReport] = useState<UserReport | null>(null);
    const [editForm, setEditForm] = useState({
        jobTitle: "",
        emailText: "",
        paymentRequested: false,
    });
    const [saving, setSaving] = useState(false);

    // Delete state
    const [deletingReport, setDeletingReport] = useState<UserReport | null>(null);
    const [deleting, setDeleting] = useState(false);

    useEffect(() => {
        if (!authLoading && !user) {
            router.push("/");
        }
    }, [user, authLoading, router]);

    useEffect(() => {
        if (user) {
            fetchReports();
        }
    }, [user]);

    const fetchReports = async () => {
        try {
            setLoading(true);
            const token = await getIdToken();
            const response = await fetch("/api/reports", {
                headers: { Authorization: `Bearer ${token}` },
            });

            if (response.ok) {
                const data = await response.json();
                setReports(data.reports);
            } else {
                setError("Failed to fetch reports");
            }
        } catch {
            setError("Failed to fetch reports");
        } finally {
            setLoading(false);
        }
    };

    const handleEdit = (report: UserReport) => {
        setEditingReport(report);
        setEditForm({
            jobTitle: report.jobTitle,
            emailText: report.emailText || "",
            paymentRequested: report.paymentRequested,
        });
    };

    const handleSaveEdit = async () => {
        if (!editingReport) return;

        try {
            setSaving(true);
            const token = await getIdToken();
            const response = await fetch(`/api/reports/${editingReport.reportId}`, {
                method: "PUT",
                headers: {
                    Authorization: `Bearer ${token}`,
                    "Content-Type": "application/json",
                },
                body: JSON.stringify(editForm),
            });

            if (response.ok) {
                setReports((prev) =>
                    prev.map((r) =>
                        r.reportId === editingReport.reportId
                            ? { ...r, ...editForm }
                            : r
                    )
                );
                setEditingReport(null);
            } else {
                const data = await response.json();
                setError(data.error || "Failed to update report");
            }
        } catch {
            setError("Failed to update report");
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async () => {
        if (!deletingReport) return;

        try {
            setDeleting(true);
            const token = await getIdToken();
            const response = await fetch(`/api/reports/${deletingReport.reportId}`, {
                method: "DELETE",
                headers: { Authorization: `Bearer ${token}` },
            });

            if (response.ok) {
                setReports((prev) =>
                    prev.filter((r) => r.reportId !== deletingReport.reportId)
                );
                setDeletingReport(null);
            } else {
                const data = await response.json();
                setError(data.error || "Failed to delete report");
            }
        } catch {
            setError("Failed to delete report");
        } finally {
            setDeleting(false);
        }
    };

    if (authLoading || loading) {
        return (
            <div className="container max-w-4xl mx-auto py-16 px-4">
                <div className="flex items-center justify-center">
                    <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                </div>
            </div>
        );
    }

    if (!user) {
        return null;
    }

    return (
        <div className="container max-w-4xl mx-auto py-12 px-4">
            <h1 className="text-2xl font-semibold mb-8">My Reports</h1>

            {error && (
                <div className="mb-6 p-4 bg-destructive/10 text-destructive rounded-md text-sm">
                    {error}
                    <button
                        onClick={() => setError(null)}
                        className="ml-2 underline"
                    >
                        Dismiss
                    </button>
                </div>
            )}

            {reports.length === 0 ? (
                <div className="text-center py-16">
                    <p className="text-muted-foreground mb-6">
                        You haven&apos;t submitted any reports yet.
                    </p>
                    <Link href="/report">
                        <Button>Submit your first report</Button>
                    </Link>
                </div>
            ) : (
                <div className="space-y-4">
                    {reports.map((report) => (
                        <Card key={report.reportId}>
                            <CardHeader className="pb-3">
                                <div className="flex items-start justify-between">
                                    <div>
                                        <CardTitle className="text-lg">{report.companyName}</CardTitle>
                                        <p className="text-sm text-muted-foreground mt-1">
                                            {report.jobTitle}
                                        </p>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <Link href={`/cases/${report.caseId}`}>
                                            <Button variant="ghost" size="icon" title="View case">
                                                <ExternalLink className="h-4 w-4" />
                                            </Button>
                                        </Link>
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            onClick={() => handleEdit(report)}
                                            title="Edit report"
                                        >
                                            <Pencil className="h-4 w-4" />
                                        </Button>
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            onClick={() => setDeletingReport(report)}
                                            title="Delete report"
                                            className="text-destructive hover:text-destructive"
                                        >
                                            <Trash2 className="h-4 w-4" />
                                        </Button>
                                    </div>
                                </div>
                            </CardHeader>
                            <CardContent className="pt-0">
                                <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground">
                                    <span>From: {report.senderEmail}</span>
                                    {report.paymentRequested && (
                                        <span className="text-destructive font-medium">
                                            Payment requested
                                        </span>
                                    )}
                                    <span>
                                        {new Date(report.createdAt).toLocaleDateString()}
                                    </span>
                                </div>
                            </CardContent>
                        </Card>
                    ))}
                </div>
            )}

            {/* Edit Dialog */}
            <Dialog open={!!editingReport} onOpenChange={() => setEditingReport(null)}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Edit Report</DialogTitle>
                        <DialogDescription>
                            Update your report details. Company name and email cannot be changed.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                        <div className="space-y-2">
                            <Label htmlFor="jobTitle">Job Title</Label>
                            <Input
                                id="jobTitle"
                                value={editForm.jobTitle}
                                onChange={(e) =>
                                    setEditForm((prev) => ({ ...prev, jobTitle: e.target.value }))
                                }
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="emailText">Email Content (optional)</Label>
                            <Textarea
                                id="emailText"
                                value={editForm.emailText}
                                onChange={(e) =>
                                    setEditForm((prev) => ({ ...prev, emailText: e.target.value }))
                                }
                                rows={4}
                            />
                        </div>
                        <div className="flex items-center gap-2">
                            <input
                                type="checkbox"
                                id="paymentRequested"
                                checked={editForm.paymentRequested}
                                onChange={(e) =>
                                    setEditForm((prev) => ({
                                        ...prev,
                                        paymentRequested: e.target.checked,
                                    }))
                                }
                                className="rounded"
                            />
                            <Label htmlFor="paymentRequested">Payment was requested</Label>
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setEditingReport(null)}>
                            Cancel
                        </Button>
                        <Button onClick={handleSaveEdit} disabled={saving}>
                            {saving ? "Saving..." : "Save Changes"}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Delete Confirmation Dialog */}
            <Dialog open={!!deletingReport} onOpenChange={() => setDeletingReport(null)}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Delete Report</DialogTitle>
                        <DialogDescription>
                            Are you sure you want to delete this report? This action cannot be undone.
                            The case data (company name, domain, etc.) will be preserved.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setDeletingReport(null)}>
                            Cancel
                        </Button>
                        <Button
                            variant="destructive"
                            onClick={handleDelete}
                            disabled={deleting}
                        >
                            {deleting ? "Deleting..." : "Delete Report"}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
