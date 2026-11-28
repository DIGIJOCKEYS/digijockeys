"use client";

import { useMemo, useState } from "react";
import { CalendarClock } from "lucide-react";

import { EmptyState } from "@/components/ui/empty-state";
import { Panel, PanelHeader } from "@/components/ui/panel";
import { SectionHeading } from "@/components/ui/section-heading";
import { AvailabilityBadge, type BadgeState } from "@/components/ui/availability-badge";
import {
  MARKETING_PLATFORMS,
  platformShort,
  type MarketingPlatform,
  type ReplizSchedule,
} from "@/lib/marketing/types";
import type { MissionJob, MissionSchedules } from "@/lib/monitoring/mission-control";
import { nextRuns, parseSchedule } from "@/lib/monitoring/cron";
import styles from "./mission-pages.module.css";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function relative(iso: string | null): string {
  if (!iso) return "—";
  const then = Date.parse(iso);
  if (!Number.isFinite(then)) return "—";
  const diff = Math.round((then - Date.now()) / 1000);
  const future = diff > 0;
  const seconds = Math.abs(diff);
  const text =
    seconds < 60
      ? `${seconds}s`
      : seconds < 3600
        ? `${Math.round(seconds / 60)}m`
        : seconds < 86_400
          ? `${Math.round(seconds / 3600)}h`
          : `${Math.round(seconds / 86_400)}d`;
  return future ? `in ${text}` : `${text} ago`;
}

function absolute(iso: string | null): string {
  if (!iso) return "—";
  const then = Date.parse(iso);
  return Number.isFinite(then) ? new Date(then).toLocaleString() : "—";
}

function jobBadge(job: MissionJob): BadgeState {
  if (job.enabled === false) return "unavailable";
  if (job.enabled === null) return "unknown";
  if (job.lastStatus === "ok") return "healthy";
  if (job.lastStatus === "error") return "error";
  return "unknown";
}

function dayKey(date: Date): string {
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
}

export function CalendarPage({
  schedules,
  collectedAt,
  replizConfigured = false,
  replizSchedules = [],
  replizError = null,
}: {
  schedules: MissionSchedules | null;
  collectedAt: string | null;
  replizConfigured?: boolean;
  replizSchedules?: ReplizSchedule[];
  replizError?: string | null;
}) {
  const [monthOffset, setMonthOffset] = useState(0);
  const [profile, setProfile] = useState<string>("all");
  const [sourceFilter, setSourceFilter] = useState<"all" | "cron" | "repliz">("all");
  const [platformFilter, setPlatformFilter] = useState<"all" | MarketingPlatform>("all");

  const jobs = schedules?.jobs ?? null;

  const profiles = useMemo(() => {
    const set = new Set<string>();
    for (const job of jobs ?? []) set.add(job.profileId ?? "default");
    return [...set].sort();
  }, [jobs]);

  const visibleJobs = useMemo(
    () =>
      sourceFilter === "repliz"
        ? []
        : (jobs ?? []).filter(
            (job) => profile === "all" || (job.profileId ?? "default") === profile,
          ),
    [jobs, profile, sourceFilter],
  );

  const visibleRepliz = useMemo(
    () =>
      sourceFilter === "cron"
        ? []
        : replizSchedules.filter(
            (item) => platformFilter === "all" || item.platform === platformFilter,
          ),
    [replizSchedules, sourceFilter, platformFilter],
  );

  const replizByDay = useMemo(() => {
    const map = new Map<string, { item: ReplizSchedule; at: Date }[]>();
    for (const item of visibleRepliz) {
      if (!item.scheduleAt) continue;
      const ms = Date.parse(item.scheduleAt);
      if (!Number.isFinite(ms)) continue;
      const at = new Date(ms);
      const key = dayKey(at);
      const list = map.get(key) ?? [];
      list.push({ item, at });
      map.set(key, list);
    }
    for (const list of map.values()) {
      list.sort((a, b) => a.at.getTime() - b.at.getTime());
    }
    return map;
  }, [visibleRepliz]);

  // Runs are computed for the visible month plus a week of padding so the grid's
  // leading/trailing days are populated too.
  const runsByDay = useMemo(() => {
    const base = new Date();
    const start = new Date(base.getFullYear(), base.getMonth() + monthOffset, 1);
    const end = new Date(start.getFullYear(), start.getMonth() + 1, 0, 23, 59, 59);
    const map = new Map<string, { job: MissionJob; at: Date }[]>();

    for (const job of visibleJobs) {
      // Only a job known to be enabled gets future runs drawn.
      if (job.enabled !== true) continue;
      const parsed = parseSchedule(job.schedule);
      if (parsed.kind === "unparsed") continue;
      // A `*/5` job fires ~8.9k times in a 31-day window. Capping the run list
      // truncated the month (days past the cap rendered empty) and made the
      // dense-day counter under-report. Ask for the whole window; the grid
      // collapses dense days to a count, so this stays cheap.
      for (const at of nextRuns(parsed, start, end, 20_000)) {
        const key = dayKey(at);
        const list = map.get(key) ?? [];
        list.push({ job, at });
        map.set(key, list);
      }
    }
    for (const list of map.values()) {
      list.sort((a, b) => a.at.getTime() - b.at.getTime());
    }
    return map;
  }, [visibleJobs, monthOffset]);

  const grid = useMemo(() => {
    const base = new Date();
    const first = new Date(base.getFullYear(), base.getMonth() + monthOffset, 1);
    const startWeekday = first.getDay();
    const daysInMonth = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
    const cells: { date: Date; inMonth: boolean }[] = [];

    for (let index = startWeekday - 1; index >= 0; index -= 1) {
      cells.push({
        date: new Date(first.getFullYear(), first.getMonth(), -index),
        inMonth: false,
      });
    }
    for (let day = 1; day <= daysInMonth; day += 1) {
      cells.push({
        date: new Date(first.getFullYear(), first.getMonth(), day),
        inMonth: true,
      });
    }
    while (cells.length % 7 !== 0) {
      const last = cells[cells.length - 1].date;
      cells.push({
        date: new Date(last.getFullYear(), last.getMonth(), last.getDate() + 1),
        inMonth: false,
      });
    }
    return { cells, label: first.toLocaleString(undefined, { month: "long", year: "numeric" }) };
  }, [monthOffset]);

  const today = dayKey(new Date());

  return (
    <div className={styles.page}>
      <SectionHeading
        title="Calendar"
        description="Cron runs of every agent for the visible month, expanded from each job's own schedule expression in the host's local time. Paused jobs only show their last run."
      />

      {!schedules ? (
        <EmptyState
          icon={CalendarClock}
          title="Schedule data is not available"
          description="The collector has not published a job list yet. No calendar is drawn, because an empty calendar would imply there is nothing scheduled."
        />
      ) : (
        <>
          <div className={styles.filterRow}>
            <button
              type="button"
              className={styles.chip}
              onClick={() => setMonthOffset((value) => value - 1)}
            >
              ‹ Prev
            </button>
            <strong style={{ fontSize: 13 }}>{grid.label}</strong>
            <button
              type="button"
              className={styles.chip}
              onClick={() => setMonthOffset((value) => value + 1)}
            >
              Next ›
            </button>
            <button type="button" className={styles.chip} onClick={() => setMonthOffset(0)}>
              Today
            </button>
            <span style={{ flex: 1 }} />
            <button
              type="button"
              className={profile === "all" ? styles.chipActive : styles.chip}
              onClick={() => setProfile("all")}
            >
              All agents
            </button>
            {profiles.map((name) => (
              <button
                key={name}
                type="button"
                className={profile === name ? styles.chipActive : styles.chip}
                onClick={() => setProfile(name)}
              >
                {name}
              </button>
            ))}
          </div>

          <div className={styles.filterRow}>
            {(
              [
                { id: "all", label: "Semua Sumber" },
                { id: "cron", label: "Agent Cron" },
                { id: "repliz", label: `Repliz Posts (${replizSchedules.length})` },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                className={sourceFilter === opt.id ? styles.chipActive : styles.chip}
                onClick={() => setSourceFilter(opt.id)}
              >
                {opt.label}
              </button>
            ))}
            <span style={{ flex: 1 }} />
            <button
              type="button"
              className={platformFilter === "all" ? styles.chipActive : styles.chip}
              onClick={() => setPlatformFilter("all")}
            >
              Semua Platform
            </button>
            {MARKETING_PLATFORMS.map((p) => (
              <button
                key={p.id}
                type="button"
                className={platformFilter === p.id ? styles.chipActive : styles.chip}
                onClick={() => setPlatformFilter(p.id)}
              >
                {p.short}
              </button>
            ))}
          </div>

          {replizError && <p className={styles.warning}>Repliz: {replizError}</p>}

          <Panel label="Month calendar">
            <div className={styles.calendarGrid}>
              {WEEKDAYS.map((day) => (
                <div className={styles.weekday} key={day}>
                  {day}
                </div>
              ))}
              {grid.cells.map(({ date, inMonth }) => {
                const key = dayKey(date);
                const runs = runsByDay.get(key) ?? [];
                const posts = replizByDay.get(key) ?? [];
                const className = !inMonth
                  ? styles.dayMuted
                  : key === today
                    ? styles.dayToday
                    : styles.day;
                return (
                  <div className={className} key={key}>
                    <span className={styles.dayNumber}>{date.getDate()}</span>
                    {posts.map(({ item, at }) => (
                      <span
                        className={styles.runChip}
                        key={`repliz-${item.id}`}
                        title={`[${platformShort(item.platform)}] ${item.title} · ${at.toLocaleTimeString()} · ${item.status}`}
                      >
                        {at.getHours().toString().padStart(2, "0")}:
                        {at.getMinutes().toString().padStart(2, "0")}{" "}
                        [{platformShort(item.platform)}] {item.title}
                      </span>
                    ))}
                    {/* A five-minute job produces 288 runs a day. Listing three
                        and then "+285 more" is noise, so dense days collapse to a
                        per-job count instead of a truncated sample. */}
                    {runs.length > 6
                      ? [...new Set(runs.map((run) => run.job.jobId))].map((jobId) => {
                          const job = runs.find((run) => run.job.jobId === jobId)!.job;
                          const count = runs.filter(
                            (run) => run.job.jobId === jobId,
                          ).length;
                          return (
                            <span
                              className={`${styles.runChip} ${
                                job.lastStatus === "error" ? styles.runChipFailed : ""
                              }`}
                              key={jobId}
                              title={`${job.name ?? jobId} · ${count} runs · ${
                                job.schedule ?? "no schedule"
                              }`}
                            >
                              {count}× {job.name ?? jobId}
                            </span>
                          );
                        })
                      : runs.map(({ job, at }, index) => (
                          <span
                            className={`${styles.runChip} ${
                              job.lastStatus === "error" ? styles.runChipFailed : ""
                            }`}
                            key={`${job.jobId}-${index}`}
                            title={`${job.name ?? job.jobId} · ${at.toLocaleTimeString()} · ${
                              job.schedule ?? "no schedule"
                            }`}
                          >
                            {at.getHours().toString().padStart(2, "0")}:
                            {at.getMinutes().toString().padStart(2, "0")} {job.name ?? job.jobId}
                          </span>
                        ))}
                  </div>
                );
              })}
            </div>
          </Panel>

          <Panel label="Jobs">
            <PanelHeader>
              <span className={styles.note}>
                {visibleJobs.length} job{visibleJobs.length === 1 ? "" : "s"} ·{" "}
                {visibleJobs.filter((job) => job.enabled === true).length} enabled
              </span>
            </PanelHeader>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col">Job</th>
                  <th scope="col">Agent</th>
                  <th scope="col">Schedule</th>
                  <th scope="col">State</th>
                  <th scope="col">Next run</th>
                  <th scope="col">Last run</th>
                  <th scope="col">Last status</th>
                </tr>
              </thead>
              <tbody>
                {visibleJobs.map((job) => {
                  const parsed = parseSchedule(job.schedule);
                  return (
                    <tr key={job.jobId}>
                      <td>
                        {job.name ?? job.jobId}
                        <div className={styles.mono}>{job.jobId}</div>
                      </td>
                      <td>{job.profileId ?? "default"}</td>
                      <td className={styles.mono}>
                        {job.schedule ?? "—"}
                        {parsed.kind === "unparsed" && job.schedule && (
                          <div className={styles.fileMeta}>schedule not parsed</div>
                        )}
                      </td>
                      <td>
                        <AvailabilityBadge state={jobBadge(job)} compact />
                      </td>
                      <td title={absolute(job.nextRunAt)}>
                        {job.enabled === true
                          ? relative(job.nextRunAt)
                          : job.enabled === false
                            ? "paused"
                            : "unknown"}
                      </td>
                      <td title={absolute(job.lastRunAt)}>{relative(job.lastRunAt)}</td>
                      <td>{job.lastStatus ?? "—"}</td>
                    </tr>
                  );
                })}
                {visibleJobs.length === 0 && (
                  <tr>
                    <td colSpan={7} className={styles.emptyBody}>
                      No jobs for this agent.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </Panel>

          <Panel label="Repliz Scheduled Posts">
            <PanelHeader>
              <span className={styles.note}>
                {replizConfigured
                  ? `${visibleRepliz.length} jadwal post di Repliz`
                  : "Repliz API belum dikonfigurasi di environment server"}
              </span>
            </PanelHeader>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col">Judul / Konten</th>
                  <th scope="col">Platform</th>
                  <th scope="col">Tipe</th>
                  <th scope="col">Jadwal</th>
                  <th scope="col">Status</th>
                </tr>
              </thead>
              <tbody>
                {visibleRepliz.map((post) => (
                  <tr key={post.id}>
                    <td>
                      {post.title}
                      {post.description && (
                        <div className={styles.fileMeta}>
                          {post.description.slice(0, 90)}
                          {post.description.length > 90 ? "…" : ""}
                        </div>
                      )}
                    </td>
                    <td>{platformShort(post.platform)}</td>
                    <td className={styles.mono}>{post.type}</td>
                    <td title={absolute(post.scheduleAt)}>{relative(post.scheduleAt)}</td>
                    <td>{post.status}</td>
                  </tr>
                ))}
                {visibleRepliz.length === 0 && (
                  <tr>
                    <td colSpan={5} className={styles.emptyBody}>
                      Belum ada jadwal post Repliz pada filter ini.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </Panel>

          <p className={styles.footNote} title={absolute(collectedAt)}>
            Job list collected {relative(collectedAt)}.
          </p>
        </>
      )}
    </div>
  );
}
