"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { BadgeCheck, Ban, CheckCircle2 } from "lucide-react";
import { adminFetch } from "@/lib/api";
import { isSuperAdmin } from "@/lib/rbac";
import { useAdminAuth, type AdminUser } from "@/store/useAdminAuth";

const AVAILABLE_ROLES = [
  "registered_buyer",
  "individual_seller",
  "business_seller",
  "shop_owner",
  "dealer",
  "recruiter",
  "service_provider",
  "content_moderator",
  "customer_support",
  "finance_manager",
  "admin",
  "super_admin",
];

export default function UsersPage() {
  const qc = useQueryClient();
  const { user: me } = useAdminAuth();
  const [q, setQ] = useState("");
  const [editing, setEditing] = useState<AdminUser | null>(null);
  const [selectedRoles, setSelectedRoles] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["admin-users", q],
    queryFn: () => adminFetch<AdminUser[]>(`/admin/users${q ? `?q=${encodeURIComponent(q)}` : ""}`),
  });

  async function setStatus(id: string, status: "active" | "suspended" | "banned") {
    setError(null);
    try {
      await adminFetch(`/admin/users/${id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      qc.invalidateQueries({ queryKey: ["admin-users"] });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Action failed.");
    }
  }

  async function toggleVerified(u: AdminUser) {
    await adminFetch(`/admin/users/${u.id}/verify`, {
      method: "POST",
      body: JSON.stringify({ is_verified_seller: !u.is_verified_seller }),
    });
    qc.invalidateQueries({ queryKey: ["admin-users"] });
  }

  async function saveRoles() {
    if (!editing) return;
    setError(null);
    try {
      await adminFetch(`/admin/users/${editing.id}/roles`, {
        method: "PUT",
        body: JSON.stringify({ roles: selectedRoles }),
      });
      setEditing(null);
      qc.invalidateQueries({ queryKey: ["admin-users"] });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Role update failed.");
    }
  }

  const users = data?.data ?? [];
  const superMode = isSuperAdmin(me?.roles ?? []);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Users & Role Management</h1>
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search email or phone..."
          className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
        />
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
          {error}
        </div>
      )}

      <div className="card overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 text-xs uppercase text-slate-500 dark:border-slate-800">
            <tr>
              <th className="px-4 py-3">User</th>
              <th className="px-4 py-3">Roles</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
            {isLoading && <tr><td colSpan={4} className="px-4 py-8 text-center text-slate-500">Loading...</td></tr>}
            {users.map((u) => (
              <tr key={u.id}>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-1.5 font-semibold">
                    {u.full_name}
                    {u.is_verified_seller && <BadgeCheck className="h-4 w-4 text-emerald-600" />}
                  </div>
                  <div className="text-xs text-slate-500">{u.email || u.phone}</div>
                </td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap gap-1">
                    {u.roles.map((r) => (
                      <span key={r} className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium dark:bg-slate-800">
                        {r}
                      </span>
                    ))}
                  </div>
                </td>
                <td className="px-4 py-3 text-xs font-semibold uppercase">{u.status}</td>
                <td className="px-4 py-3 text-right">
                  <div className="inline-flex flex-wrap justify-end gap-1.5">
                    <button onClick={() => toggleVerified(u)} className="rounded-lg border border-emerald-300 px-2 py-1 text-xs font-semibold text-emerald-700">
                      {u.is_verified_seller ? "Unverify" : "Verify"}
                    </button>
                    {superMode && (
                      <button
                        onClick={() => {
                          setEditing(u);
                          setSelectedRoles(u.roles);
                        }}
                        className="rounded-lg border border-slate-300 px-2 py-1 text-xs font-semibold dark:border-slate-700"
                      >
                        Roles
                      </button>
                    )}
                    {u.status === "active" ? (
                      <>
                        <button onClick={() => setStatus(u.id, "suspended")} className="inline-flex items-center gap-1 rounded-lg border border-amber-300 px-2 py-1 text-xs font-semibold text-amber-700">
                          <Ban className="h-3 w-3" /> Suspend
                        </button>
                        {superMode && (
                          <button onClick={() => setStatus(u.id, "banned")} className="rounded-lg border border-red-300 px-2 py-1 text-xs font-semibold text-red-600">
                            Ban
                          </button>
                        )}
                      </>
                    ) : (
                      <button onClick={() => setStatus(u.id, "active")} className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2 py-1 text-xs font-semibold text-white">
                        <CheckCircle2 className="h-3 w-3" /> Restore
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="card w-full max-w-md p-6 shadow-2xl">
            <h2 className="mb-3 text-lg font-bold">Edit Roles: {editing.full_name}</h2>
            <div className="grid max-h-64 grid-cols-2 gap-2 overflow-y-auto text-xs">
              {AVAILABLE_ROLES.map((r) => (
                <label key={r} className="flex cursor-pointer items-center gap-2 rounded border border-slate-200 p-2 dark:border-slate-700">
                  <input
                    type="checkbox"
                    checked={selectedRoles.includes(r)}
                    onChange={(e) =>
                      setSelectedRoles((prev) =>
                        e.target.checked ? [...prev, r] : prev.filter((x) => x !== r)
                      )
                    }
                    className="accent-emerald-600"
                  />
                  {r}
                </label>
              ))}
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button onClick={() => setEditing(null)} className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold dark:border-slate-700">
                Cancel
              </button>
              <button onClick={saveRoles} className="btn-primary rounded-lg px-4 py-2 text-xs font-semibold">
                Save Roles
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
