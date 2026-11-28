import "server-only";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  isContentPillar,
  isContentStatus,
  isMarketingPlatform,
  isPostType,
  type ContentItem,
  type ContentPillar,
  type ContentStatus,
  type MarketingPlatform,
  type PostType,
} from "./types";

type ContentRow = {
  id: string;
  title: string;
  brief: string;
  draft_caption: string;
  review_note: string;
  platform: string;
  pillar: string;
  post_type: string;
  media_urls: unknown;
  status: string;
  assigned_to: string;
  scheduled_at: string | null;
  repliz_account_id: string | null;
  repliz_schedule_id: string | null;
  repliz_status: string | null;
  created_at: string;
  updated_at: string;
};

function mapRow(row: ContentRow): ContentItem {
  const mediaUrls = Array.isArray(row.media_urls)
    ? row.media_urls.filter((v): v is string => typeof v === "string")
    : [];
  return {
    id: row.id,
    title: row.title,
    brief: row.brief ?? "",
    draftCaption: row.draft_caption ?? "",
    reviewNote: row.review_note ?? "",
    platform: isMarketingPlatform(row.platform) ? row.platform : "instagram",
    pillar: isContentPillar(row.pillar) ? row.pillar : "tech_edu",
    postType: isPostType(row.post_type) ? row.post_type : "text",
    mediaUrls,
    status: isContentStatus(row.status) ? row.status : "brief",
    assignedTo: row.assigned_to ?? "marketing-manager",
    scheduledAt: row.scheduled_at,
    replizAccountId: row.repliz_account_id,
    replizScheduleId: row.repliz_schedule_id,
    replizStatus: row.repliz_status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function isMissingTableError(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  return (
    error.code === "42P01" ||
    error.code === "PGRST205" ||
    (error.message ?? "").includes("content_items")
  );
}

export type ContentListResult = {
  tableReady: boolean;
  items: ContentItem[];
  error: string | null;
};

export async function listContentItems(): Promise<ContentListResult> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { tableReady: false, items: [], error: "Supabase client belum terkonfigurasi." };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { tableReady: false, items: [], error: "Unauthorized" };
  }

  const { data, error } = await supabase
    .from("content_items")
    .select("*")
    .order("updated_at", { ascending: false })
    .limit(200);

  if (error) {
    if (isMissingTableError(error)) {
      return {
        tableReady: false,
        items: [],
        error: "Tabel Supabase `content_items` belum dibuat (jalankan migration 20261128000200).",
      };
    }
    return { tableReady: true, items: [], error: error.message };
  }

  return {
    tableReady: true,
    items: ((data ?? []) as ContentRow[]).map(mapRow),
    error: null,
  };
}

export async function createContentBrief(input: {
  title: string;
  brief: string;
  platform: MarketingPlatform;
  pillar: ContentPillar;
  postType: PostType;
  assignedTo?: string;
  scheduledAt?: string | null;
}): Promise<{ ok: true; item: ContentItem } | { ok: false; error: string; status: number }> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { ok: false, error: "Supabase not configured", status: 500 };

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Unauthorized", status: 401 };

  const { data, error } = await supabase
    .from("content_items")
    .insert({
      title: input.title.trim(),
      brief: input.brief.trim(),
      platform: input.platform,
      pillar: input.pillar,
      post_type: input.postType,
      assigned_to: (input.assignedTo ?? "marketing-manager").trim() || "marketing-manager",
      scheduled_at: input.scheduledAt ?? null,
      status: "brief",
      created_by: user.id,
    })
    .select("*")
    .single();

  if (error) {
    return { ok: false, error: error.message, status: 400 };
  }

  return { ok: true, item: mapRow(data as ContentRow) };
}

export async function getContentItemById(
  id: string,
): Promise<{ ok: true; item: ContentItem } | { ok: false; error: string; status: number }> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { ok: false, error: "Supabase not configured", status: 500 };

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Unauthorized", status: 401 };

  const { data, error } = await supabase
    .from("content_items")
    .select("*")
    .eq("id", id)
    .single();

  if (error || !data) {
    return { ok: false, error: error?.message ?? "Item not found", status: 404 };
  }

  return { ok: true, item: mapRow(data as ContentRow) };
}

export async function updateContentItem(
  id: string,
  patch: Partial<{
    title: string;
    brief: string;
    draft_caption: string;
    review_note: string;
    platform: MarketingPlatform;
    pillar: ContentPillar;
    post_type: PostType;
    media_urls: string[];
    status: ContentStatus;
    assigned_to: string;
    scheduled_at: string | null;
    repliz_account_id: string | null;
    repliz_schedule_id: string | null;
    repliz_status: string | null;
  }>,
): Promise<{ ok: true; item: ContentItem } | { ok: false; error: string; status: number }> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { ok: false, error: "Supabase not configured", status: 500 };

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Unauthorized", status: 401 };

  const { data, error } = await supabase
    .from("content_items")
    .update(patch)
    .eq("id", id)
    .select("*")
    .single();

  if (error || !data) {
    return { ok: false, error: error?.message ?? "Update failed", status: 400 };
  }

  return { ok: true, item: mapRow(data as ContentRow) };
}

export async function deleteContentItem(
  id: string,
): Promise<{ ok: true } | { ok: false; error: string; status: number }> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { ok: false, error: "Supabase not configured", status: 500 };

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Unauthorized", status: 401 };

  const { error } = await supabase.from("content_items").delete().eq("id", id);
  if (error) return { ok: false, error: error.message, status: 400 };
  return { ok: true };
}
