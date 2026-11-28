import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { MarketingCalendarView, type MarketingEvent } from "@/components/business/marketing-calendar";
import { listGwsCalendarEvents } from "@/lib/google/gws-client";
import { listContentItems } from "@/lib/marketing/content-store";
import { loadMissionControlView } from "@/lib/monitoring/mission-control-view";

export const metadata: Metadata = { title: "Marketing Calendar" };
export const dynamic = "force-dynamic";

export default async function MarketingCalendarRoute() {
  const [view, googleEvents, content] = await Promise.all([
    loadMissionControlView(),
    listGwsCalendarEvents(),
    listContentItems(),
  ]);

  if (view.status === "signed_out") redirect("/login?next=/marketing/calendar");

  const events: MarketingEvent[] = [];

  for (const g of googleEvents) {
    events.push({
      id: `google-${g.id}`,
      title: g.summary,
      start: g.start.dateTime || g.start.date || new Date().toISOString(),
      end: g.end?.dateTime || g.end?.date,
      source: "google",
      summary: g.status === "confirmed" ? "Google Calendar event" : g.status,
    });
  }

  for (const c of content.items) {
    if (c.scheduledAt) {
      events.push({
        id: `content-${c.id}`,
        title: `[${c.platform}] ${c.title}`,
        start: c.scheduledAt,
        source: "marketing",
        summary: `Pillar: ${c.pillar} • Status: ${c.status}`,
      });
    }
  }

  // sort ascending by start
  events.sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime());

  return <MarketingCalendarView events={events} />;
}
