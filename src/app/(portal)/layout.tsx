import type { ReactNode } from "react";
import { AdminShell } from "@/components/AdminShell";

export default function PortalLayout({ children }: { children: ReactNode }) {
  return <AdminShell>{children}</AdminShell>;
}
