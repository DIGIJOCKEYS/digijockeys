import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { BusinessDashboard } from "@/components/business/business-dashboard";
import { listFinanceEntries } from "@/lib/finance/finance-store";
import { listContentItems } from "@/lib/marketing/content-store";
import { loadMissionControlView } from "@/lib/monitoring/mission-control-view";

export const metadata: Metadata = { title: "Overview" };
export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function OverviewPage() {
  const [missionControl, finance, marketing] = await Promise.all([
    loadMissionControlView(),
    listFinanceEntries(),
    listContentItems(),
  ]);
  if (missionControl.status === "signed_out") redirect("/login?next=/overview");
  return <BusinessDashboard entries={finance.entries} content={marketing.items} />;
}
