import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { TaskBoardPage } from "@/components/mission-control/task-board-page";
import { listContentItems } from "@/lib/marketing/content-store";
import { loadMissionControlView } from "@/lib/monitoring/mission-control-view";
import { fetchReplizOverview } from "@/lib/repliz/client";

export const metadata: Metadata = { title: "Task Board" };
export const dynamic = "force-dynamic";

export default async function TasksRoute() {
  const [missionControl, contentResult, repliz] = await Promise.all([
    loadMissionControlView(),
    listContentItems(),
    fetchReplizOverview(),
  ]);
  if (missionControl.status === "signed_out") redirect("/login");

  return (
    <TaskBoardPage
      tasks={missionControl.status === "ok" ? (missionControl.tasks ?? null) : null}
      collectedAt={
        missionControl.status === "ok" ? (missionControl.collectedAt?.tasks ?? null) : null
      }
      error={missionControl.status === "unavailable" ? (missionControl.error ?? null) : null}
      marketing={{
        items: contentResult.items,
        tableReady: contentResult.tableReady,
        contentError: contentResult.error,
        replizConfigured: repliz.configured,
        replizAccounts: repliz.accounts,
        replizError: repliz.error,
      }}
    />
  );
}
