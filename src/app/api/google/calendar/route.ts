import { NextResponse } from "next/server";
import { listGwsCalendarEvents } from "@/lib/google/gws-client";

export async function GET() {
  const events = await listGwsCalendarEvents();
  return NextResponse.json({ events });
}
