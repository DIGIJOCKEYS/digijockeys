import { redirect } from "next/navigation";

import { OfficeShell } from "@/components/virtual-office/office-shell";
import { loadMissionControlView } from "@/lib/monitoring/mission-control-view";
import { loadMonitoringView } from "@/lib/monitoring/snapshot";
import { buildOfficeStations } from "@/lib/monitoring/view-model";

export const dynamic = "force-dynamic";

export default async function VirtualOfficePage() {
  const [monitoring, missionControl] = await Promise.all([
    loadMonitoringView(),
    loadMissionControlView(),
  ]);

  if (monitoring.status === "signed_out") redirect("/login");

  const stations = monitoring.result?.ok
    ? buildOfficeStations(monitoring.result.data)
    : [];

  return (
    <OfficeShell
      stations={stations}
      freshness={
        monitoring.result?.ok
          ? {
              plane: monitoring.plane ?? "supabase",
              collectedAt:
                monitoring.result.data.hermes.source.last_success_at ?? null,
            }
          : null
      }
      missionControl={missionControl.status === "ok" ? missionControl : null}
    />
  );
}
