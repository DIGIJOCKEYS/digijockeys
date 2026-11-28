"use client";

import { useMemo, useState } from "react";
import { Activity, Search } from "lucide-react";

import { EmptyState } from "@/components/ui/empty-state";
import { Panel } from "@/components/ui/panel";
import { SectionHeading } from "@/components/ui/section-heading";
import type { MissionSessions } from "@/lib/monitoring/mission-control";
import styles from "./mission-pages.module.css";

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
  return Number.isFinite(then) ? new Date(then).toLocaleString() : "—";
}

function compact(value: number | null): string {
  if (value === null || !Number.isFinite(value)) return "—";
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(1)}k`;
  return String(value);
}

export function ActivityPage({
  sessions,
  collectedAt,
}: {
  sessions: MissionSessions | null;
  collectedAt: string | null;
}) {
  const [query, setQuery] = useState("");

  const rows = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const list = sessions?.sessions ?? [];
    if (!needle) return list;
    return list.filter(
      (session) =>
        (session.title ?? "").toLowerCase().includes(needle) ||
        (session.model ?? "").toLowerCase().includes(needle) ||
        (session.source ?? "").toLowerCase().includes(needle) ||
        (session.profileName ?? "").toLowerCase().includes(needle) ||
        (session.id ?? "").toLowerCase().includes(needle),
    );
  }, [sessions, query]);

  return (
    <div className={styles.page}>
      <SectionHeading
        title="Activity"
        description="Recent sessions from the Hermes runtime, across every profile. Each row is attributed to the profile whose database recorded it."
      />

      {!sessions ? (
        <EmptyState
          icon={Activity}
          title="Session data is not available"
          description="The collector could not read the runtime database. No activity is claimed rather than showing an empty history."
        />
      ) : (
        <>
          <div className={styles.summaryRow}>
            <div className={styles.summaryCard}>
              <span className={styles.summaryLabel}>Sessions</span>
              <strong className={styles.summaryValue}>
                {sessions.sessions.length}
                {sessions.truncated ? "+" : ""}
              </strong>
            </div>
            <div className={styles.summaryCard}>
              <span className={styles.summaryLabel}>Still open</span>
              <strong className={styles.summaryValue}>{sessions.openSessions}</strong>
            </div>
            <div className={styles.summaryCard}>
              <span className={styles.summaryLabel}>Recent messages</span>
              <strong className={styles.summaryValue}>
                {sessions.recentMessages.length}
              </strong>
            </div>
          </div>

          <div className={styles.filterRow}>
            <label className={styles.searchBox}>
              <Search aria-hidden="true" size={14} />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search title, model, source or id"
                aria-label="Search sessions"
              />
            </label>
          </div>

          <Panel label="Sessions">
            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col">Started</th>
                  <th scope="col">Title</th>
                  <th scope="col">Agent</th>
                  <th scope="col">Source</th>
                  <th scope="col">Model</th>
                  <th scope="col">State</th>
                  <th scope="col" className={styles.numeric}>Msgs</th>
                  <th scope="col" className={styles.numeric}>Tools</th>
                  <th scope="col" className={styles.numeric}>In</th>
                  <th scope="col" className={styles.numeric}>Out</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((session) => (
                  <tr key={session.id ?? `${session.startedAt}-${session.title}`}>
                    <td title={absolute(session.startedAt)}>
                      {relative(session.startedAt)}
                    </td>
                    <td>
                      {session.title ?? "(untitled)"}
                      <div className={styles.mono}>{session.id ?? "—"}</div>
                    </td>
                    <td className={styles.mono}>{session.profileName ?? "—"}</td>
                    <td>{session.source ?? "—"}</td>
                    <td className={styles.mono}>{session.model ?? "—"}</td>
                    <td>
                      {session.open === null ? "unknown" : session.open ? "open" : "closed"}
                    </td>
                    <td className={styles.numeric}>{session.messageCount ?? "—"}</td>
                    <td className={styles.numeric}>{session.toolCallCount ?? "—"}</td>
                    <td className={styles.numeric}>{compact(session.inputTokens)}</td>
                    <td className={styles.numeric}>{compact(session.outputTokens)}</td>
                  </tr>
                ))}
                {rows.length === 0 && (
                  <tr>
                    <td colSpan={10} className={styles.emptyBody}>
                      No session matches “{query}”.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </Panel>

          {sessions.recentMessages.length > 0 && (
            <Panel label="Recent messages">
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th scope="col">When</th>
                    <th scope="col">Role</th>
                    <th scope="col">Tool</th>
                    <th scope="col">Session</th>
                    <th scope="col" className={styles.numeric}>Size</th>
                  </tr>
                </thead>
                <tbody>
                  {/* Empty-content messages (size 0) are tool-call scaffolding, not
                      activity. Showing thirty of them buries the rows that carry
                      text, so they are filtered out here rather than capped away. */}
                  {sessions.recentMessages
                    .filter((message) => (message.size ?? 0) > 0)
                    .slice(0, 30)
                    .map((message, index) => (
                    <tr key={`${message.sessionId}-${message.at}-${index}`}>
                      <td title={absolute(message.at)}>{relative(message.at)}</td>
                      <td className={styles.mono}>{message.role ?? "—"}</td>
                      <td>{message.toolName ?? "—"}</td>
                      <td className={styles.mono}>{message.sessionId ?? "—"}</td>
                      <td className={styles.numeric}>{message.size ?? "—"}</td>
                    </tr>
                    ))}
                </tbody>
              </table>
            </Panel>
          )}

          <p className={styles.footNote} title={absolute(collectedAt)}>
            Session list collected {relative(collectedAt)}.
          </p>
        </>
      )}
    </div>
  );
}
