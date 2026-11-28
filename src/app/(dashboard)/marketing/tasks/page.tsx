import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { MarketingTaskBoard } from "@/components/business/marketing-task-board";
import { listContentItems } from "@/lib/marketing/content-store";
import { loadMissionControlView } from "@/lib/monitoring/mission-control-view";

export const metadata: Metadata = { title: "Marketing Task Board" };
export const dynamic = "force-dynamic";

export default async function MarketingTasksRoute() {
  const [view, content] = await Promise.all([loadMissionControlView(), listContentItems()]);
  if (view.status === "signed_out") redirect("/login?next=/marketing/tasks");
  return <MarketingTaskBoard items={content.items} />;
}
