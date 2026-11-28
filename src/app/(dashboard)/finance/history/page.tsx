import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { FinanceHistoryPage } from "@/components/business/finance-history";
import { listFinanceEntries } from "@/lib/finance/finance-store";
import { loadMissionControlView } from "@/lib/monitoring/mission-control-view";

export const metadata: Metadata = { title: "Finance History" };
export const dynamic = "force-dynamic";

export default async function FinanceHistoryRoute() {
  const [view, finance] = await Promise.all([loadMissionControlView(), listFinanceEntries()]);
  if (view.status === "signed_out") redirect("/login?next=/finance/history");
  return <FinanceHistoryPage initialEntries={finance.entries} />;
}
