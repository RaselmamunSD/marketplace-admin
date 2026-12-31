"use client";

import { useQuery } from "@tanstack/react-query";
import { Flag, FolderTree, ScrollText, ShieldCheck, Users } from "lucide-react";
import { adminFetch } from "@/lib/api";

interface OverviewStats {
  users: { total: number; active: number; suspended_or_banned: number };
  listings: { total: number; active: number; pending: number; sold: number; rejected: number };
  reports: { open: number };
  categories: { total: number };
  audit_logs: { total: number };
}

export default function DashboardOverviewPage() {
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["admin-overview"],
    queryFn: () => adminFetch<OverviewStats>("/admin/overview"),
  });

  if (isLoading) return <div className="text-sm text-slate-500">Loading platform metrics...</div>;
  if (isError || !data) {
    return (
      <div className="card p-6 text-sm text-red-600">
        Failed to load overview metrics.{" "}
        <button onClick={() => refetch()} className="underline">Retry</button>
      </div>
    );
  }

  const s = data.data;
  const kpis = [
    { label: "Total Users", value: s.users.total, sub: `${s.users.active} active • ${s.users.suspended_or_banned} suspended`, icon: Users },
    { label: "Active Listings", value: s.listings.active, sub: `${s.listings.total} total • ${s.listings.sold} sold`, icon: ShieldCheck },
    { label: "Pending Review", value: s.listings.pending, sub: `${s.listings.rejected} rejected`, icon: ShieldCheck },
    { label: "Open Reports", value: s.reports.open, sub: "Requires moderator review", icon: Flag },
    { label: "Categories", value: s.categories.total, sub: "Dynamic taxonomy", icon: FolderTree },
    { label: "Audit Events", value: s.audit_logs.total, sub: "Immutable trail", icon: ScrollText },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Platform Overview</h1>
        <p className="text-sm text-slate-500">Live operational metrics from AponBazar backend API.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {kpis.map((k) => {
          const Icon = k.icon;
          return (
            <div key={k.label} className="card p-5">
              <div className="flex items-center justify-between text-slate-500">
                <span className="text-xs font-semibold uppercase tracking-wide">{k.label}</span>
                <Icon className="h-4 w-4 text-emerald-600" />
              </div>
              <div className="mt-2 text-3xl font-bold">{k.value}</div>
              <div className="mt-1 text-xs text-slate-500">{k.sub}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
