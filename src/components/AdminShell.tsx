"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { useEffect, type ReactNode } from "react";
import {
  Flag,
  FolderTree,
  LayoutDashboard,
  LogOut,
  Moon,
  ScrollText,
  Settings,
  ShieldCheck,
  Sparkles,
  Sun,
  Users,
} from "lucide-react";
import {
  canManageCategories,
  canManageUsers,
  canModerate,
  canReadAuditLogs,
  isStaffRole,
} from "@/lib/rbac";
import { useAdminAuth } from "@/store/useAdminAuth";

export function AdminShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const { user, hydrated, clearSession } = useAdminAuth();

  useEffect(() => {
    if (!hydrated) return;
    if (!user || !isStaffRole(user.roles)) {
      router.replace("/login");
    }
  }, [hydrated, user, router]);

  if (!hydrated || !user || !isStaffRole(user.roles)) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-slate-500">
        Loading admin portal...
      </div>
    );
  }

  const roles = user.roles;
  const nav = [
    { href: "/dashboard", label: "Overview", icon: LayoutDashboard, show: true },
    { href: "/moderation", label: "Moderation", icon: ShieldCheck, show: canModerate(roles) },
    { href: "/reports", label: "Reports", icon: Flag, show: true },
    { href: "/users", label: "Users & Roles", icon: Users, show: canManageUsers(roles) },
    { href: "/categories", label: "Categories", icon: FolderTree, show: canManageCategories(roles) },
    { href: "/vector-search", label: "AI Vector Search", icon: Sparkles, show: canReadAuditLogs(roles) },
    { href: "/settings", label: "Settings", icon: Settings, show: canReadAuditLogs(roles) },
    { href: "/audit-logs", label: "Audit Logs", icon: ScrollText, show: canReadAuditLogs(roles) },
  ].filter((item) => item.show);

  return (
    <div className="flex min-h-screen">
      {/* Sidebar */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col bg-slate-900 text-slate-200 md:flex">
        <div className="flex h-16 items-center gap-2.5 border-b border-slate-800 px-5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-600 text-white">
            <ShieldCheck className="h-4 w-4" />
          </span>
          <div>
            <div className="text-sm font-bold text-white">AponBazar</div>
            <div className="text-[10px] uppercase tracking-wider text-emerald-400">Admin Portal</div>
          </div>
        </div>

        <nav className="flex-1 space-y-1 p-3">
          {nav.map((item) => {
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                  active
                    ? "bg-emerald-600 text-white"
                    : "text-slate-300 hover:bg-slate-800 hover:text-white"
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-slate-800 p-4 text-xs">
          <div className="truncate font-semibold text-white">{user.full_name}</div>
          <div className="mt-0.5 truncate text-slate-400">{user.email || user.phone}</div>
          <div className="mt-2 flex flex-wrap gap-1">
            {roles.map((r) => (
              <span key={r} className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-emerald-300">
                {r}
              </span>
            ))}
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white/90 px-6 backdrop-blur-md dark:border-slate-800 dark:bg-slate-950/90">
          <div className="flex items-center gap-2 overflow-x-auto md:hidden">
            {nav.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-semibold ${
                  pathname === item.href ? "bg-emerald-600 text-white" : "text-slate-600 dark:text-slate-300"
                }`}
              >
                {item.label}
              </Link>
            ))}
          </div>
          <div className="hidden text-sm font-semibold text-slate-600 md:block dark:text-slate-300">
            Role-Based Operations Console
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              className="rounded-lg border border-slate-200 p-2 hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
              aria-label="Toggle theme"
            >
              <Sun className="hidden h-4 w-4 dark:block" />
              <Moon className="block h-4 w-4 dark:hidden" />
            </button>
            <button
              type="button"
              onClick={() => {
                clearSession();
                router.replace("/login");
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50 dark:border-slate-700 dark:hover:bg-red-950/40"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign out
            </button>
          </div>
        </header>
        <main className="flex-1 p-6">{children}</main>
      </div>
    </div>
  );
}
