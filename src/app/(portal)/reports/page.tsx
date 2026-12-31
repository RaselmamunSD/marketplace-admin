"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { adminFetch } from "@/lib/api";

interface ReportItem {
  id: string;
  listing_id: string;
  listing_title: string;
  reason: string;
  details: string | null;
  status: string;
  created_at: string;
}

export default function ReportsPage() {
  const qc = useQueryClient();
  const [status, setStatus] = useState("open");

  const { data, isLoading } = useQuery({
    queryKey: ["admin-reports", status],
    queryFn: () => adminFetch<ReportItem[]>(`/admin/reports${status ? `?status=${status}` : ""}`),
  });

  async function resolve(id: string, nextStatus: "resolved" | "dismissed") {
    await adminFetch(`/admin/reports/${id}/resolve`, {
      method: "POST",
      body: JSON.stringify({ status: nextStatus }),
    });
    qc.invalidateQueries({ queryKey: ["admin-reports"] });
    qc.invalidateQueries({ queryKey: ["admin-overview"] });
  }

  const items = data?.data ?? [];

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">User Reports</h1>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold dark:border-slate-700 dark:bg-slate-900"
        >
          <option value="open">Open</option>
          <option value="resolved">Resolved</option>
          <option value="dismissed">Dismissed</option>
          <option value="">All</option>
        </select>
      </div>

      <div className="card overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 text-xs uppercase text-slate-500 dark:border-slate-800">
            <tr>
              <th className="px-4 py-3">Listing</th>
              <th className="px-4 py-3">Reason</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
            {isLoading && <tr><td colSpan={4} className="px-4 py-8 text-center text-slate-500">Loading...</td></tr>}
            {!isLoading && items.length === 0 && (
              <tr><td colSpan={4} className="px-4 py-8 text-center text-slate-500">No reports found.</td></tr>
            )}
            {items.map((r) => (
              <tr key={r.id}>
                <td className="px-4 py-3 font-semibold">{r.listing_title}</td>
                <td className="px-4 py-3">
                  <div>{r.reason}</div>
                  {r.details && <div className="text-xs text-slate-500">{r.details}</div>}
                </td>
                <td className="px-4 py-3 uppercase text-xs font-semibold">{r.status}</td>
                <td className="px-4 py-3 text-right">
                  {r.status === "open" && (
                    <div className="inline-flex gap-1.5">
                      <button onClick={() => resolve(r.id, "resolved")} className="rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white">
                        Resolve
                      </button>
                      <button onClick={() => resolve(r.id, "dismissed")} className="rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-semibold dark:border-slate-700">
                        Dismiss
                      </button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
