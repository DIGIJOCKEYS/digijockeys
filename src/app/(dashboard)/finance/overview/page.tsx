import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { FinanceOverview } from "@/components/business/business-dashboard";
import { listFinanceEntries } from "@/lib/finance/finance-store";
import { loadMissionControlView } from "@/lib/monitoring/mission-control-view";

export const metadata: Metadata = { title: "Finance Overview" };
export const dynamic = "force-dynamic";

export default async function FinanceOverviewRoute() {
  const [view, finance] = await Promise.all([loadMissionControlView(), listFinanceEntries()]);
  if (view.status === "signed_out") redirect("/login?next=/finance/overview");
  return <FinanceOverview entries={finance.entries} />;
}
