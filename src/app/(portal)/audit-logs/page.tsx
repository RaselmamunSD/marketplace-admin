"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { adminFetch } from "@/lib/api";

interface AuditEntry {
  id: string;
  actor_email: string | null;
  action: string;
  resource_type: string;
  resource_id: string;
  before_state: Record<string, unknown> | null;
  after_state: Record<string, unknown> | null;
  note: string | null;
  ip_address: string | null;
  created_at: string;
}

export default function AuditLogsPage() {
  const [actionFilter, setActionFilter] = useState("");

  const { data, isLoading } = useQuery({
    queryKey: ["admin-audit-logs", actionFilter],
    queryFn: () =>
      adminFetch<AuditEntry[]>(
        `/admin/audit-logs${actionFilter ? `?action=${encodeURIComponent(actionFilter)}` : ""}`
      ),
  });

  const rows = data?.data ?? [];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Immutable Audit Logs</h1>
          <p className="text-sm text-slate-500">Append-only trail of every moderation, user, role, and setting change.</p>
        </div>
        <input
          type="search"
          value={actionFilter}
          onChange={(e) => setActionFilter(e.target.value)}
          placeholder="Filter action (e.g. listing.)..."
          className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
        />
      </div>

      <div className="card overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-slate-200 uppercase text-slate-500 dark:border-slate-800">
            <tr>
              <th className="px-4 py-3">Timestamp</th>
              <th className="px-4 py-3">Actor</th>
              <th className="px-4 py-3">Action</th>
              <th className="px-4 py-3">Resource</th>
              <th className="px-4 py-3">Before → After</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
            {isLoading && <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-500">Loading...</td></tr>}
            {!isLoading && rows.length === 0 && (
              <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-500">No audit logs recorded yet.</td></tr>
            )}
            {rows.map((row) => (
              <tr key={row.id}>
                <td className="whitespace-nowrap px-4 py-3 text-slate-500">
                  {new Date(row.created_at).toLocaleString()}
                </td>
                <td className="px-4 py-3 font-medium">{row.actor_email || "system"}</td>
                <td className="px-4 py-3 font-mono font-semibold text-emerald-700 dark:text-emerald-400">
                  {row.action}
                </td>
                <td className="px-4 py-3 font-mono">
                  {row.resource_type}: {row.resource_id.slice(0, 8)}
                </td>
                <td className="max-w-xs truncate px-4 py-3 font-mono text-[11px] text-slate-500">
                  {JSON.stringify(row.before_state)} → {JSON.stringify(row.after_state)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
