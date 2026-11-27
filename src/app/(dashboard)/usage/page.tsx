import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { UsagePage } from "@/components/mission-control/usage-page";
import { loadMissionControlView } from "@/lib/monitoring/mission-control-view";

export const metadata: Metadata = { title: "Usage" };
export const dynamic = "force-dynamic";

export default async function UsageRoute() {
  const missionControl = await loadMissionControlView();
  if (missionControl.status === "signed_out") redirect("/login");

  return (
    <UsagePage
      usage={missionControl.status === "ok" ? (missionControl.usage ?? null) : null}
      sessions={missionControl.status === "ok" ? (missionControl.sessions ?? null) : null}
      collectedAt={
        missionControl.status === "ok" ? (missionControl.collectedAt?.usage ?? null) : null
      }
    />
  );
}
