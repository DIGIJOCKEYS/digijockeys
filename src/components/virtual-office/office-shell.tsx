"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useState } from "react";

import type { OfficeStation } from "./office-types";
import type { MissionControlView } from "@/lib/monitoring/mission-control-view";
import styles from "./office-shell.module.css";

/**
 * The 3D scene is client-only and heavy (three.js), so it is loaded lazily and
 * never rendered on the server. A skeleton keeps the layout from jumping while
 * the chunk arrives.
 */
const Office3D = dynamic(() => import("./office3d"), {
  ssr: false,
  loading: () => (
    <div className={styles.sceneSkeleton}>
      <span>Loading office…</span>
    </div>
  ),
});

type Tab = "crew" | "stats" | "activity";

const STATE_TONE: Record<OfficeStation["state"], string> = {
  Working: styles.toneActive,
  Reviewing: styles.toneActive,
  Collaborating: styles.toneActive,
  Idle: styles.toneIdle,
  Offline: styles.toneMuted,
  Unknown: styles.toneUnknown,
};

function relative(iso: string | null): string {
  if (!iso) return "—";
  const then = Date.parse(iso);
  if (!Number.isFinite(then)) return "—";
  const seconds = Math.max(0, Math.round((Date.now() - then) / 1000));
  if (seconds < 60) return `${seconds}s ago`;
  if (seconds < 3600) return `${Math.round(seconds / 60)}m ago`;
  if (seconds < 86_400) return `${Math.round(seconds / 3600)}h ago`;
  return `${Math.round(seconds / 86_400)}d ago`;
}

function absolute(iso: string | null): string {
  if (!iso) return "—";
  const then = Date.parse(iso);
  if (!Number.isFinite(then)) return "—";
  return new Date(then).toLocaleString();
}

function formatNumber(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return "—";
  return value.toLocaleString();
}

function formatTokens(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return "—";
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(1)}k`;
  return String(value);
}

export function OfficeShell({
  stations,
  freshness,
  missionControl,
}: {
  stations: OfficeStation[];
  freshness: { plane: string; collectedAt: string | null } | null;
  missionControl: MissionControlView | null;
}) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  // Live scene location per agent. The station's own `room` field is only the
  // placement hint the layout used, so it says "Lounge" even while the agent is
  // asleep upstairs; the scene reports where they actually are.
  const [locations, setLocations] = useState<Record<string, string>>({});
  const [tab, setTab] = useState<Tab>("crew");

  const selected = useMemo(
    () => stations.find((station) => station.id === selectedId) ?? null,
    [stations, selectedId],
  );

  // Re-render the relative timestamps every 30s so "12m ago" does not freeze at
  // whatever it said when the page was server-rendered.
  const [, setTick] = useState(0);
  useEffect(() => {
    const timer = window.setInterval(() => setTick((value) => value + 1), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  const activeCount = stations.filter((station) =>
    ["Working", "Reviewing", "Collaborating"].includes(station.state),
  ).length;
  const idleCount = stations.filter((station) => station.state === "Idle").length;
  const unknownCount = stations.filter(
    (station) => station.state === "Unknown" || station.state === "Offline",
  ).length;

  const jobs = missionControl?.schedules?.jobs ?? null;
  const nextJob = jobs
    ?.filter((job) => job.enabled && job.nextRunAt)
    .sort((a, b) => Date.parse(a.nextRunAt ?? "") - Date.parse(b.nextRunAt ?? ""))[0];
  const usage = missionControl?.usage ?? null;
  const sessions = missionControl?.sessions ?? null;

  return (
    <div className={styles.shell}>
      <header className={styles.header}>
        <div>
          <p className={styles.eyebrow}>Hermes runtime</p>
          <h1 className={styles.title}>Virtual Office</h1>
          <p className={styles.subtitle}>
            Every seated agent is one discovered Hermes profile. State comes from
            verified telemetry — an agent with no recent session is Idle, not
            &ldquo;working&rdquo;.
          </p>
        </div>
        <div className={styles.hud}>
          <div className={styles.hudChip}>
            <span className={styles.hudLabel}>Crew</span>
            <strong className={styles.hudValue}>{stations.length}</strong>
          </div>
          <div className={styles.hudChip}>
            <span className={styles.hudLabel}>Active</span>
            <strong className={styles.hudValue}>{activeCount}</strong>
          </div>
          <div className={styles.hudChip}>
            <span className={styles.hudLabel}>Idle</span>
            <strong className={styles.hudValue}>{idleCount}</strong>
          </div>
          <div className={styles.hudChip}>
            <span className={styles.hudLabel}>Unverified</span>
            <strong className={styles.hudValue}>{unknownCount}</strong>
          </div>
          <div className={styles.hudChip}>
            <span className={styles.hudLabel}>Snapshot</span>
            <strong className={styles.hudValue}>
              {freshness ? relative(freshness.collectedAt) : "unavailable"}
            </strong>
          </div>
        </div>
      </header>

      {stations.length === 0 ? (
        <div className={styles.notice}>
          <strong>No agents discovered.</strong>
          <span>
            The Hermes collector reported no profiles. This is not an empty office
            — it means the runtime could not be read, so nothing is being claimed
            about who is working.
          </span>
        </div>
      ) : (
        <div className={styles.stage}>
          <Office3D
            stations={stations}
            selectedId={selectedId}
            onSelect={(station) => setSelectedId(station.id)}
            onLocations={setLocations}
          />
          {selected && (
            <aside className={styles.detail} aria-live="polite">
              <button
                type="button"
                className={styles.detailClose}
                onClick={() => setSelectedId(null)}
                aria-label="Close station details"
              >
                ×
              </button>
              <p className={styles.detailEyebrow}>Station D{String(selected.seat).padStart(2, "0")}</p>
              <h2 className={styles.detailName}>{selected.name}</h2>
              <span className={`${styles.statePill} ${STATE_TONE[selected.state]}`}>
                {selected.state}
              </span>
              <dl className={styles.detailList}>
                <div>
                  <dt>Model</dt>
                  <dd>{selected.role}</dd>
                </div>
                <div>
                  <dt>Profile</dt>
                  <dd>{selected.provenance}</dd>
                </div>
                <div>
                  <dt>Current task</dt>
                  <dd>{selected.currentTask || "None reported"}</dd>
                </div>
                <div>
                  <dt>Last activity</dt>
                  <dd title={absolute(selected.freshness)}>
                    {relative(selected.freshness)}
                  </dd>
                </div>
                <div>
                  <dt>Location</dt>
                  <dd>{locations[selected.id] ?? selected.room}</dd>
                </div>
              </dl>
              <p className={styles.detailSource}>
                Source: Hermes session telemetry. State is passed through from the
                collector, never inferred from the desk being occupied.
              </p>
            </aside>
          )}
        </div>
      )}

      <div className={styles.tabs} role="tablist" aria-label="Office detail views">
        {(
          [
            ["crew", `Crew (${stations.length})`],
            ["stats", "Stats"],
            ["activity", "Activity"],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={tab === key}
            className={tab === key ? styles.tabActive : styles.tab}
            onClick={() => setTab(key)}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "crew" && (
        <section className={styles.panel}>
          {stations.length === 0 ? (
            <p className={styles.empty}>No stations to list.</p>
          ) : (
            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col">Desk</th>
                  <th scope="col">Agent</th>
                  <th scope="col">State</th>
                  <th scope="col">Model</th>
                  <th scope="col">Last activity</th>
                </tr>
              </thead>
              <tbody>
                {stations.map((station) => (
                  <tr
                    key={station.id}
                    className={station.id === selectedId ? styles.rowActive : undefined}
                    onClick={() => setSelectedId(station.id)}
                  >
                    <td className={styles.mono}>D{String(station.seat).padStart(2, "0")}</td>
                    <td>{station.name}</td>
                    <td>
                      <span className={`${styles.statePill} ${STATE_TONE[station.state]}`}>
                        {station.state}
                      </span>
                    </td>
                    <td className={styles.mono}>{station.role}</td>
                    <td title={absolute(station.freshness)}>
                      {relative(station.freshness)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      )}

      {tab === "stats" && (
        <section className={styles.panel}>
          <div className={styles.statGrid}>
            <div className={styles.statCard}>
              <span className={styles.statLabel}>Sessions (recent)</span>
              <strong className={styles.statValue}>
                {formatNumber(sessions?.sessions.length ?? null)}
              </strong>
              <span className={styles.statHint}>
                {formatNumber(sessions?.openSessions ?? null)} still open
              </span>
            </div>
            <div className={styles.statCard}>
              <span className={styles.statLabel}>Input tokens</span>
              <strong className={styles.statValue}>
                {formatTokens(usage?.totals.inputTokens)}
              </strong>
              <span className={styles.statHint}>across all sessions</span>
            </div>
            <div className={styles.statCard}>
              <span className={styles.statLabel}>Output tokens</span>
              <strong className={styles.statValue}>
                {formatTokens(usage?.totals.outputTokens)}
              </strong>
              <span className={styles.statHint}>across all sessions</span>
            </div>
            <div className={styles.statCard}>
              <span className={styles.statLabel}>API calls</span>
              <strong className={styles.statValue}>
                {formatNumber(usage?.totals.apiCalls)}
              </strong>
              <span className={styles.statHint}>recorded by the runtime</span>
            </div>
            <div className={styles.statCard}>
              <span className={styles.statLabel}>Cost</span>
              <strong className={styles.statValue}>
                {usage?.costPriced
                  ? `$${((usage.totals.actualCostUsd ?? usage.totals.estimatedCostUsd) ?? 0).toFixed(4)}`
                  : "not priced"}
              </strong>
              <span className={styles.statHint}>
                {usage?.costPriced
                  ? "reported by the router"
                  : "router reports no pricing — this is not $0 spend"}
              </span>
            </div>
            <div className={styles.statCard}>
              <span className={styles.statLabel}>Scheduled jobs</span>
              <strong className={styles.statValue}>
                {jobs ? formatNumber(jobs.length) : "unavailable"}
              </strong>
              <span className={styles.statHint}>
                {nextJob
                  ? `next: ${nextJob.name ?? nextJob.jobId} ${relative(nextJob.nextRunAt)}`
                  : "no upcoming run reported"}
              </span>
            </div>
          </div>
        </section>
      )}

      {tab === "activity" && (
        <section className={styles.panel}>
          {!sessions || sessions.recentMessages.length === 0 ? (
            <p className={styles.empty}>
              {sessions
                ? "No recent messages recorded."
                : "Session data is unavailable — the collector could not read the runtime database."}
            </p>
          ) : (
            <ul className={styles.feed}>
              {sessions.recentMessages.slice(0, 25).map((message, index) => (
                <li key={`${message.sessionId}-${message.at}-${index}`}>
                  <span className={styles.feedRole}>{message.role}</span>
                  <span className={styles.feedBody}>
                    {message.toolName ? `tool: ${message.toolName}` : "message"}
                    {message.size ? ` · ${formatNumber(message.size)} chars` : ""}
                  </span>
                  <time className={styles.feedTime} title={absolute(message.at)}>
                    {relative(message.at)}
                  </time>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      <footer className={styles.footer}>
        <span>
          Snapshot from{" "}
          {freshness?.plane === "api" ? "the live API" : "Supabase (cron, 5 min)"}
          {freshness?.collectedAt ? ` · ${absolute(freshness.collectedAt)}` : ""}
        </span>
        <span>
          Mission-control data:{" "}
          {missionControl
            ? `collected ${relative(missionControl.collectedAt?.tasks ?? null)}`
            : "unavailable"}
        </span>
      </footer>
    </div>
  );
}
