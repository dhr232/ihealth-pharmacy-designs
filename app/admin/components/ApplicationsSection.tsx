"use client";

import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, Download, Mail, Phone, RefreshCw, RotateCcw, Trash2, Briefcase } from "lucide-react";
import { Button } from "@/app/components/ui/button";
import { Badge } from "@/app/components/ui/badge";
import { Card, CardContent } from "@/app/components/ui/card";

export interface JobApplicationItem {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  role: string;
  note: string | null;
  resumeOriginalName: string;
  resumeSize: number;
  hasResume: boolean;
  status: "NEW" | "REVIEWED";
  createdAt: string;
}

interface ApplicationsSectionProps {
  onToast: (kind: "success" | "error" | "info", message: string) => void;
}

function formatWhen(iso: string): string {
  return new Date(iso).toLocaleString("en-CA", {
    timeZone: "America/Vancouver",
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export function ApplicationsSection({ onToast }: ApplicationsSectionProps) {
  const [applications, setApplications] = useState<JobApplicationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/applications");
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || "Failed");
      return data.applications as JobApplicationItem[];
    } catch {
      onToast("error", "Could not load job applications.");
      return null;
    }
  }, [onToast]);

  useEffect(() => {
    let ignore = false;
    load().then((rows) => {
      if (ignore) return;
      if (rows) setApplications(rows);
      setLoading(false);
    });
    return () => {
      ignore = true;
    };
  }, [load]);

  async function refresh() {
    setLoading(true);
    const rows = await load();
    if (rows) setApplications(rows);
    setLoading(false);
  }

  async function setStatus(id: string, status: "NEW" | "REVIEWED") {
    setBusyId(id);
    try {
      const res = await fetch(`/api/admin/applications/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) throw new Error();
      setApplications((prev) => prev.map((a) => (a.id === id ? { ...a, status } : a)));
      onToast("success", status === "REVIEWED" ? "Marked as reviewed." : "Marked as new.");
    } catch {
      onToast("error", "Could not update the application.");
    } finally {
      setBusyId(null);
    }
  }

  async function remove(id: string) {
    setBusyId(id);
    try {
      const res = await fetch(`/api/admin/applications/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
      setApplications((prev) => prev.filter((a) => a.id !== id));
      onToast("success", "Application and resume deleted.");
    } catch {
      onToast("error", "Could not delete the application.");
    } finally {
      setBusyId(null);
      setConfirmDeleteId(null);
    }
  }

  const newCount = applications.filter((a) => a.status === "NEW").length;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">Job applications</h2>
          <p className="text-sm text-slate-500">
            From the careers page. Each one was also emailed to info@ with the resume attached.
            {newCount > 0 ? ` ${newCount} new.` : ""}
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={refresh} disabled={loading} className="gap-1.5">
          <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
          Refresh
        </Button>
      </div>

      {loading && applications.length === 0 ? (
        <p className="py-10 text-center text-sm text-slate-500">Loading applications...</p>
      ) : applications.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-2 py-12 text-center">
            <Briefcase size={28} className="text-slate-400" />
            <p className="font-medium text-slate-700">No applications yet</p>
            <p className="max-w-sm text-sm text-slate-500">
              When someone applies on ihealthpharmacy.ca/careers, it will show up here.
            </p>
          </CardContent>
        </Card>
      ) : (
        <ul className="space-y-3">
          {applications.map((a) => (
            <li key={a.id}>
              <Card className={a.status === "NEW" ? "border-blue-200" : ""}>
                <CardContent className="space-y-3 p-4 sm:p-5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="flex flex-wrap items-center gap-2 font-semibold text-slate-900">
                        {a.fullName}
                        <Badge variant={a.status === "NEW" ? "default" : "secondary"} className="text-[11px]">
                          {a.status === "NEW" ? "New" : "Reviewed"}
                        </Badge>
                      </p>
                      <p className="text-sm text-slate-500">
                        {a.role} · applied {formatWhen(a.createdAt)}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
                    <a href={`mailto:${a.email}`} className="inline-flex items-center gap-1.5 text-slate-700 hover:text-blue-700">
                      <Mail size={14} /> {a.email}
                    </a>
                    <a href={`tel:${a.phone.replace(/\D/g, "")}`} className="inline-flex items-center gap-1.5 text-slate-700 hover:text-blue-700">
                      <Phone size={14} /> {a.phone}
                    </a>
                  </div>

                  {a.note ? (
                    <p className="whitespace-pre-wrap rounded-lg bg-slate-50 p-3 text-sm text-slate-700">{a.note}</p>
                  ) : null}

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {a.hasResume ? (
                      <Button asChild size="sm" variant="outline" className="gap-1.5">
                        <a href={`/api/admin/applications/${a.id}/resume`}>
                          <Download size={14} />
                          Resume ({Math.max(1, Math.round(a.resumeSize / 1024))} KB)
                        </a>
                      </Button>
                    ) : (
                      <span className="text-xs text-slate-500">Resume only in the info@ email</span>
                    )}
                    {a.status === "NEW" ? (
                      <Button size="sm" variant="outline" className="gap-1.5" disabled={busyId === a.id} onClick={() => setStatus(a.id, "REVIEWED")}>
                        <CheckCircle2 size={14} />
                        Mark reviewed
                      </Button>
                    ) : (
                      <Button size="sm" variant="ghost" className="gap-1.5" disabled={busyId === a.id} onClick={() => setStatus(a.id, "NEW")}>
                        <RotateCcw size={14} />
                        Mark as new
                      </Button>
                    )}
                    {confirmDeleteId === a.id ? (
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="text-xs text-slate-600">Delete for good?</span>
                        <Button size="sm" variant="destructive" disabled={busyId === a.id} onClick={() => remove(a.id)}>
                          Yes, delete
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => setConfirmDeleteId(null)}>
                          Cancel
                        </Button>
                      </span>
                    ) : (
                      <Button size="sm" variant="ghost" className="gap-1.5 text-red-700 hover:text-red-800" onClick={() => setConfirmDeleteId(a.id)}>
                        <Trash2 size={14} />
                        Delete
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
