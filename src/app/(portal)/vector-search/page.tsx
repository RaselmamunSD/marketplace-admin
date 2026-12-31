"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Activity,
  Database,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import { adminFetch } from "@/lib/api";
import { canManageUsers } from "@/lib/rbac";
import { useAdminAuth } from "@/store/useAdminAuth";

interface EmbeddingMetrics {
  total_public_listings: number;
  text_embeddings_count: number;
  image_embeddings_count: number;
  pending_jobs: number;
  failed_jobs: number;
  duplicate_alerts_open: number;
  provider: string;
  model: string;
  model_version: string;
  text_dimension: number;
  image_model: string;
  image_dimension: number;
  distance_metric: string;
  rrf_k: number;
  index_type: string;
  paused: boolean;
  avg_latency_ms: number;
  p95_latency_ms: number;
  embedding_requests: number;
  embedding_failures: number;
  estimated_tokens: number;
  estimated_cost_usd: number;
  search_requests: number;
  cache_hit_rate: number;
}

interface EmbeddingJobRow {
  id: string;
  entity_type: string;
  entity_id: string;
  job_status: string;
  retry_count: number;
  error_message: string | null;
  created_at: string;
}

export default function VectorSearchAdminPage() {
  const qc = useQueryClient();
  const { user } = useAdminAuth();
  const canMutate = user ? canManageUsers(user.roles) : false;
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const metricsQuery = useQuery({
    queryKey: ["admin-embeddings-metrics"],
    queryFn: () => adminFetch<EmbeddingMetrics>("/admin/embeddings/metrics"),
  });

  const jobsQuery = useQuery({
    queryKey: ["admin-embeddings-jobs"],
    queryFn: () => adminFetch<EmbeddingJobRow[]>("/admin/embeddings/jobs?limit=50"),
  });

  async function runReindex(retryFailedOnly: boolean) {
    setBusy(true);
    setNotice(null);
    try {
      const res = await adminFetch<{
        targeted: number;
        ready: number;
        failed: number;
        images_indexed: number;
      }>("/admin/embeddings/reindex", {
        method: "POST",
        body: JSON.stringify({ retry_failed_only: retryFailedOnly }),
      });
      setNotice(
        `Reindex complete: ${res.data.ready}/${res.data.targeted} text embeddings ready, ${res.data.images_indexed} images indexed (${res.data.failed} failed).`
      );
      await Promise.all([
        qc.invalidateQueries({ queryKey: ["admin-embeddings-metrics"] }),
        qc.invalidateQueries({ queryKey: ["admin-embeddings-jobs"] }),
      ]);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "Reindex failed.");
    } finally {
      setBusy(false);
    }
  }

  async function togglePause(paused: boolean) {
    setBusy(true);
    setNotice(null);
    try {
      await adminFetch("/admin/embeddings/pause", {
        method: "POST",
        body: JSON.stringify({ paused }),
      });
      setNotice(paused ? "Embedding pipeline paused." : "Embedding pipeline resumed.");
      await qc.invalidateQueries({ queryKey: ["admin-embeddings-metrics"] });
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "Toggle failed.");
    } finally {
      setBusy(false);
    }
  }

  const m = metricsQuery.data?.data;
  const jobs = jobsQuery.data?.data ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold">
            <Sparkles className="h-6 w-6 text-emerald-600" />
            AI Search &amp; Vector Database (pgvector)
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Monitor text/image embeddings, hybrid RRF search latency, duplicate alerts, and reindex jobs.
          </p>
        </div>

        {canMutate && m && (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => togglePause(!m.paused)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900"
            >
              {m.paused ? <Play className="h-3.5 w-3.5 text-emerald-600" /> : <Pause className="h-3.5 w-3.5 text-amber-600" />}
              {m.paused ? "Resume Pipeline" : "Pause Pipeline"}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => runReindex(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Retry Failed
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => runReindex(false)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${busy ? "animate-spin" : ""}`} />
              Reindex All Active
            </button>
          </div>
        )}
      </div>

      {notice && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-300">
          {notice}
        </div>
      )}

      {m && (
        <>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {[
              { label: "Text Embeddings", value: `${m.text_embeddings_count} / ${m.total_public_listings}` },
              { label: "Image Embeddings", value: m.image_embeddings_count },
              { label: "Pending / Failed Jobs", value: `${m.pending_jobs} / ${m.failed_jobs}` },
              { label: "Open Duplicate Alerts", value: m.duplicate_alerts_open },
              { label: "Avg / p95 Latency", value: `${m.avg_latency_ms}ms / ${m.p95_latency_ms}ms` },
              { label: "Cache Hit Rate", value: `${(m.cache_hit_rate * 100).toFixed(1)}%` },
              { label: "Search Requests", value: m.search_requests },
              { label: "Estimated AI Cost", value: `$${m.estimated_cost_usd.toFixed(6)}` },
            ].map((card) => (
              <div
                key={card.label}
                className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="text-xs font-medium text-slate-500">{card.label}</div>
                <div className="mt-1 text-xl font-bold text-slate-900 dark:text-white">{card.value}</div>
              </div>
            ))}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="mb-3 flex items-center gap-2 text-sm font-bold">
              <Database className="h-4 w-4 text-emerald-600" />
              Active Vector Configuration
            </h2>
            <dl className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
              <div><dt className="text-slate-500">Provider</dt><dd className="font-semibold">{m.provider}</dd></div>
              <div><dt className="text-slate-500">Text Model</dt><dd className="font-semibold">{m.model} ({m.model_version})</dd></div>
              <div><dt className="text-slate-500">Text Dimension</dt><dd className="font-semibold">{m.text_dimension}d</dd></div>
              <div><dt className="text-slate-500">Image Space</dt><dd className="font-semibold">{m.image_model} ({m.image_dimension}d)</dd></div>
              <div><dt className="text-slate-500">Metric / RRF k</dt><dd className="font-semibold">{m.distance_metric} / k={m.rrf_k}</dd></div>
              <div className="sm:col-span-2"><dt className="text-slate-500">Index Type</dt><dd className="font-semibold">{m.index_type}</dd></div>
              <div><dt className="text-slate-500">Status</dt><dd className={`font-semibold ${m.paused ? "text-amber-600" : "text-emerald-600"}`}>{m.paused ? "Paused" : "Active"}</dd></div>
            </dl>
          </div>
        </>
      )}

      <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="mb-3 flex items-center gap-2 text-sm font-bold">
          <Activity className="h-4 w-4 text-emerald-600" />
          Recent Embedding Jobs
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800">
                <th className="py-2 pr-3">Type</th>
                <th className="py-2 pr-3">Entity ID</th>
                <th className="py-2 pr-3">Status</th>
                <th className="py-2 pr-3">Retries</th>
                <th className="py-2 pr-3">Error</th>
                <th className="py-2">Created</th>
              </tr>
            </thead>
            <tbody>
              {jobs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-slate-500">
                    No embedding jobs recorded yet.
                  </td>
                </tr>
              ) : (
                jobs.map((job) => (
                  <tr key={job.id} className="border-b border-slate-100 dark:border-slate-800/70">
                    <td className="py-2 pr-3 font-medium">{job.entity_type}</td>
                    <td className="py-2 pr-3 font-mono text-[11px]">{job.entity_id}</td>
                    <td className="py-2 pr-3">
                      <span
                        className={`rounded-full px-2 py-0.5 font-semibold ${
                          job.job_status === "done"
                            ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                            : job.job_status === "failed"
                            ? "bg-red-50 text-red-700 dark:bg-red-950/60 dark:text-red-300"
                            : "bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300"
                        }`}
                      >
                        {job.job_status}
                      </span>
                    </td>
                    <td className="py-2 pr-3">{job.retry_count}</td>
                    <td className="py-2 pr-3 text-red-600">{job.error_message || "-"}</td>
                    <td className="py-2 text-slate-500">{new Date(job.created_at).toLocaleString()}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
