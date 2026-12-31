"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { adminFetch } from "@/lib/api";

interface SettingRow {
  key: string;
  value: unknown;
  description: string | null;
  updated_at: string;
}

export default function SettingsPage() {
  const qc = useQueryClient();
  const [error, setError] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["admin-settings"],
    queryFn: () => adminFetch<SettingRow[]>("/admin/settings"),
  });

  async function updateValue(key: string, value: unknown) {
    setError(null);
    try {
      await adminFetch(`/admin/settings/${key}`, {
        method: "PATCH",
        body: JSON.stringify({ value }),
      });
      qc.invalidateQueries({ queryKey: ["admin-settings"] });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Update failed.");
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold">System Settings & Feature Flags</h1>
        <p className="text-sm text-slate-500">Feature flags (`feature_*`) require super_admin and are logged immutably.</p>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
          {error}
        </div>
      )}

      <div className="card divide-y divide-slate-200 dark:divide-slate-800">
        {isLoading && <div className="p-6 text-sm text-slate-500">Loading settings...</div>}
        {(data?.data ?? []).map((row) => (
          <div key={row.key} className="flex flex-wrap items-center justify-between gap-4 p-4">
            <div>
              <div className="font-mono text-sm font-semibold">{row.key}</div>
              {row.description && <div className="text-xs text-slate-500">{row.description}</div>}
            </div>
            {typeof row.value === "boolean" ? (
              <button
                onClick={() => updateValue(row.key, !row.value)}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-bold ${
                  row.value ? "bg-emerald-600 text-white" : "border border-slate-300 text-slate-600 dark:border-slate-700 dark:text-slate-300"
                }`}
              >
                {row.value ? "ENABLED" : "DISABLED"}
              </button>
            ) : (
              <span className="rounded bg-slate-100 px-3 py-1 font-mono text-xs dark:bg-slate-800">
                {String(row.value)}
              </span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
