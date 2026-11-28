import { NextResponse } from "next/server";
import { listGwsInbox } from "@/lib/google/gws-client";

export async function GET() {
  const messages = await listGwsInbox();
  return NextResponse.json({ messages });
}
