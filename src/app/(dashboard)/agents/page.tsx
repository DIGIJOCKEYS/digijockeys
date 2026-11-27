import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { AgentsPage } from "@/components/mission-control/agents-page";
import { loadMissionControlView } from "@/lib/monitoring/mission-control-view";
import { loadMonitoringView } from "@/lib/monitoring/snapshot";
import { buildOfficeStations } from "@/lib/monitoring/view-model";

export const metadata: Metadata = { title: "Agents" };
export const dynamic = "force-dynamic";

export default async function AgentsRoute() {
  const [monitoring, missionControl] = await Promise.all([
    loadMonitoringView(),
    loadMissionControlView(),
  ]);
  if (monitoring.status === "signed_out") redirect("/login");

  const bundle = monitoring.result?.ok ? monitoring.result.data : null;

  return (
    <AgentsPage
      stations={bundle ? buildOfficeStations(bundle) : []}
      gateway={bundle?.hermes.data?.gateway ?? null}
      hermesStatus={bundle?.hermes.source.status ?? null}
      hermesObservedAt={bundle?.hermes.source.last_success_at ?? null}
      usage={missionControl.status === "ok" ? (missionControl.usage ?? null) : null}
      sessions={missionControl.status === "ok" ? (missionControl.sessions ?? null) : null}
      schedules={missionControl.status === "ok" ? (missionControl.schedules ?? null) : null}
      collectedAt={missionControl.status === "ok" ? (missionControl.collectedAt ?? null) : null}
    />
  );
}
