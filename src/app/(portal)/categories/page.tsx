"use client";

import { useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { adminFetch } from "@/lib/api";

interface CategoryRow {
  id: string;
  slug: string;
  name_en: string;
  name_bn: string;
  free_ad_limit: number;
  requires_approval: boolean;
  is_active: boolean;
  is_regulated: boolean;
  children?: CategoryRow[];
}

export default function CategoriesPage() {
  const qc = useQueryClient();
  const [slug, setSlug] = useState("");
  const [nameEn, setNameEn] = useState("");
  const [nameBn, setNameBn] = useState("");
  const [limit, setLimit] = useState(5);
  const [error, setError] = useState<string | null>(null);

  const { data } = useQuery({
    queryKey: ["admin-categories"],
    queryFn: () => adminFetch<CategoryRow[]>("/admin/categories"),
  });

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      await adminFetch("/categories", {
        method: "POST",
        body: JSON.stringify({ slug, name_en: nameEn, name_bn: nameBn, free_ad_limit: limit }),
      });
      setSlug("");
      setNameEn("");
      setNameBn("");
      qc.invalidateQueries({ queryKey: ["admin-categories"] });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create category.");
    }
  }

  async function toggleField(cat: CategoryRow, field: "is_active" | "requires_approval") {
    await adminFetch(`/categories/${cat.id}`, {
      method: "PATCH",
      body: JSON.stringify({ [field]: !cat[field] }),
    });
    qc.invalidateQueries({ queryKey: ["admin-categories"] });
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Category Management</h1>

      <form onSubmit={handleCreate} className="card grid gap-3 p-5 md:grid-cols-5">
        <input required pattern="^[a-z0-9-]+$" value={slug} onChange={(e) => setSlug(e.target.value)} placeholder="slug (e.g. pets)" className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900" />
        <input required value={nameEn} onChange={(e) => setNameEn(e.target.value)} placeholder="English name" className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900" />
        <input required value={nameBn} onChange={(e) => setNameBn(e.target.value)} placeholder="বাংলা নাম" className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900" />
        <input type="number" min={0} value={limit} onChange={(e) => setLimit(Number(e.target.value))} placeholder="Free limit" className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900" />
        <button type="submit" className="btn-primary rounded-lg px-4 py-2 text-sm font-semibold">Add Category</button>
        {error && <p className="text-xs text-red-600 md:col-span-5">{error}</p>}
      </form>

      <div className="card overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 text-xs uppercase text-slate-500 dark:border-slate-800">
            <tr>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Slug</th>
              <th className="px-4 py-3">Free Quota</th>
              <th className="px-4 py-3 text-right">Flags</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
            {(data?.data ?? []).map((cat) => (
              <tr key={cat.id}>
                <td className="px-4 py-3">
                  <div className="font-semibold">
                    {cat.name_en} <span className="text-slate-400">({cat.name_bn})</span>
                  </div>
                  {cat.is_regulated && (
                    <span className="text-[10px] font-bold uppercase text-amber-600">Regulated Gate</span>
                  )}
                </td>
                <td className="px-4 py-3 font-mono text-xs">{cat.slug}</td>
                <td className="px-4 py-3">{cat.free_ad_limit}</td>
                <td className="px-4 py-3 text-right">
                  <div className="inline-flex gap-2">
                    <button onClick={() => toggleField(cat, "requires_approval")} className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${cat.requires_approval ? "bg-amber-100 text-amber-800" : "border border-slate-300 dark:border-slate-700"}`}>
                      Pre-mod: {cat.requires_approval ? "ON" : "OFF"}
                    </button>
                    <button onClick={() => toggleField(cat, "is_active")} className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${cat.is_active ? "bg-emerald-100 text-emerald-800" : "bg-red-100 text-red-700"}`}>
                      {cat.is_active ? "Active" : "Disabled"}
                    </button>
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
