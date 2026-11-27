import type { Metadata } from "next";
import { OverviewDashboard } from "@/components/dashboard/overview-dashboard";
import { loadMonitoringView } from "@/lib/monitoring/snapshot";
import { getSupabasePublicConfig } from "@/lib/supabase/config";

export const metadata: Metadata = { title: "Overview" };

// Operational data is private and time-sensitive: never prerendered, never cached.
export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function OverviewPage() {
  const view = await loadMonitoringView();

  let supabaseConfigured = false;
  try {
    supabaseConfigured = getSupabasePublicConfig() !== null;
  } catch {
    supabaseConfigured = false;
  }

  const collectorEnabled = (process.env.DJ_ENABLED_COLLECTORS ?? "").trim().length > 0;

  return (
    <OverviewDashboard
      view={view}
      collectorEnabled={collectorEnabled}
      supabaseConfigured={supabaseConfigured}
    />
  );
}
