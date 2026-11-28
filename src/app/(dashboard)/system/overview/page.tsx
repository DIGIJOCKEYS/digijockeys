import type { Metadata } from "next";
import { OverviewDashboard } from "@/components/dashboard/overview-dashboard";
import { loadMonitoringView } from "@/lib/monitoring/snapshot";
import { getSupabasePublicConfig } from "@/lib/supabase/config";

export const metadata: Metadata = { title: "System Overview" };
export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function SystemOverviewPage() {
  const view = await loadMonitoringView();

  let supabaseConfigured = false;
  try {
    supabaseConfigured = getSupabasePublicConfig() !== null;
  } catch {
    supabaseConfigured = false;
  }

  const bundle = view.status === "ok" && view.result?.ok ? view.result.data : undefined;
  const sources = bundle ? [bundle.vps, bundle.hermes, bundle.ninerouter] : [];
  const collectorEnabled = sources.some((s) => s.source.status !== "not_configured");

  return (
    <OverviewDashboard
      view={view}
      collectorEnabled={collectorEnabled}
      supabaseConfigured={supabaseConfigured}
    />
  );
}
