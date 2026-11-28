"use client";

import { useMemo, useState } from "react";

import { AvailabilityBadge, type BadgeState } from "@/components/ui/availability-badge";
import { EmptyState } from "@/components/ui/empty-state";
import { Panel, PanelHeader } from "@/components/ui/panel";
import { SectionHeading } from "@/components/ui/section-heading";
import type {
  MissionSchedules,
  MissionSessions,
  MissionUsage,
} from "@/lib/monitoring/mission-control";
import type { OfficeStation } from "@/components/virtual-office/office-types";
import { Bot, Search } from "lucide-react";
import styles from "./mission-pages.module.css";

type Gateway = {
  health: string;
  observed_at?: string | null;
  listen_address?: string | null;
  channels?: string[] | null;
} | null;

const STATE_BADGE: Record<OfficeStation["state"], BadgeState> = {
  Working: "healthy",
  Reviewing: "healthy",
  Collaborating: "healthy",
  // An idle agent is a verified state, not missing data. Rendering it as
  // "Unknown" made the only idle profile look like a collection failure.
  Idle: "idle",
  Offline: "unavailable",
  Unknown: "unknown",
};

function relative(iso: string | null | undefined): string {
  if (!iso) return "—";
  const then = Date.parse(iso);
  if (!Number.isFinite(then)) return "—";
  const seconds = Math.max(0, Math.round((Date.now() - then) / 1000));
  if (seconds < 60) return `${seconds}s ago`;
  if (seconds < 3600) return `${Math.round(seconds / 60)}m ago`;
  if (seconds < 86_400) return `${Math.round(seconds / 3600)}h ago`;
  return `${Math.round(seconds / 86_400)}d ago`;
}

function absolute(iso: string | null | undefined): string {
  if (!iso) return "—";
  const then = Date.parse(iso);
  return Number.isFinite(then) ? new Date(then).toLocaleString() : "—";
}

function compact(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return "—";
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(1)}k`;
  return String(value);
}

export function AgentsPage({
  stations,
  gateway,
  hermesStatus,
  hermesObservedAt,
  usage,
  sessions,
  schedules,
  collectedAt,
}: {
  stations: OfficeStation[];
  gateway: Gateway;
  hermesStatus: string | null;
  hermesObservedAt: string | null;
  usage: MissionUsage | null;
  sessions: MissionSessions | null;
  schedules: MissionSchedules | null;
  collectedAt: Record<string, string | null> | null;
}) {
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(
    stations[0]?.id ?? null,
  );

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return stations;
    return stations.filter(
      (station) =>
        station.name.toLowerCase().includes(needle) ||
        station.role.toLowerCase().includes(needle) ||
        station.state.toLowerCase().includes(needle),
    );
  }, [stations, query]);

  const selected = stations.find((station) => station.id === selectedId) ?? null;

  // Per-agent figures come from the session rows, grouped by the Hermes profile
  // that ran them. Grouping by `source` would bucket every Telegram session under
  // "telegram" and leave every agent looking unused.
  const perAgent = useMemo(() => {
    const rows = new Map<
      string,
      { sessions: number; input: number; output: number; lastSeen: string | null }
    >();
    for (const session of sessions?.sessions ?? []) {
      const key = session.profileName ?? "unknown";
      const entry = rows.get(key) ?? {
        sessions: 0,
        input: 0,
        output: 0,
        lastSeen: null,
      };
      entry.sessions += 1;
      entry.input += session.inputTokens ?? 0;
      entry.output += session.outputTokens ?? 0;
      if (session.startedAt && (!entry.lastSeen || session.startedAt > entry.lastSeen)) {
        entry.lastSeen = session.startedAt;
      }
      rows.set(key, entry);
    }
    return rows;
  }, [sessions]);

  const agentJobs = useMemo(() => {
    const counts = new Map<string, number>();
    for (const job of schedules?.jobs ?? []) {
      const key = job.profileId ?? "default";
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    return counts;
  }, [schedules]);

  const gatewayState: BadgeState =
    gateway?.health === "healthy"
      ? "healthy"
      : gateway?.health === "degraded"
        ? "degraded"
        : gateway
          ? "unknown"
          : "unavailable";

  return (
    <div className={styles.page}>
      <SectionHeading
        title="Agents"
        description="Every discovered Hermes profile, with its verified runtime state, gateway health and what it has actually been doing. Agents are discovered from the runtime, not configured here."
      />

      <div className={styles.summaryRow}>
        <div className={styles.summaryCard}>
          <span className={styles.summaryLabel}>Discovered</span>
          <strong className={styles.summaryValue}>{stations.length}</strong>
        </div>
        <div className={styles.summaryCard}>
          <span className={styles.summaryLabel}>Messaging gateway</span>
          <strong className={styles.summaryValue}>
            <AvailabilityBadge state={gatewayState} compact />
          </strong>
        </div>
        <div className={styles.summaryCard}>
          <span className={styles.summaryLabel}>Runtime source</span>
          <strong className={styles.summaryValue}>
            <AvailabilityBadge
              state={
                hermesStatus === "connected"
                  ? "connected"
                  : hermesStatus === "stale"
                    ? "stale"
                    : hermesStatus === "error"
                      ? "error"
                      : "unknown"
              }
              compact
            />
          </strong>
        </div>
        <div className={styles.summaryCard}>
          <span className={styles.summaryLabel}>Observed</span>
          <strong className={styles.summaryValue} title={absolute(hermesObservedAt)}>
            {relative(hermesObservedAt)}
          </strong>
        </div>
      </div>

      {gateway?.listen_address && (
        <p className={styles.note}>
          Gateway listening on <code>{gateway.listen_address}</code>
          {gateway.channels?.length
            ? ` · channels: ${gateway.channels.join(", ")}`
            : ""}
        </p>
      )}

      {stations.length === 0 ? (
        <EmptyState
          icon={Bot}
          title="No agents discovered"
          description="The Hermes collector reported no profiles. This is a source-availability problem, not an empty team — nothing is being claimed about who exists or who is working."
        />
      ) : (
        <div className={styles.split}>
          <Panel label="Agent list">
            <PanelHeader>
              <label className={styles.searchBox}>
                <Search aria-hidden="true" size={14} />
                <input
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search name, model or state"
                  aria-label="Search agents"
                />
              </label>
            </PanelHeader>
            <ul className={styles.agentList}>
              {filtered.map((station) => {
                const stats = perAgent.get(station.provenance);
                return (
                  <li key={station.id}>
                    <button
                      type="button"
                      className={
                        station.id === selectedId ? styles.agentRowActive : styles.agentRow
                      }
                      onClick={() => setSelectedId(station.id)}
                    >
                      <span className={styles.agentName}>{station.name}</span>
                      <AvailabilityBadge state={STATE_BADGE[station.state]} compact />
                      <span className={styles.agentMeta}>{station.role}</span>
                      <span className={styles.agentMeta}>
                        {stats ? `${stats.sessions} sessions` : "no sessions"}
                      </span>
                    </button>
                  </li>
                );
              })}
              {filtered.length === 0 && (
                <li className={styles.listEmpty}>No agent matches “{query}”.</li>
              )}
            </ul>
          </Panel>

          <Panel label="Agent detail">
            {!selected ? (
              <p className={styles.emptyBody}>Select an agent to inspect it.</p>
            ) : (
              <div className={styles.detailBody}>
                <div className={styles.detailHead}>
                  <h3 className={styles.detailTitle}>{selected.name}</h3>
                  <AvailabilityBadge state={STATE_BADGE[selected.state]} />
                </div>
                <dl className={styles.detailGrid}>
                  <div>
                    <dt>State</dt>
                    <dd>{selected.state}</dd>
                  </div>
                  <div>
                    <dt>Model</dt>
                    <dd>{selected.role}</dd>
                  </div>
                  <div>
                    <dt>Profile</dt>
                    <dd className={styles.mono}>{selected.provenance}</dd>
                  </div>
                  <div>
                    <dt>Desk</dt>
                    <dd className={styles.mono}>D{String(selected.seat).padStart(2, "0")}</dd>
                  </div>
                  <div>
                    <dt>Seating</dt>
                    <dd>
                      {selected.room === "Lounge" ? "Lounge (roaming)" : "Workspace desk"}
                    </dd>
                  </div>
                  <div>
                    <dt>Last activity</dt>
                    <dd title={absolute(selected.freshness)}>
                      {relative(selected.freshness)}
                    </dd>
                  </div>
                  <div>
                    <dt>Current task</dt>
                    <dd>{selected.currentTask || "None reported"}</dd>
                  </div>
                  <div>
                    <dt>Scheduled jobs</dt>
                    <dd>{agentJobs.get(selected.provenance) ?? 0}</dd>
                  </div>
                </dl>

                {(() => {
                  const stats = perAgent.get(selected.provenance);
                  if (!stats) {
                    return (
                      <p className={styles.detailNote}>
                        No session rows are attributed to this profile in the current
                        window, so no token figures are shown. That is not the same as
                        zero usage.
                      </p>
                    );
                  }
                  return (
                    <div className={styles.statStrip}>
                      <div>
                        <span>Sessions</span>
                        <strong>{stats.sessions}</strong>
                      </div>
                      <div>
                        <span>Input</span>
                        <strong>{compact(stats.input)}</strong>
                      </div>
                      <div>
                        <span>Output</span>
                        <strong>{compact(stats.output)}</strong>
                      </div>
                      <div>
                        <span>Last seen</span>
                        <strong>{relative(stats.lastSeen)}</strong>
                      </div>
                    </div>
                  );
                })()}

                <p className={styles.detailNote}>
                  State is passed through from Hermes telemetry. A stopped gateway does
                  not make an agent offline — it only means the agent is not listening on
                  a messaging platform.
                </p>
              </div>
            )}
          </Panel>
        </div>
      )}

      {usage && !usage.costPriced && (
        <p className={styles.warning}>
          The router reports no pricing for these models, so cost is shown as
          &ldquo;not priced&rdquo; rather than $0.
        </p>
      )}

      {collectedAt?.sessions && (
        <p className={styles.footNote} title={absolute(collectedAt.sessions)}>
          Session data collected {relative(collectedAt.sessions)}.
        </p>
      )}
    </div>
  );
}
