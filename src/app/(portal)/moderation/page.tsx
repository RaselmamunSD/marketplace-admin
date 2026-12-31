"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Trash2, XCircle } from "lucide-react";
import { adminFetch } from "@/lib/api";

interface ModListing {
  id: string;
  title: string;
  slug: string;
  price_bdt: number | null;
  condition: string;
  status: string;
  contact_phone?: string | null;
  location?: { public_area_label: string } | null;
  created_at: string;
}

const STATUS_TABS = ["pending", "active", "rejected", "removed", "sold", ""];

export default function ModerationPage() {
  const qc = useQueryClient();
  const [status, setStatus] = useState("pending");
  const [note, setNote] = useState("");
  const [notice, setNotice] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["mod-listings", status],
    queryFn: () =>
      adminFetch<ModListing[]>(
        `/admin/moderation/listings${status ? `?status=${status}` : ""}`
      ),
  });

  async function decide(id: string, decision: "approve" | "reject" | "remove") {
    await adminFetch(`/admin/moderation/listings/${id}/decision`, {
      method: "POST",
      body: JSON.stringify({ decision, reason_code: decision.toUpperCase(), note: note || null }),
    });
    setNote("");
    setNotice(`Listing ${decision}d and recorded in audit log.`);
    qc.invalidateQueries({ queryKey: ["mod-listings"] });
    qc.invalidateQueries({ queryKey: ["admin-overview"] });
  }

  const items = data?.data ?? [];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold">Advertisement Moderation</h1>
        <p className="text-sm text-slate-500">Every decision updates search visibility and appends to audit logs.</p>
      </div>

      {notice && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300">
          {notice}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {STATUS_TABS.map((t) => (
            <button
              key={t || "all"}
              onClick={() => setStatus(t)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize ${
                status === t ? "bg-emerald-600 text-white" : "card text-slate-600 dark:text-slate-300"
              }`}
            >
              {t || "All"}
            </button>
          ))}
        </div>
        <input
          type="text"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Optional moderation note..."
          className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
        />
      </div>

      <div className="card overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 text-xs uppercase text-slate-500 dark:border-slate-800">
            <tr>
              <th className="px-4 py-3">Listing</th>
              <th className="px-4 py-3">Price</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Location</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
            {isLoading && (
              <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-500">Loading...</td></tr>
            )}
            {!isLoading && items.length === 0 && (
              <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-500">No listings in this queue.</td></tr>
            )}
            {items.map((ad) => (
              <tr key={ad.id}>
                <td className="px-4 py-3">
                  <div className="font-semibold">{ad.title}</div>
                  <div className="text-xs text-slate-500">{ad.condition} • {ad.contact_phone || "No phone"}</div>
                </td>
                <td className="px-4 py-3 font-medium">
                  {ad.price_bdt !== null ? `৳ ${ad.price_bdt.toLocaleString()}` : "Contact"}
                </td>
                <td className="px-4 py-3">
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold uppercase dark:bg-slate-800">
                    {ad.status}
                  </span>
                </td>
                <td className="px-4 py-3 text-xs text-slate-500">{ad.location?.public_area_label || "—"}</td>
                <td className="px-4 py-3 text-right">
                  <div className="inline-flex gap-1.5">
                    {(ad.status === "pending" || ad.status === "rejected" || ad.status === "removed") && (
                      <button
                        onClick={() => decide(ad.id, "approve")}
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white"
                      >
                        <Check className="h-3 w-3" /> Approve
                      </button>
                    )}
                    {ad.status === "pending" && (
                      <button
                        onClick={() => decide(ad.id, "reject")}
                        className="inline-flex items-center gap-1 rounded-lg border border-amber-300 px-2.5 py-1 text-xs font-semibold text-amber-700"
                      >
                        <XCircle className="h-3 w-3" /> Reject
                      </button>
                    )}
                    {ad.status === "active" && (
                      <button
                        onClick={() => decide(ad.id, "remove")}
                        className="inline-flex items-center gap-1 rounded-lg border border-red-300 px-2.5 py-1 text-xs font-semibold text-red-600"
                      >
                        <Trash2 className="h-3 w-3" /> Remove
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
