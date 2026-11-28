"use client";

import { useMemo, useState } from "react";
import { CalendarClock, CalendarDays } from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";
import { Panel, PanelHeader } from "@/components/ui/panel";
import { SectionHeading } from "@/components/ui/section-heading";
import styles from "@/components/mission-control/mission-pages.module.css";

export type MarketingEvent = {
  id: string;
  title: string;
  start: string;
  end?: string;
  source: "google" | "marketing";
  summary?: string;
};

export function MarketingCalendarView({ events }: { events: MarketingEvent[] }) {
  const [filter, setFilter] = useState<"all" | "google" | "marketing">("all");

  const filtered = useMemo(() => {
    return events.filter((e) => (filter === "all" ? true : e.source === filter));
  }, [events, filter]);

  return (
    <div className={styles.page}>
      <SectionHeading
        title="Marketing Calendar"
        description="Kalendar khusus agenda marketing dan Google Calendar terintegrasi. Bersih dari jadwal background agent."
      />

      <div className={styles.summaryRow}>
        <div className={styles.summaryCard}>
          <span className={styles.summaryLabel}>Total Agenda</span>
          <span className={styles.summaryValue}>{events.length}</span>
        </div>
        <div className={styles.summaryCard}>
          <span className={styles.summaryLabel}>Google Calendar</span>
          <span className={styles.summaryValue}>{events.filter((e) => e.source === "google").length}</span>
        </div>
        <div className={styles.summaryCard}>
          <span className={styles.summaryLabel}>Jadwal Marketing</span>
          <span className={styles.summaryValue}>{events.filter((e) => e.source === "marketing").length}</span>
        </div>
      </div>

      <div className={styles.filterRow}>
        <button
          type="button"
          className={filter === "all" ? styles.chipActive : styles.chip}
          onClick={() => setFilter("all")}
        >
          Semua Agenda
        </button>
        <button
          type="button"
          className={filter === "google" ? styles.chipActive : styles.chip}
          onClick={() => setFilter("google")}
        >
          Google Calendar
        </button>
        <button
          type="button"
          className={filter === "marketing" ? styles.chipActive : styles.chip}
          onClick={() => setFilter("marketing")}
        >
          Jadwal Konten
        </button>
      </div>

      <Panel label="Daftar Agenda & Acara">
        <PanelHeader>
          <span className={styles.note}>Menampilkan {filtered.length} agenda</span>
        </PanelHeader>

        {filtered.length === 0 ? (
          <EmptyState
            icon={CalendarClock}
            title="Tidak ada agenda"
            description="Tidak ada jadwal marketing atau acara Google Calendar ditemukan."
          />
        ) : (
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Waktu / Tanggal</th>
                <th>Agenda</th>
                <th>Sumber</th>
                <th>Keterangan</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((item) => (
                <tr key={item.id}>
                  <td className={styles.mono}>
                    {new Date(item.start).toLocaleDateString("id-ID", {
                      weekday: "short",
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                      hour: item.start.includes("T") ? "2-digit" : undefined,
                      minute: item.start.includes("T") ? "2-digit" : undefined,
                    })}
                  </td>
                  <td><strong>{item.title}</strong></td>
                  <td>
                    <span className={styles.badge}>
                      {item.source === "google" ? "Google Calendar" : "Marketing Post"}
                    </span>
                  </td>
                  <td>{item.summary || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Panel>
    </div>
  );
}
