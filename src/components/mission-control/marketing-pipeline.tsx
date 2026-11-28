"use client";

import { useMemo, useState } from "react";
import { Plus, Search, Send, Sparkles } from "lucide-react";

import { EmptyState } from "@/components/ui/empty-state";
import { Panel } from "@/components/ui/panel";
import {
  CONTENT_PILLARS,
  CONTENT_STATUSES,
  MARKETING_PLATFORMS,
  POST_TYPES,
  pillarLabel,
  platformShort,
  type ContentItem,
  type ContentPillar,
  type ContentStatus,
  type MarketingPlatform,
  type PostType,
  type ReplizAccount,
} from "@/lib/marketing/types";
import pageStyles from "./mission-pages.module.css";
import styles from "./marketing-pipeline.module.css";

const STATUS_LABELS: Record<ContentStatus, string> = {
  brief: "Brief",
  draft: "Draft",
  review: "Review",
  approved: "Approved",
  scheduled: "Scheduled",
  published: "Published",
  failed: "Failed",
};

function formatDate(iso: string | null): string {
  if (!iso) return "—";
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return "—";
  return new Date(ms).toLocaleString();
}

function toLocalDatetimeInput(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function MarketingPipeline({
  initialItems,
  tableReady,
  contentError,
  replizConfigured,
  replizAccounts,
  replizError,
}: {
  initialItems: ContentItem[];
  tableReady: boolean;
  contentError: string | null;
  replizConfigured: boolean;
  replizAccounts: ReplizAccount[];
  replizError: string | null;
}) {
  const [items, setItems] = useState<ContentItem[]>(initialItems);
  const [query, setQuery] = useState("");
  const [platformFilter, setPlatformFilter] = useState<"all" | MarketingPlatform>("all");
  const [pillarFilter, setPillarFilter] = useState<"all" | ContentPillar>("all");

  const [showCreate, setShowCreate] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newPlatform, setNewPlatform] = useState<MarketingPlatform>("instagram");
  const [newPillar, setNewPillar] = useState<ContentPillar>("tech_edu");
  const [newPostType, setNewPostType] = useState<PostType>("image");
  const [newBrief, setNewBrief] = useState("");
  const [newScheduleAt, setNewScheduleAt] = useState("");

  const [openItem, setOpenItem] = useState<ContentItem | null>(null);
  const [editBrief, setEditBrief] = useState("");
  const [editCaption, setEditCaption] = useState("");
  const [editMedia, setEditMedia] = useState("");
  const [editReviewNote, setEditReviewNote] = useState("");
  const [editScheduleAt, setEditScheduleAt] = useState("");
  const [selectedAccountId, setSelectedAccountId] = useState("");

  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const accountsByPlatform = useMemo(() => {
    const map = new Map<string, ReplizAccount[]>();
    for (const acc of replizAccounts) {
      const list = map.get(acc.platform) ?? [];
      list.push(acc);
      map.set(acc.platform, list);
    }
    return map;
  }, [replizAccounts]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return items.filter((item) => {
      if (platformFilter !== "all" && item.platform !== platformFilter) return false;
      if (pillarFilter !== "all" && item.pillar !== pillarFilter) return false;
      if (!needle) return true;
      return (
        item.title.toLowerCase().includes(needle) ||
        item.brief.toLowerCase().includes(needle) ||
        item.draftCaption.toLowerCase().includes(needle)
      );
    });
  }, [items, query, platformFilter, pillarFilter]);

  function openDetail(item: ContentItem) {
    setOpenItem(item);
    setEditBrief(item.brief);
    setEditCaption(item.draftCaption);
    setEditMedia(item.mediaUrls.join("\n"));
    setEditReviewNote(item.reviewNote);
    setEditScheduleAt(toLocalDatetimeInput(item.scheduledAt));
    const matchingAccounts = accountsByPlatform.get(item.platform) ?? [];
    setSelectedAccountId(
      item.replizAccountId ?? matchingAccounts[0]?.id ?? replizAccounts[0]?.id ?? "",
    );
    setActionError(null);
    setFeedback(null);
  }

  async function handleCreateBrief(event: React.FormEvent) {
    event.preventDefault();
    if (!newTitle.trim()) return;
    setBusy(true);
    setActionError(null);
    setFeedback(null);
    try {
      const res = await fetch("/api/marketing/content", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: newTitle.trim(),
          brief: newBrief.trim(),
          platform: newPlatform,
          pillar: newPillar,
          postType: newPostType,
          scheduledAt: newScheduleAt ? new Date(newScheduleAt).toISOString() : null,
        }),
      });
      const json = (await res.json()) as { item?: ContentItem; error?: string };
      if (!res.ok || !json.item) {
        setActionError(json.error ?? "Gagal membuat brief.");
      } else {
        setItems((prev) => [json.item!, ...prev]);
        setNewTitle("");
        setNewBrief("");
        setNewScheduleAt("");
        setShowCreate(false);
        setFeedback(`Brief "${json.item.title}" dibuat untuk marketing-manager.`);
      }
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Network error");
    } finally {
      setBusy(false);
    }
  }

  async function handleUpdateItem(
    action: "save_draft" | "submit_review" | "approve" | "request_revision",
  ) {
    if (!openItem) return;
    setBusy(true);
    setActionError(null);
    setFeedback(null);
    const mediaUrls = editMedia
      .split(/\n|,/)
      .map((s) => s.trim())
      .filter(Boolean);
    try {
      const res = await fetch(`/api/marketing/content/${openItem.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          brief: editBrief,
          draftCaption: editCaption,
          reviewNote: editReviewNote,
          mediaUrls,
          scheduledAt: editScheduleAt ? new Date(editScheduleAt).toISOString() : null,
        }),
      });
      const json = (await res.json()) as { item?: ContentItem; error?: string };
      if (!res.ok || !json.item) {
        setActionError(json.error ?? "Gagal update konten.");
      } else {
        setItems((prev) => prev.map((it) => (it.id === json.item!.id ? json.item! : it)));
        openDetail(json.item);
        setFeedback(`Status diperbarui menjadi "${STATUS_LABELS[json.item.status]}".`);
      }
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Network error");
    } finally {
      setBusy(false);
    }
  }

  async function handleReplizDispatch(mode: "schedule" | "publish_now") {
    if (!openItem) return;
    setBusy(true);
    setActionError(null);
    setFeedback(null);
    try {
      // Save latest caption/media first
      const mediaUrls = editMedia
        .split(/\n|,/)
        .map((s) => s.trim())
        .filter(Boolean);
      await fetch(`/api/marketing/content/${openItem.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_fields",
          draftCaption: editCaption,
          mediaUrls,
        }),
      });

      const res = await fetch("/api/marketing/repliz/schedule", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: mode,
          contentId: openItem.id,
          accountId: selectedAccountId,
          scheduleAt:
            mode === "schedule" && editScheduleAt
              ? new Date(editScheduleAt).toISOString()
              : undefined,
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        item?: ContentItem;
        scheduleId?: string | null;
        error?: string;
      };
      if (!res.ok || !json.ok) {
        setActionError(json.error ?? "Gagal mengirim jadwal ke Repliz.");
      } else if (json.item) {
        setItems((prev) => prev.map((it) => (it.id === json.item!.id ? json.item! : it)));
        openDetail(json.item);
        setFeedback(
          mode === "publish_now"
            ? `Dikirim ke antrean publish Repliz (${json.scheduleId ?? "ok"}).`
            : `Dijadwalkan ke Repliz (${json.scheduleId ?? "ok"}).`,
        );
      }
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Network error");
    } finally {
      setBusy(false);
    }
  }

  async function handleDeleteItem() {
    if (!openItem) return;
    setBusy(true);
    setActionError(null);
    try {
      const res = await fetch(`/api/marketing/content/${openItem.id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const json = (await res.json()) as { error?: string };
        setActionError(json.error ?? "Gagal menghapus item.");
      } else {
        setItems((prev) => prev.filter((it) => it.id !== openItem.id));
        setOpenItem(null);
        setFeedback("Item konten dihapus.");
      }
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Network error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={styles.wrap}>
      <div className={styles.headerRow}>
        <div className={styles.platformStrip}>
          {MARKETING_PLATFORMS.map((p) => {
            const connected = accountsByPlatform.get(p.id) ?? [];
            const isConnected = connected.length > 0;
            return (
              <span
                key={p.id}
                className={`${styles.platformPill} ${
                  isConnected ? styles.platformPillConnected : ""
                }`}
                title={
                  isConnected
                    ? connected.map((a) => `@${a.username}`).join(", ")
                    : "Belum terhubung di Repliz — slot siap"
                }
              >
                <span
                  className={`${styles.dot} ${isConnected ? styles.dotConnected : ""}`}
                />
                <strong>{p.short}</strong>
                <span>
                  {isConnected ? `@${connected[0].username}` : "Slot siap"}
                </span>
              </span>
            );
          })}
        </div>

        <button
          type="button"
          className={styles.btnPrimary}
          disabled={!tableReady}
          onClick={() => setShowCreate((v) => !v)}
        >
          <Plus size={13} style={{ verticalAlign: "-2px", marginRight: 4 }} />
          Buat Brief
        </button>
      </div>

      {!tableReady && (
        <p className={pageStyles.warning}>
          {contentError ??
            "Tabel `content_items` belum tersedia di Supabase. Jalankan migration `supabase/migrations/20261128000200_create_content_items.sql`."}
        </p>
      )}

      {!replizConfigured && (
        <p className={pageStyles.note}>
          Repliz API belum dikonfigurasi di environment server (`REPLIZ_ACCESS_KEY` /
          `REPLIZ_SECRET_KEY`). Brief &amp; approval tetap bisa dipakai, publish ke Repliz
          aktif setelah env terpasang.
        </p>
      )}

      {replizError && <p className={pageStyles.warning}>Repliz: {replizError}</p>}
      {actionError && <p className={pageStyles.warning}>{actionError}</p>}
      {feedback && <p className={styles.statusMessage}>{feedback}</p>}

      {showCreate && (
        <Panel label="Buat Brief Konten untuk marketing-manager">
          <form onSubmit={handleCreateBrief} className={styles.wrap}>
            <div className={styles.formGrid}>
              <div className={styles.field}>
                <label htmlFor="brief-title">Judul Konten</label>
                <input
                  id="brief-title"
                  className={styles.input}
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="Misal: 5 Cara Cepat Rapikan Skripsi dengan AI"
                  required
                />
              </div>
              <div className={styles.field}>
                <label htmlFor="brief-platform">Platform</label>
                <select
                  id="brief-platform"
                  className={styles.select}
                  value={newPlatform}
                  onChange={(e) => setNewPlatform(e.target.value as MarketingPlatform)}
                >
                  {MARKETING_PLATFORMS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className={styles.field}>
                <label htmlFor="brief-pillar">Pilar Konten</label>
                <select
                  id="brief-pillar"
                  className={styles.select}
                  value={newPillar}
                  onChange={(e) => setNewPillar(e.target.value as ContentPillar)}
                >
                  {CONTENT_PILLARS.map((pl) => (
                    <option key={pl.id} value={pl.id}>
                      {pl.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className={styles.field}>
                <label htmlFor="brief-type">Tipe Post</label>
                <select
                  id="brief-type"
                  className={styles.select}
                  value={newPostType}
                  onChange={(e) => setNewPostType(e.target.value as PostType)}
                >
                  {POST_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
              <div className={styles.field}>
                <label htmlFor="brief-schedule">Target Jadwal (opsional)</label>
                <input
                  id="brief-schedule"
                  type="datetime-local"
                  className={styles.input}
                  value={newScheduleAt}
                  onChange={(e) => setNewScheduleAt(e.target.value)}
                />
              </div>
            </div>
            <div className={styles.field}>
              <label htmlFor="brief-notes">Instruksi / Brief ke marketing-manager</label>
              <textarea
                id="brief-notes"
                className={styles.textarea}
                value={newBrief}
                onChange={(e) => setNewBrief(e.target.value)}
                placeholder="Angle edukasi, CTA ke digijockeys.vercel.app / WhatsApp, tone santai mahasiswa..."
              />
            </div>
            <div className={styles.actionsRow}>
              <button type="submit" className={styles.btnPrimary} disabled={busy}>
                <Send size={12} style={{ verticalAlign: "-2px", marginRight: 5 }} />
                {busy ? "Menyimpan..." : "Kirim Brief"}
              </button>
              <button
                type="button"
                className={styles.btnSecondary}
                onClick={() => setShowCreate(false)}
              >
                Batal
              </button>
            </div>
          </form>
        </Panel>
      )}

      <div className={pageStyles.filterRow}>
        <label className={pageStyles.searchBox}>
          <Search aria-hidden="true" size={14} />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari judul, brief, atau caption..."
            aria-label="Search marketing content"
          />
        </label>
        <button
          type="button"
          className={platformFilter === "all" ? pageStyles.chipActive : pageStyles.chip}
          onClick={() => setPlatformFilter("all")}
        >
          Semua Platform
        </button>
        {MARKETING_PLATFORMS.map((p) => (
          <button
            key={p.id}
            type="button"
            className={platformFilter === p.id ? pageStyles.chipActive : pageStyles.chip}
            onClick={() => setPlatformFilter(p.id)}
          >
            {p.short}
          </button>
        ))}
      </div>

      <div className={pageStyles.filterRow}>
        <button
          type="button"
          className={pillarFilter === "all" ? pageStyles.chipActive : pageStyles.chip}
          onClick={() => setPillarFilter("all")}
        >
          Semua Pilar
        </button>
        {CONTENT_PILLARS.map((pl) => (
          <button
            key={pl.id}
            type="button"
            className={pillarFilter === pl.id ? pageStyles.chipActive : pageStyles.chip}
            onClick={() => setPillarFilter(pl.id)}
          >
            {pl.label}
          </button>
        ))}
      </div>

      {tableReady && filtered.length === 0 ? (
        <EmptyState
          icon={Sparkles}
          title={items.length === 0 ? "Pipeline konten masih kosong" : "Tidak ada konten yang cocok"}
          description={
            items.length === 0
              ? "Klik 'Buat Brief' untuk mulai mengirim tugas konten edukasi teknologi, tugas kuliah, atau promo Digijockeys ke marketing-manager."
              : "Ubah filter platform, pilar, atau kata kunci pencarian."
          }
        />
      ) : (
        <div className={pageStyles.boardScroll}>
          {CONTENT_STATUSES.map((lane) => {
            const laneItems = filtered.filter((it) => it.status === lane);
            return (
              <section
                key={lane}
                className={pageStyles.column}
                aria-label={`${STATUS_LABELS[lane]} lane`}
              >
                <div className={pageStyles.columnHead}>
                  <span className={pageStyles.columnTitle}>{STATUS_LABELS[lane]}</span>
                  <span className={pageStyles.columnCount}>{laneItems.length}</span>
                </div>
                <div className={pageStyles.columnBody}>
                  {laneItems.length === 0 ? (
                    <span className={pageStyles.cardEmpty}>Kosong</span>
                  ) : (
                    laneItems.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        className={pageStyles.card}
                        onClick={() => openDetail(item)}
                        style={{ textAlign: "left", cursor: "pointer" }}
                      >
                        <h3 className={pageStyles.cardTitle}>{item.title}</h3>
                        <div className={styles.badgeRow}>
                          <span className={styles.miniBadge}>
                            {platformShort(item.platform)}
                          </span>
                          <span className={`${styles.miniBadge} ${styles.pillarBadge}`}>
                            {pillarLabel(item.pillar)}
                          </span>
                          <span className={styles.miniBadge}>{item.postType}</span>
                        </div>
                        <span className={pageStyles.cardMeta}>
                          <span>{item.assignedTo}</span>
                          {item.scheduledAt && <span>{formatDate(item.scheduledAt)}</span>}
                        </span>
                      </button>
                    ))
                  )}
                </div>
              </section>
            );
          })}
        </div>
      )}

      {openItem && (
        <Panel label={`Detail Konten · ${STATUS_LABELS[openItem.status]}`}>
          <div className={pageStyles.detailBody}>
            <div className={pageStyles.detailHead}>
              <h3 className={pageStyles.detailTitle}>{openItem.title}</h3>
              <button
                type="button"
                className={pageStyles.chip}
                onClick={() => setOpenItem(null)}
              >
                Tutup
              </button>
            </div>

            <div className={styles.badgeRow}>
              <span className={styles.miniBadge}>{platformShort(openItem.platform)}</span>
              <span className={`${styles.miniBadge} ${styles.pillarBadge}`}>
                {pillarLabel(openItem.pillar)}
              </span>
              <span className={styles.miniBadge}>{openItem.postType}</span>
              <span className={styles.miniBadge}>PIC: {openItem.assignedTo}</span>
              {openItem.replizScheduleId && (
                <span className={styles.miniBadge}>
                  Repliz ID: {openItem.replizScheduleId}
                </span>
              )}
            </div>

            <div className={styles.field}>
              <label htmlFor="detail-brief">Brief</label>
              <textarea
                id="detail-brief"
                className={styles.textarea}
                value={editBrief}
                onChange={(e) => setEditBrief(e.target.value)}
              />
            </div>

            <div className={styles.field}>
              <label htmlFor="detail-caption">Draf Caption / Konten</label>
              <textarea
                id="detail-caption"
                className={styles.textarea}
                value={editCaption}
                onChange={(e) => setEditCaption(e.target.value)}
                placeholder="Isi draf caption dari marketing-manager atau tulis manual..."
              />
            </div>

            <div className={styles.formGrid}>
              <div className={styles.field}>
                <label htmlFor="detail-media">Media URLs (1 per baris, opsional)</label>
                <textarea
                  id="detail-media"
                  className={styles.textarea}
                  value={editMedia}
                  onChange={(e) => setEditMedia(e.target.value)}
                  placeholder="https://..."
                />
              </div>
              <div className={styles.field}>
                <label htmlFor="detail-note">Catatan Revisi / Review</label>
                <textarea
                  id="detail-note"
                  className={styles.textarea}
                  value={editReviewNote}
                  onChange={(e) => setEditReviewNote(e.target.value)}
                  placeholder="Catatan revisi untuk marketing-manager..."
                />
              </div>
            </div>

            <div className={styles.formGrid}>
              <div className={styles.field}>
                <label htmlFor="detail-account">Akun Repliz Tujuan</label>
                <select
                  id="detail-account"
                  className={styles.select}
                  value={selectedAccountId}
                  onChange={(e) => setSelectedAccountId(e.target.value)}
                >
                  {replizAccounts.length === 0 ? (
                    <option value="">Belum ada akun Repliz terhubung</option>
                  ) : (
                    replizAccounts.map((acc) => (
                      <option key={acc.id} value={acc.id}>
                        [{platformShort(acc.platform)}] @{acc.username}
                      </option>
                    ))
                  )}
                </select>
              </div>
              <div className={styles.field}>
                <label htmlFor="detail-schedule">Jadwal Publish</label>
                <input
                  id="detail-schedule"
                  type="datetime-local"
                  className={styles.input}
                  value={editScheduleAt}
                  onChange={(e) => setEditScheduleAt(e.target.value)}
                />
              </div>
            </div>

            <div className={styles.actionsRow}>
              <button
                type="button"
                className={styles.btnSecondary}
                disabled={busy}
                onClick={() => handleUpdateItem("save_draft")}
              >
                Simpan Draf
              </button>
              <button
                type="button"
                className={styles.btnSecondary}
                disabled={busy}
                onClick={() => handleUpdateItem("submit_review")}
              >
                Ajukan Review
              </button>
              <button
                type="button"
                className={styles.btnPrimary}
                disabled={busy}
                onClick={() => handleUpdateItem("approve")}
              >
                Approve
              </button>
              <button
                type="button"
                className={styles.btnSecondary}
                disabled={busy}
                onClick={() => handleUpdateItem("request_revision")}
              >
                Minta Revisi
              </button>
              <button
                type="button"
                className={styles.btnPrimary}
                disabled={busy || !replizConfigured || !selectedAccountId || !editScheduleAt}
                onClick={() => handleReplizDispatch("schedule")}
              >
                Jadwalkan ke Repliz
              </button>
              <button
                type="button"
                className={styles.btnPrimary}
                disabled={busy || !replizConfigured || !selectedAccountId}
                onClick={() => handleReplizDispatch("publish_now")}
              >
                Publish Sekarang
              </button>
              {openItem.status !== "published" && (
                <button
                  type="button"
                  className={styles.btnDanger}
                  disabled={busy}
                  onClick={handleDeleteItem}
                >
                  Hapus
                </button>
              )}
            </div>
          </div>
        </Panel>
      )}
    </div>
  );
}
