"use client";

import { Settings2 } from "lucide-react";

import { AvailabilityBadge, type BadgeState } from "@/components/ui/availability-badge";
import { Panel, PanelHeader } from "@/components/ui/panel";
import { SectionHeading } from "@/components/ui/section-heading";
import type { MissionSchedules } from "@/lib/monitoring/mission-control";
import styles from "./mission-pages.module.css";

type SourceRow = { id: string; status: string; at: string | null };
type MissionRow = { id: string; at: string | null };

function relative(iso: string | null): string {
  if (!iso) return "never";
  const then = Date.parse(iso);
  if (!Number.isFinite(then)) return "never";
  const seconds = Math.max(0, Math.round((Date.now() - then) / 1000));
  if (seconds < 60) return `${seconds}s ago`;
  if (seconds < 3600) return `${Math.round(seconds / 60)}m ago`;
  if (seconds < 86_400) return `${Math.round(seconds / 3600)}h ago`;
  return `${Math.round(seconds / 86_400)}d ago`;
}

function absolute(iso: string | null): string {
  if (!iso) return "—";
  const then = Date.parse(iso);
  return Number.isFinite(then) ? new Date(then).toLocaleString() : "—";
}

function sourceBadge(status: string): BadgeState {
  switch (status) {
    case "connected":
    case "healthy":
      return "healthy";
    case "degraded":
      return "degraded";
    case "stale":
      return "stale";
    case "error":
    case "unhealthy":
      return "error";
    case "not_configured":
      return "not-configured";
    default:
      return "unknown";
  }
}

export function SettingsPage({
  email,
  plane,
  sources,
  missionSources,
  missionStatus,
  schedules,
}: {
  email: string | null;
  plane: string | null;
  sources: SourceRow[];
  missionSources: MissionRow[];
  missionStatus: string;
  schedules: MissionSchedules | null;
}) {
  const jobs = schedules?.jobs ?? [];

  return (
    <div className={styles.page}>
      <SectionHeading
        title="Settings"
        description="What this deployment is actually configured to read, and how fresh each source is. This dashboard is read-only by design, so there is nothing here that changes the monitored systems."
      />

      <Panel label="Session">
        <PanelHeader>
          <span className={styles.fileName}>Signed in</span>
        </PanelHeader>
        <div className={styles.settingRow}>
          <div>
            <p className={styles.settingName}>Account</p>
            <span className={styles.settingValue}>{email ?? "unknown"}</span>
          </div>
        </div>
        <div className={styles.settingRow}>
          <div>
            <p className={styles.settingName}>Data plane</p>
            <span className={styles.settingValue}>
              {plane === "api"
                ? "Live API (self-hosted, loopback)"
                : plane === "supabase"
                  ? "Supabase (cron-published snapshots)"
                  : "not resolved"}
            </span>
          </div>
        </div>
      </Panel>

      <Panel label="Monitoring sources">
        <PanelHeader>
          <span className={styles.fileName}>Infrastructure collectors</span>
        </PanelHeader>
        <table className={styles.table}>
          <thead>
            <tr>
              <th scope="col">Source</th>
              <th scope="col">Status</th>
              <th scope="col">Last success</th>
            </tr>
          </thead>
          <tbody>
            {sources.map((source) => (
              <tr key={source.id}>
                <td className={styles.mono}>{source.id}</td>
                <td>
                  <AvailabilityBadge state={sourceBadge(source.status)} compact />
                </td>
                <td title={absolute(source.at)}>{relative(source.at)}</td>
              </tr>
            ))}
            {sources.length === 0 && (
              <tr>
                <td colSpan={3} className={styles.emptyBody}>
                  No monitoring snapshot is available.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </Panel>

      <Panel label="Mission-control state">
        <PanelHeader>
          <span className={styles.fileName}>
            Published rows{" "}
            {missionStatus !== "ok" && (
              <span className={styles.fileMeta}>· state unavailable</span>
            )}
          </span>
        </PanelHeader>
        <table className={styles.table}>
          <thead>
            <tr>
              <th scope="col">Block</th>
              <th scope="col">Collected</th>
            </tr>
          </thead>
          <tbody>
            {missionSources.map((row) => (
              <tr key={row.id}>
                <td className={styles.mono}>{row.id}</td>
                <td title={absolute(row.at)}>{relative(row.at)}</td>
              </tr>
            ))}
            {missionSources.length === 0 && (
              <tr>
                <td colSpan={2} className={styles.emptyBody}>
                  No mission-control rows are readable with this session.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </Panel>

      <Panel label="Scheduled jobs">
        <PanelHeader>
          <span className={styles.fileName}>
            {schedules === null
              ? "jobs unavailable"
              : `${jobs.length} job${jobs.length === 1 ? "" : "s"}`}
          </span>
        </PanelHeader>
        <table className={styles.table}>
          <thead>
            <tr>
              <th scope="col">Job</th>
              <th scope="col">Schedule</th>
              <th scope="col">Enabled</th>
              <th scope="col">Delivers to</th>
              <th scope="col">Last status</th>
            </tr>
          </thead>
          <tbody>
            {jobs.map((job) => (
              <tr key={job.jobId}>
                <td>
                  {job.name ?? job.jobId}
                  <div className={styles.mono}>{job.jobId}</div>
                </td>
                <td className={styles.mono}>{job.schedule ?? "—"}</td>
                <td>{job.enabled === null ? "unknown" : job.enabled ? "yes" : "no"}</td>
                <td className={styles.mono}>{job.deliver ?? "—"}</td>
                <td>{job.lastStatus ?? "—"}</td>
              </tr>
            ))}
            {jobs.length === 0 && (
              <tr>
                <td colSpan={5} className={styles.emptyBody}>
                  No scheduled job is readable.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </Panel>

      <Panel label="Access model">
        <PanelHeader>
          <span className={styles.fileName}>
            <Settings2 aria-hidden="true" size={13} /> Read-only by design
          </span>
        </PanelHeader>
        <div className={styles.settingRow}>
          <div>
            <p className={styles.settingName}>Monitored systems</p>
            <span className={styles.settingValue}>
              Nothing in this dashboard can start, stop, retry or modify an agent, a
              task, a scheduled job or a source.
            </span>
          </div>
        </div>
        <div className={styles.settingRow}>
          <div>
            <p className={styles.settingName}>Collector access</p>
            <span className={styles.settingValue}>
              SQLite is opened read-only; log and memory files are read with fixed
              paths and bounded sizes.
            </span>
          </div>
        </div>
        <div className={styles.settingRow}>
          <div>
            <p className={styles.settingName}>Browser credentials</p>
            <span className={styles.settingValue}>
              The privileged Supabase key never reaches the browser; dashboard rows are
              read with the signed-in user&apos;s own token under row-level security.
            </span>
          </div>
        </div>
      </Panel>
    </div>
  );
}
