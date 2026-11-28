import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { MarketingOverview } from "@/components/business/business-dashboard";
import { listContentItems } from "@/lib/marketing/content-store";
import { loadMissionControlView } from "@/lib/monitoring/mission-control-view";

export const metadata: Metadata = { title: "Marketing Overview" };
export const dynamic = "force-dynamic";

export default async function MarketingOverviewRoute() {
  const [view, marketing] = await Promise.all([loadMissionControlView(), listContentItems()]);
  if (view.status === "signed_out") redirect("/login?next=/marketing/overview");
  return <MarketingOverview content={marketing.items} />;
}
