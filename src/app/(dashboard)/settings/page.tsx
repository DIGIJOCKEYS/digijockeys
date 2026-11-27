import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { SettingsPage } from "@/components/mission-control/settings-page";
import { loadMissionControlView } from "@/lib/monitoring/mission-control-view";
import { loadMonitoringView } from "@/lib/monitoring/snapshot";

export const metadata: Metadata = { title: "Settings" };
export const dynamic = "force-dynamic";

export default async function SettingsRoute() {
  const [monitoring, missionControl] = await Promise.all([
    loadMonitoringView(),
    loadMissionControlView(),
  ]);
  if (monitoring.status === "signed_out") redirect("/login");

  const bundle = monitoring.result?.ok ? monitoring.result.data : null;

  return (
    <SettingsPage
      email={monitoring.email ?? null}
      plane={monitoring.plane ?? null}
      sources={
        bundle
          ? [
              { id: "vps", status: bundle.vps.source.status, at: bundle.vps.source.last_success_at },
              { id: "hermes", status: bundle.hermes.source.status, at: bundle.hermes.source.last_success_at },
              { id: "ninerouter", status: bundle.ninerouter.source.status, at: bundle.ninerouter.source.last_success_at },
            ]
          : []
      }
      missionSources={
        missionControl.status === "ok"
          ? Object.entries(missionControl.collectedAt ?? {}).map(([id, at]) => ({ id, at }))
          : []
      }
      missionStatus={missionControl.status}
      schedules={missionControl.status === "ok" ? (missionControl.schedules ?? null) : null}
    />
  );
}
