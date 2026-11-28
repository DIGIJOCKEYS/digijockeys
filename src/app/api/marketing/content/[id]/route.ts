import { NextResponse } from "next/server";

import {
  deleteContentItem,
  updateContentItem,
} from "@/lib/marketing/content-store";
import {
  isContentPillar,
  isContentStatus,
  isMarketingPlatform,
  isPostType,
} from "@/lib/marketing/types";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  if (!id) {
    return NextResponse.json({ error: "Missing content id" }, { status: 400 });
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const action = typeof body.action === "string" ? body.action : "update_fields";
  const patch: Parameters<typeof updateContentItem>[1] = {};

  if (typeof body.title === "string" && body.title.trim()) {
    patch.title = body.title.trim();
  }
  if (typeof body.brief === "string") {
    patch.brief = body.brief;
  }
  if (typeof body.draftCaption === "string") {
    patch.draft_caption = body.draftCaption;
  }
  if (typeof body.reviewNote === "string") {
    patch.review_note = body.reviewNote;
  }
  if (typeof body.platform === "string" && isMarketingPlatform(body.platform)) {
    patch.platform = body.platform;
  }
  if (typeof body.pillar === "string" && isContentPillar(body.pillar)) {
    patch.pillar = body.pillar;
  }
  if (typeof body.postType === "string" && isPostType(body.postType)) {
    patch.post_type = body.postType;
  }
  if (Array.isArray(body.mediaUrls)) {
    patch.media_urls = body.mediaUrls.filter(
      (v): v is string => typeof v === "string" && v.trim().length > 0,
    );
  }
  if (body.scheduledAt === null || typeof body.scheduledAt === "string") {
    patch.scheduled_at =
      typeof body.scheduledAt === "string" && body.scheduledAt.trim()
        ? body.scheduledAt.trim()
        : null;
  }

  if (action === "save_draft") {
    patch.status = "draft";
  } else if (action === "submit_review") {
    patch.status = "review";
  } else if (action === "approve") {
    patch.status = "approved";
    if (typeof body.reviewNote !== "string") {
      patch.review_note = "";
    }
  } else if (action === "request_revision") {
    patch.status = "draft";
  } else if (typeof body.status === "string" && isContentStatus(body.status)) {
    patch.status = body.status;
  }

  const updated = await updateContentItem(id, patch);
  if (!updated.ok) {
    return NextResponse.json({ error: updated.error }, { status: updated.status });
  }

  return NextResponse.json({ item: updated.item });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  if (!id) {
    return NextResponse.json({ error: "Missing content id" }, { status: 400 });
  }

  const deleted = await deleteContentItem(id);
  if (!deleted.ok) {
    return NextResponse.json({ error: deleted.error }, { status: deleted.status });
  }

  return NextResponse.json({ ok: true });
}
