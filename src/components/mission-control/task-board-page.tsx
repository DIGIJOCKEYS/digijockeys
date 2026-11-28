"use client";

import { useMemo, useState } from "react";
import { ClipboardList, Search } from "lucide-react";

import { EmptyState } from "@/components/ui/empty-state";
import { Panel } from "@/components/ui/panel";
import { SectionHeading } from "@/components/ui/section-heading";
import { MarketingPipeline } from "@/components/mission-control/marketing-pipeline";
import type { ContentItem, ReplizAccount } from "@/lib/marketing/types";
import type { MissionTask, MissionTasks } from "@/lib/monitoring/mission-control";
import styles from "./mission-pages.module.css";

/**
 * Kanban order is the runtime's own workflow order. Columns are derived from the
 * data rather than hardcoded so a status the collector starts reporting shows up
 * instead of being silently dropped — but the known lanes stay first, in the
 * order operators expect.
 */
const KNOWN_LANES = [
  "triage",
  "todo",
  "scheduled",
  "ready",
  "running",
  "blocked",
  "review",
  "done",
] as const;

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

function laneLabel(status: string): string {
  return status.charAt(0).toUpperCase() + status.slice(1);
}

export type MarketingProps = {
  items: ContentItem[];
  tableReady: boolean;
  contentError: string | null;
  replizConfigured: boolean;
  replizAccounts: ReplizAccount[];
  replizError: string | null;
};

export function TaskBoardPage({
  tasks,
  collectedAt,
  error,
  marketing,
}: {
  tasks: MissionTasks | null;
  collectedAt: string | null;
  error: string | null;
  marketing?: MarketingProps;
}) {
  const [view, setView] = useState<"marketing" | "agents">(
    marketing ? "marketing" : "agents",
  );
  const [query, setQuery] = useState("");
  const [assignee, setAssignee] = useState<string>("all");
  const [openTask, setOpenTask] = useState<MissionTask | null>(null);

  const assignees = useMemo(() => {
    const set = new Set<string>();
    for (const task of tasks?.tasks ?? []) {
      if (task.assignee) set.add(task.assignee);
    }
    return [...set].sort();
  }, [tasks]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return (tasks?.tasks ?? []).filter((task) => {
      if (assignee !== "all" && task.assignee !== assignee) return false;
      if (!needle) return true;
      return (
        task.title.toLowerCase().includes(needle) ||
        (task.id ?? "").toLowerCase().includes(needle) ||
        (task.body ?? "").toLowerCase().includes(needle)
      );
    });
  }, [tasks, query, assignee]);

  const lanes = useMemo(() => {
    const seen = new Set(filtered.map((task) => task.status));
    const ordered = [
      ...KNOWN_LANES.filter((lane) => seen.has(lane)),
      ...[...seen].filter((lane) => !KNOWN_LANES.includes(lane as (typeof KNOWN_LANES)[number])).sort(),
    ];
    return ordered.map((lane) => ({
      lane,
      items: filtered.filter((task) => task.status === lane),
    }));
  }, [filtered]);

  return (
    <div className={styles.page}>
      <SectionHeading
        title="Task Board"
        description="Kelola pipeline konten marketing (brief, draf, approval, Repliz) dan pantau antrean tugas agent Hermes."
      />

      {marketing && (
        <div className={styles.filterRow}>
          <button
            type="button"
            className={view === "marketing" ? styles.chipActive : styles.chip}
            onClick={() => setView("marketing")}
          >
            Content Pipeline ({marketing.items.length})
          </button>
          <button
            type="button"
            className={view === "agents" ? styles.chipActive : styles.chip}
            onClick={() => setView("agents")}
          >
            Agent Kanban ({tasks?.total ?? 0})
          </button>
        </div>
      )}

      {view === "marketing" && marketing ? (
        <MarketingPipeline
          initialItems={marketing.items}
          tableReady={marketing.tableReady}
          contentError={marketing.contentError}
          replizConfigured={marketing.replizConfigured}
          replizAccounts={marketing.replizAccounts}
          replizError={marketing.replizError}
        />
      ) : (
        <>
          {error && (
        <p className={styles.warning}>
          Task data is unavailable: {error}. An unreadable board is not an empty
          board, so no lane counts are shown.
        </p>
      )}

      {!error && !tasks && (
        <EmptyState
          icon={ClipboardList}
          title="Task data is not available"
          description="The collector has not published a task snapshot yet. This is a source-availability state, not an empty board."
        />
      )}

      {tasks && (
        <>
          <div className={styles.summaryRow}>
            <div className={styles.summaryCard}>
              <span className={styles.summaryLabel}>Total</span>
              <strong className={styles.summaryValue}>{tasks.total}</strong>
            </div>
            {KNOWN_LANES.filter((lane) => (tasks.counts[lane] ?? 0) > 0).map((lane) => (
              <div className={styles.summaryCard} key={lane}>
                <span className={styles.summaryLabel}>{laneLabel(lane)}</span>
                <strong className={styles.summaryValue}>{tasks.counts[lane]}</strong>
              </div>
            ))}
          </div>

          {tasks.truncated && (
            <p className={styles.note}>
              The board is truncated at the collector&apos;s cap; counts above reflect the
              returned window, not necessarily every task ever created.
            </p>
          )}

          <div className={styles.filterRow}>
            <label className={styles.searchBox}>
              <Search aria-hidden="true" size={14} />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search title, id or body"
                aria-label="Search tasks"
              />
            </label>
            <button
              type="button"
              className={assignee === "all" ? styles.chipActive : styles.chip}
              onClick={() => setAssignee("all")}
            >
              All assignees
            </button>
            {assignees.map((name) => (
              <button
                key={name}
                type="button"
                className={assignee === name ? styles.chipActive : styles.chip}
                onClick={() => setAssignee(name)}
              >
                {name}
              </button>
            ))}
          </div>

          {filtered.length === 0 ? (
            // Distinguish an empty board from a filtered-out one: telling an
            // operator "nothing matches your search" when they have not typed
            // anything reads like a bug in the page.
            <EmptyState
              icon={ClipboardList}
              title={tasks.total === 0 ? "The board is empty" : "No matching tasks"}
              description={
                tasks.total === 0
                  ? "The Kanban is readable and holds no tasks. Nothing has been queued yet."
                  : "The Kanban is readable but nothing matches this search or assignee filter."
              }
            />
          ) : (
            <div className={styles.boardScroll}>
              {lanes.map(({ lane, items }) => (
                <section className={styles.column} key={lane} aria-label={`${laneLabel(lane)} lane`}>
                  <div className={styles.columnHead}>
                    <span className={styles.columnTitle}>{laneLabel(lane)}</span>
                    <span className={styles.columnCount}>{items.length}</span>
                  </div>
                  <div className={styles.columnBody}>
                    {items.length === 0 ? (
                      <span className={styles.cardEmpty}>Empty</span>
                    ) : (
                      items.map((task) => (
                        <button
                          key={task.id ?? task.title}
                          type="button"
                          className={styles.card}
                          onClick={() => setOpenTask(task)}
                          style={{ textAlign: "left", cursor: "pointer" }}
                        >
                          <h3 className={styles.cardTitle}>{task.title}</h3>
                          <span className={styles.cardMeta}>
                            {task.assignee && <span>{task.assignee}</span>}
                            {task.priority && <span>P: {task.priority}</span>}
                            <span title={absolute(task.createdAt)}>
                              {relative(task.createdAt)}
                            </span>
                          </span>
                          {task.consecutiveFailures ? (
                            <span className={styles.cardMeta}>
                              {task.consecutiveFailures} consecutive failures
                            </span>
                          ) : null}
                        </button>
                      ))
                    )}
                  </div>
                </section>
              ))}
            </div>
          )}

          {openTask && (
            <Panel label="Task detail">
              <div className={styles.detailBody}>
                <div className={styles.detailHead}>
                  <h3 className={styles.detailTitle}>{openTask.title}</h3>
                  <button
                    type="button"
                    className={styles.chip}
                    onClick={() => setOpenTask(null)}
                  >
                    Close
                  </button>
                </div>
                <dl className={styles.detailGrid}>
                  <div>
                    <dt>ID</dt>
                    <dd className={styles.mono}>{openTask.id ?? "—"}</dd>
                  </div>
                  <div>
                    <dt>Status</dt>
                    <dd>{openTask.status}</dd>
                  </div>
                  <div>
                    <dt>Assignee</dt>
                    <dd>{openTask.assignee ?? "unassigned"}</dd>
                  </div>
                  <div>
                    <dt>Priority</dt>
                    <dd>{openTask.priority ?? "—"}</dd>
                  </div>
                  <div>
                    <dt>Created</dt>
                    <dd title={absolute(openTask.createdAt)}>
                      {relative(openTask.createdAt)}
                    </dd>
                  </div>
                  <div>
                    <dt>Started</dt>
                    <dd title={absolute(openTask.startedAt)}>
                      {relative(openTask.startedAt)}
                    </dd>
                  </div>
                  <div>
                    <dt>Completed</dt>
                    <dd title={absolute(openTask.completedAt)}>
                      {relative(openTask.completedAt)}
                    </dd>
                  </div>
                  <div>
                    <dt>Runs</dt>
                    <dd>
                      {Object.entries(openTask.runs).length === 0
                        ? "—"
                        : Object.entries(openTask.runs)
                            .map(([key, value]) => `${key}: ${value}`)
                            .join(" · ")}
                    </dd>
                  </div>
                </dl>
                {openTask.body && <pre className={styles.fileBody}>{openTask.body}</pre>}
                {openTask.lastFailureError && (
                  <p className={styles.warning}>
                    Last failure: {openTask.lastFailureError}
                  </p>
                )}
                {openTask.skills.length > 0 && (
                  <p className={styles.note}>Skills: {openTask.skills.join(", ")}</p>
                )}
              </div>
            </Panel>
          )}

          <p className={styles.footNote} title={absolute(collectedAt)}>
            Board collected {relative(collectedAt)}.
          </p>
        </>
      )}
        </>
      )}
    </div>
  );
}
