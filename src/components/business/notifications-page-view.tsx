"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Bell, CheckCheck, ChevronRight, Filter } from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";
import { Panel, PanelHeader } from "@/components/ui/panel";
import { SectionHeading } from "@/components/ui/section-heading";
import {
  getStoredNotifications,
  markAllAsRead,
  type NotificationCategory,
  type NotificationItem,
} from "@/lib/notifications";
import styles from "@/components/mission-control/mission-pages.module.css";

const CATEGORY_NAMES: Record<NotificationCategory, string> = {
  finance: "Keuangan",
  marketing: "Marketing",
  system: "Sistem",
};

export function NotificationsPageView() {
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [category, setCategory] = useState<"all" | NotificationCategory>("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "unread" | "read">("all");

  useEffect(() => {
    setItems(getStoredNotifications());
  }, []);

  function handleMarkAllRead() {
    markAllAsRead();
    setItems(getStoredNotifications());
  }

  const filtered = useMemo(() => {
    return items.filter((n) => {
      if (category !== "all" && n.category !== category) return false;
      if (statusFilter === "unread" && n.read) return false;
      if (statusFilter === "read" && !n.read) return false;
      return true;
    });
  }, [items, category, statusFilter]);

  const unreadCount = items.filter((n) => !n.read).length;

  return (
    <div className={styles.page}>
      <SectionHeading
        title="Pusat Notifikasi"
        description="Riwayat notifikasi operasional (Keuangan, Marketing, Sistem) dalam 24 jam terakhir untuk jejak audit."
      />

      <div className={styles.summaryRow}>
        <div className={styles.summaryCard}>
          <span className={styles.summaryLabel}>Total Notifikasi (24 Jam)</span>
          <span className={styles.summaryValue}>{items.length}</span>
        </div>
        <div className={styles.summaryCard}>
          <span className={styles.summaryLabel}>Belum Dibaca</span>
          <span className={styles.summaryValue}>{unreadCount}</span>
        </div>
        <div className={styles.summaryCard}>
          <span className={styles.summaryLabel}>Jejak Audit</span>
          <span className={styles.summaryValue}>Aktif</span>
        </div>
      </div>

      <div className={styles.filterRow} style={{ justifyContent: "space-between", alignItems: "center" }}>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          <button
            type="button"
            className={category === "all" ? styles.chipActive : styles.chip}
            onClick={() => setCategory("all")}
          >
            Semua Divisi
          </button>
          <button
            type="button"
            className={category === "finance" ? styles.chipActive : styles.chip}
            onClick={() => setCategory("finance")}
          >
            Keuangan
          </button>
          <button
            type="button"
            className={category === "marketing" ? styles.chipActive : styles.chip}
            onClick={() => setCategory("marketing")}
          >
            Marketing
          </button>
          <button
            type="button"
            className={category === "system" ? styles.chipActive : styles.chip}
            onClick={() => setCategory("system")}
          >
            Sistem
          </button>
        </div>

        <button
          type="button"
          className={styles.chip}
          onClick={handleMarkAllRead}
          style={{ display: "flex", alignItems: "center", gap: 6 }}
        >
          <CheckCheck size={14} /> Tandai Semua Dibaca
        </button>
      </div>

      <Panel label="Riwayat Notifikasi">
        <PanelHeader>
          <span className={styles.note}>
            Menampilkan {filtered.length} notifikasi (hanya mencakup event 24 jam terakhir)
          </span>
        </PanelHeader>

        {filtered.length === 0 ? (
          <EmptyState
            icon={Bell}
            title="Tidak ada notifikasi"
            description="Semua tenang. Belum ada aktivitas baru dalam 24 jam terakhir."
          />
        ) : (
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Waktu</th>
                <th>Kategori</th>
                <th>Pesan</th>
                <th>Status</th>
                <th>Tautan</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((n) => (
                <tr key={n.id} style={{ opacity: n.read ? 0.75 : 1 }}>
                  <td className={styles.mono}>
                    {new Date(n.timestamp).toLocaleTimeString("id-ID", {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </td>
                  <td>
                    <span className={styles.badge}>{CATEGORY_NAMES[n.category]}</span>
                  </td>
                  <td>
                    <strong>{n.title}</strong>
                    <div className={styles.fileMeta}>{n.message}</div>
                  </td>
                  <td>
                    <span className={styles.badge}>
                      {n.read ? "Dibaca" : "Baru"}
                    </span>
                  </td>
                  <td>
                    <Link
                      href={n.href}
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 4,
                        color: "var(--accent-strong)",
                        fontSize: 12,
                        textDecoration: "none",
                        fontWeight: 600,
                      }}
                    >
                      Buka <ChevronRight size={14} />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Panel>
    </div>
  );
}
