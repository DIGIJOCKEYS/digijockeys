import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { MemoryPage } from "@/components/mission-control/memory-page";
import { loadMissionControlView } from "@/lib/monitoring/mission-control-view";

export const metadata: Metadata = { title: "Memory" };
export const dynamic = "force-dynamic";

export default async function MemoryRoute() {
  const missionControl = await loadMissionControlView();
  if (missionControl.status === "signed_out") redirect("/login");

  return (
    <MemoryPage
      memory={missionControl.status === "ok" ? (missionControl.memory ?? null) : null}
      collectedAt={
        missionControl.status === "ok" ? (missionControl.collectedAt?.memory ?? null) : null
      }
    />
  );
}
