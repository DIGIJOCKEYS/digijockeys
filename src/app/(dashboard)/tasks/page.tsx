import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { TaskBoardPage } from "@/components/mission-control/task-board-page";
import { loadMissionControlView } from "@/lib/monitoring/mission-control-view";

export const metadata: Metadata = { title: "Task Board" };
export const dynamic = "force-dynamic";

export default async function TasksRoute() {
  const missionControl = await loadMissionControlView();
  if (missionControl.status === "signed_out") redirect("/login");

  return (
    <TaskBoardPage
      tasks={missionControl.status === "ok" ? (missionControl.tasks ?? null) : null}
      collectedAt={
        missionControl.status === "ok" ? (missionControl.collectedAt?.tasks ?? null) : null
      }
      error={missionControl.status === "unavailable" ? (missionControl.error ?? null) : null}
    />
  );
}
