"use client";

import { useMemo, useState } from "react";
import { ClipboardList, Search } from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";
import { Panel, PanelHeader } from "@/components/ui/panel";
import { SectionHeading } from "@/components/ui/section-heading";
import type { ContentItem } from "@/lib/marketing/types";
import styles from "@/components/mission-control/mission-pages.module.css";

const STATUS_LABELS: Record<string, string> = {
  brief: "Brief",
  draft: "Draft",
  in_review: "In Review",
  revision: "Revisi",
  approved: "Approved",
  scheduled: "Scheduled",
  published: "Published",
};

export function MarketingTaskBoard({ items }: { items: ContentItem[] }) {
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((it) => {
      if (statusFilter !== "all" && it.status !== statusFilter) return false;
      if (q && !it.title.toLowerCase().includes(q) && !it.brief.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [items, query, statusFilter]);

  return (
    <div className={styles.page}>
      <SectionHeading
        title="Marketing Task Board"
        description="Daftar laporan seluruh tugas dan pipeline konten marketing DigiJockeys. Tampilan baca saja — tanpa tombol aksi."
      />

      <div className={styles.summaryRow}>
        <div className={styles.summaryCard}>
          <span className={styles.summaryLabel}>Total Tugas Konten</span>
          <span className={styles.summaryValue}>{items.length}</span>
        </div>
        <div className={styles.summaryCard}>
          <span className={styles.summaryLabel}>Draft & Review</span>
          <span className={styles.summaryValue}>{items.filter(i => ["brief", "draft", "in_review", "revision"].includes(i.status)).length}</span>
        </div>
        <div className={styles.summaryCard}>
          <span className={styles.summaryLabel}>Terjadwal</span>
          <span className={styles.summaryValue}>{items.filter(i => i.status === "scheduled").length}</span>
        </div>
        <div className={styles.summaryCard}>
          <span className={styles.summaryLabel}>Selesai / Terbit</span>
          <span className={styles.summaryValue}>{items.filter(i => i.status === "published").length}</span>
        </div>
      </div>

      <div className={styles.filterRow}>
        <div className={styles.searchBox} style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <Search size={14} />
          <input
            className={styles.input}
            placeholder="Cari judul konten / brief…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          <button
            type="button"
            className={statusFilter === "all" ? styles.chipActive : styles.chip}
            onClick={() => setStatusFilter("all")}
          >
            Semua
          </button>
          {Object.entries(STATUS_LABELS).map(([k, v]) => (
            <button
              key={k}
              type="button"
              className={statusFilter === k ? styles.chipActive : styles.chip}
              onClick={() => setStatusFilter(k)}
            >
              {v}
            </button>
          ))}
        </div>
      </div>

      <Panel label="Daftar Konten & Tugas Marketing">
        <PanelHeader>
          <span className={styles.note}>Menampilkan {filtered.length} dari {items.length} item</span>
        </PanelHeader>

        {filtered.length === 0 ? (
          <EmptyState
            icon={ClipboardList}
            title="Tidak ada tugas marketing"
            description="Belum ada item tugas atau filter tidak cocok."
          />
        ) : (
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Judul Konten</th>
                <th>Platform</th>
                <th>Pilar</th>
                <th>Tipe</th>
                <th>Status</th>
                <th>Jadwal</th>
                <th>PIC</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((it) => (
                <tr key={it.id}>
                  <td>
                    <strong>{it.title}</strong>
                    {it.brief && <div className={styles.fileMeta}>{it.brief}</div>}
                  </td>
                  <td><span className={styles.badge}>{it.platform}</span></td>
                  <td>{it.pillar}</td>
                  <td>{it.postType}</td>
                  <td><span className={styles.badge}>{STATUS_LABELS[it.status] ?? it.status}</span></td>
                  <td className={styles.mono}>{it.scheduledAt ? new Date(it.scheduledAt).toLocaleDateString() : "—"}</td>
                  <td>{it.assignedTo}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Panel>
    </div>
  );
}
