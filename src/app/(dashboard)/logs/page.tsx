import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { LogsPage } from "@/components/mission-control/logs-page";
import { loadMissionControlView } from "@/lib/monitoring/mission-control-view";

export const metadata: Metadata = { title: "Logs" };
export const dynamic = "force-dynamic";

export default async function LogsRoute() {
  const missionControl = await loadMissionControlView();
  if (missionControl.status === "signed_out") redirect("/login");

  return (
    <LogsPage
      logs={missionControl.status === "ok" ? (missionControl.logs ?? null) : null}
      collectedAt={
        missionControl.status === "ok" ? (missionControl.collectedAt?.logs ?? null) : null
      }
    />
  );
}
