import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { ActivityPage } from "@/components/mission-control/activity-page";
import { loadMissionControlView } from "@/lib/monitoring/mission-control-view";

export const metadata: Metadata = { title: "Activity" };
export const dynamic = "force-dynamic";

export default async function ActivityRoute() {
  const missionControl = await loadMissionControlView();
  if (missionControl.status === "signed_out") redirect("/login");

  return (
    <ActivityPage
      sessions={missionControl.status === "ok" ? (missionControl.sessions ?? null) : null}
      collectedAt={
        missionControl.status === "ok"
          ? (missionControl.collectedAt?.sessions ?? null)
          : null
      }
    />
  );
}
