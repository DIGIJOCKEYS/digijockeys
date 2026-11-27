import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { getSupabaseAuthenticatedUser } from "@/lib/supabase/auth";
import { getSupabasePublicConfig } from "@/lib/supabase/config";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({ children }: Readonly<{ children: ReactNode }>) {
  let configured = false;
  try {
    configured = getSupabasePublicConfig() !== null;
  } catch {
    configured = false;
  }

  // When auth is configured the dashboard is private: no session, no shell.
  // When it is not configured we still render, because the page itself explains
  // the missing configuration rather than silently showing an empty dashboard.
  if (configured) {
    const user = await getSupabaseAuthenticatedUser();
    if (!user) redirect("/login?next=/overview");
    return <DashboardShell userEmail={user.email ?? null}>{children}</DashboardShell>;
  }

  return <DashboardShell>{children}</DashboardShell>;
}
