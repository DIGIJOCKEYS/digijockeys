import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { CalendarPage } from "@/components/mission-control/calendar-page";
import { loadMissionControlView } from "@/lib/monitoring/mission-control-view";
import { fetchReplizOverview } from "@/lib/repliz/client";

export const metadata: Metadata = { title: "Calendar" };
export const dynamic = "force-dynamic";

export default async function CalendarRoute() {
  const [missionControl, repliz] = await Promise.all([
    loadMissionControlView(),
    fetchReplizOverview(),
  ]);
  if (missionControl.status === "signed_out") redirect("/login");

  return (
    <CalendarPage
      schedules={missionControl.status === "ok" ? (missionControl.schedules ?? null) : null}
      collectedAt={
        missionControl.status === "ok"
          ? (missionControl.collectedAt?.schedules ?? null)
          : null
      }
      replizConfigured={repliz.configured}
      replizSchedules={repliz.schedules}
      replizError={repliz.error}
    />
  );
}
