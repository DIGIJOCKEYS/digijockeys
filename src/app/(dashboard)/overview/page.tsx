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

  // Collector enablement is a backend decision, not a frontend env var: read it
  // from the snapshot itself so the card cannot disagree with the data next to it.
  const bundle = view.status === "ok" && view.result?.ok ? view.result.data : undefined;
  const sources = bundle ? [bundle.vps, bundle.hermes, bundle.ninerouter] : [];
  const collectorEnabled = sources.some(
    (source) => source.source.status !== "not_configured",
  );

  return (
    <OverviewDashboard
      view={view}
      collectorEnabled={collectorEnabled}
      supabaseConfigured={supabaseConfigured}
    />
  );
}
