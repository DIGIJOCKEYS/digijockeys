import { NextResponse } from "next/server";
import { listGwsDriveFiles } from "@/lib/google/gws-client";

export async function GET() {
  const files = await listGwsDriveFiles();
  return NextResponse.json({ files });
}
