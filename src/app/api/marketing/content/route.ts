import { NextResponse } from "next/server";

import { createContentBrief, listContentItems } from "@/lib/marketing/content-store";
import {
  isContentPillar,
  isMarketingPlatform,
  isPostType,
} from "@/lib/marketing/types";

export async function GET() {
  const result = await listContentItems();
  if (result.error === "Unauthorized") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return NextResponse.json(result);
}

export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const title = typeof body.title === "string" ? body.title.trim() : "";
  const brief = typeof body.brief === "string" ? body.brief.trim() : "";
  const platform = typeof body.platform === "string" ? body.platform : "";
  const pillar = typeof body.pillar === "string" ? body.pillar : "";
  const postType = typeof body.postType === "string" ? body.postType : "text";
  const assignedTo =
    typeof body.assignedTo === "string" && body.assignedTo.trim()
      ? body.assignedTo.trim()
      : "marketing-manager";
  const scheduledAt =
    typeof body.scheduledAt === "string" && body.scheduledAt.trim()
      ? body.scheduledAt.trim()
      : null;

  if (!title || title.length > 200) {
    return NextResponse.json(
      { error: "Judul brief wajib diisi (maks 200 karakter)." },
      { status: 400 },
    );
  }
  if (!isMarketingPlatform(platform)) {
    return NextResponse.json({ error: "Platform tidak valid." }, { status: 400 });
  }
  if (!isContentPillar(pillar)) {
    return NextResponse.json({ error: "Pilar konten tidak valid." }, { status: 400 });
  }
  if (!isPostType(postType)) {
    return NextResponse.json({ error: "Tipe post tidak valid." }, { status: 400 });
  }

  const created = await createContentBrief({
    title,
    brief,
    platform,
    pillar,
    postType,
    assignedTo,
    scheduledAt,
  });

  if (!created.ok) {
    return NextResponse.json({ error: created.error }, { status: created.status });
  }

  return NextResponse.json({ item: created.item }, { status: 201 });
}
