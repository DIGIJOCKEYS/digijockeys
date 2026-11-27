import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { DashboardShell, type SourceStatusSummary } from "@/components/layout/dashboard-shell";
import { getSupabaseAuthenticatedUser } from "@/lib/supabase/auth";
import { getSupabasePublicConfig } from "@/lib/supabase/config";
import { loadMonitoringView } from "@/lib/monitoring/snapshot";

export const dynamic = "force-dynamic";

/**
 * Summarise how many sources actually answered. The header must never claim a
 * blanket "not connected" while the page below it renders live values.
 */
async function resolveSourceStatus(): Promise<SourceStatusSummary> {
  try {
    const view = await loadMonitoringView();
    if (view.status !== "ok") {
      return { label: "Sources not connected", ariaLabel: "Monitoring sources not connected", state: "disconnected" };
    }
    const bundle = view.result?.ok ? view.result.data : undefined;
    if (!bundle) {
      return { label: "Sources not connected", ariaLabel: "Monitoring sources not connected", state: "disconnected" };
    }
    // The status grid shows three collected sources plus the collector itself and
    // Supabase, so the header must count five — not three — or the two disagree.
    const collected = [bundle.vps, bundle.hermes, bundle.ninerouter];
    const connected = collected.filter((source) => source.source.status === "connected").length;
    const total = collected.length + 2;
    const live = connected + 2;

    if (connected === 0) {
      return { label: "Sources not connected", ariaLabel: "Monitoring sources not connected", state: "disconnected" };
    }
    if (live < total) {
      return {
        label: `${live} of ${total} sources live`,
        ariaLabel: `${live} of ${total} monitoring sources connected`,
        state: "partial",
      };
    }
    return {
      label: `${live} of ${total} sources live`,
      ariaLabel: `${live} of ${total} monitoring sources connected`,
      state: "connected",
    };
  } catch {
    return { label: "Sources not connected", ariaLabel: "Monitoring sources not connected", state: "disconnected" };
  }
}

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
    const sourceStatus = await resolveSourceStatus();
    return (
      <DashboardShell userEmail={user.email ?? null} sourceStatus={sourceStatus}>
        {children}
      </DashboardShell>
    );
  }

  return <DashboardShell>{children}</DashboardShell>;
}
