"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { adminFetch, AdminApiError } from "@/lib/api";
import { isStaffRole } from "@/lib/rbac";
import { useAdminAuth, type AdminUser } from "@/store/useAdminAuth";

export default function AdminLoginPage() {
  const router = useRouter();
  const { setSession } = useAdminAuth();

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [totpCode, setTotpCode] = useState("");
  const [needsTotp, setNeedsTotp] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await adminFetch<{
        access_token: string;
        refresh_token: string;
        user: AdminUser;
      }>("/auth/login", {
        method: "POST",
        auth: false,
        body: JSON.stringify({
          identifier,
          password,
          totp_code: totpCode || undefined,
          platform: "admin-web",
        }),
      });
      if (!isStaffRole(res.data.user.roles)) {
        setError("Access denied: this account does not have a staff, moderator, or admin role.");
        return;
      }
      setSession(res.data.access_token, res.data.refresh_token, res.data.user);
      router.replace("/dashboard");
    } catch (err) {
      if (err instanceof AdminApiError && err.code === "AUTH_2FA_REQUIRED") {
        setNeedsTotp(true);
      }
      setError(err instanceof Error ? err.message : "Login failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-900 p-4">
      <form onSubmit={handleSubmit} className="w-full max-w-md rounded-2xl bg-white p-8 shadow-2xl dark:bg-slate-950">
        <div className="mb-6 flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 text-white">
            <ShieldCheck className="h-5 w-5" />
          </span>
          <div>
            <h1 className="text-xl font-bold">AponBazar Admin</h1>
            <p className="text-xs text-slate-500">Staff, Moderator & Super Admin Portal</p>
          </div>
        </div>

        {error && (
          <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
            {error}
          </div>
        )}

        <div className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold">Staff Email or Phone</label>
            <input
              type="text"
              required
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-900"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-900"
            />
          </div>
          {needsTotp && (
            <div>
              <label className="mb-1 block text-xs font-semibold">TOTP 2FA Code</label>
              <input
                type="text"
                maxLength={6}
                required
                value={totpCode}
                onChange={(e) => setTotpCode(e.target.value)}
                className="w-full rounded-xl border border-emerald-500 bg-emerald-50 px-3.5 py-2.5 font-mono text-sm tracking-widest dark:bg-slate-900"
              />
            </div>
          )}
          <button
            type="submit"
            disabled={loading}
            className="btn-primary w-full rounded-xl py-2.5 text-sm font-semibold disabled:opacity-60"
          >
            {loading ? "Signing in..." : "Sign in to Admin Portal"}
          </button>
        </div>
      </form>
    </div>
  );
}
