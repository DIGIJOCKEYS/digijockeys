import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { CalendarPage } from "@/components/mission-control/calendar-page";
import type { ReplizSchedule } from "@/lib/marketing/types";
import { listGwsCalendarEvents } from "@/lib/google/gws-client";
import { loadMissionControlView } from "@/lib/monitoring/mission-control-view";
import { fetchReplizOverview } from "@/lib/repliz/client";

export const metadata: Metadata = { title: "Calendar" };
export const dynamic = "force-dynamic";

export default async function CalendarRoute() {
  const [missionControl, repliz, googleEvents] = await Promise.all([
    loadMissionControlView(),
    fetchReplizOverview(),
    listGwsCalendarEvents(),
  ]);
  
  if (missionControl.status === "signed_out") redirect("/login");

  const gEvents: ReplizSchedule[] = googleEvents.map(e => ({
    id: e.id,
    accountId: "google-calendar",
    platform: "google",
    title: e.summary,
    description: "",
    status: e.status,
    type: "event",
    scheduleAt: e.start.dateTime || e.start.date || null,
    errorMessage: null,
  }));

  const allRepliz = [...repliz.schedules, ...gEvents];

  return (
    <CalendarPage
      schedules={missionControl.status === "ok" ? (missionControl.schedules ?? null) : null}
      collectedAt={
        missionControl.status === "ok"
          ? (missionControl.collectedAt?.schedules ?? null)
          : null
      }
      replizConfigured={repliz.configured}
      replizSchedules={allRepliz}
      replizError={repliz.error}
    />
  );
}
