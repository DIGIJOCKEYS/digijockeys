import { NextResponse } from "next/server";

import {
  getContentItemById,
  updateContentItem,
} from "@/lib/marketing/content-store";
import {
  createReplizSchedule,
  deleteReplizSchedule,
  retryReplizSchedule,
} from "@/lib/repliz/client";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ error: "Supabase not configured" }, { status: 500 });
  }
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const action = typeof body.action === "string" ? body.action : "schedule";
  const contentId = typeof body.contentId === "string" ? body.contentId : "";

  if (action === "retry") {
    const scheduleId = typeof body.scheduleId === "string" ? body.scheduleId : "";
    if (!scheduleId) {
      return NextResponse.json({ error: "scheduleId wajib diisi." }, { status: 400 });
    }
    const retried = await retryReplizSchedule(scheduleId);
    if (!retried.ok) {
      return NextResponse.json({ error: retried.error }, { status: 502 });
    }
    if (contentId) {
      await updateContentItem(contentId, {
        status: "scheduled",
        repliz_status: "retrying",
      });
    }
    return NextResponse.json({ ok: true });
  }

  if (action === "cancel") {
    const scheduleId = typeof body.scheduleId === "string" ? body.scheduleId : "";
    if (!scheduleId) {
      return NextResponse.json({ error: "scheduleId wajib diisi." }, { status: 400 });
    }
    const removed = await deleteReplizSchedule(scheduleId);
    if (!removed.ok) {
      return NextResponse.json({ error: removed.error }, { status: 502 });
    }
    if (contentId) {
      await updateContentItem(contentId, {
        status: "approved",
        repliz_schedule_id: null,
        repliz_status: "cancelled",
      });
    }
    return NextResponse.json({ ok: true });
  }

  if (!contentId) {
    return NextResponse.json({ error: "contentId wajib diisi." }, { status: 400 });
  }
  const accountId = typeof body.accountId === "string" ? body.accountId.trim() : "";
  if (!accountId) {
    return NextResponse.json(
      { error: "Pilih akun Repliz tujuan terlebih dahulu." },
      { status: 400 },
    );
  }

  const existing = await getContentItemById(contentId);
  if (!existing.ok) {
    return NextResponse.json({ error: existing.error }, { status: existing.status });
  }

  const item = existing.item;
  const caption = item.draftCaption.trim() || item.brief.trim();
  if (!caption) {
    return NextResponse.json(
      { error: "Draf caption masih kosong; isi draf sebelum publish/jadwalkan." },
      { status: 400 },
    );
  }

  const mode = action === "publish_now" ? "publish_now" : "schedule";
  const scheduleAtRaw =
    mode === "publish_now"
      ? new Date().toISOString()
      : typeof body.scheduleAt === "string" && body.scheduleAt.trim()
        ? body.scheduleAt.trim()
        : item.scheduledAt;

  if (!scheduleAtRaw || Number.isNaN(Date.parse(scheduleAtRaw))) {
    return NextResponse.json(
      { error: "Tanggal & jam jadwal (scheduleAt) tidak valid." },
      { status: 400 },
    );
  }
  const scheduleIso = new Date(scheduleAtRaw).toISOString();

  const created = await createReplizSchedule({
    accountId,
    type: item.postType,
    title: item.title,
    description: caption,
    mediaUrls: item.mediaUrls,
    scheduleAt: scheduleIso,
  });

  if (!created.ok) {
    await updateContentItem(item.id, {
      status: "failed",
      repliz_account_id: accountId,
      repliz_status: created.error.slice(0, 200),
    });
    return NextResponse.json({ error: created.error }, { status: 502 });
  }

  const updated = await updateContentItem(item.id, {
    status: "scheduled",
    scheduled_at: scheduleIso,
    repliz_account_id: accountId,
    repliz_schedule_id: created.scheduleId,
    repliz_status: mode === "publish_now" ? "queued_now" : "scheduled",
  });

  return NextResponse.json({
    ok: true,
    scheduleId: created.scheduleId,
    item: updated.ok ? updated.item : item,
  });
}
