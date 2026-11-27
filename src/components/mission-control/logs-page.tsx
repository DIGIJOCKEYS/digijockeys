"use client";

import { useMemo, useState } from "react";
import { FileClock, Search } from "lucide-react";

import { EmptyState } from "@/components/ui/empty-state";
import { Panel } from "@/components/ui/panel";
import { SectionHeading } from "@/components/ui/section-heading";
import type { MissionLogs } from "@/lib/monitoring/mission-control";
import styles from "./mission-pages.module.css";

const LEVELS = ["all", "error", "warning", "info", "debug"] as const;
type Level = (typeof LEVELS)[number];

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

function bytes(value: number): string {
  if (value >= 1_048_576) return `${(value / 1_048_576).toFixed(1)} MB`;
  if (value >= 1024) return `${(value / 1024).toFixed(1)} KB`;
  return `${value} B`;
}

function lineLevel(line: string): Level {
  const lower = line.toLowerCase();
  if (lower.includes(" error") || lower.includes("error:") || lower.includes("traceback")) {
    return "error";
  }
  if (lower.includes("warn")) return "warning";
  if (lower.includes("debug")) return "debug";
  return "info";
}

export function LogsPage({
  logs,
  collectedAt,
}: {
  logs: MissionLogs | null;
  collectedAt: string | null;
}) {
  const files = logs?.files ?? null;
  const [activeName, setActiveName] = useState<string | null>(files?.[0]?.name ?? null);
  const [level, setLevel] = useState<Level>("all");
  const [query, setQuery] = useState("");

  const active = useMemo(
    () => files?.find((file) => file.name === activeName) ?? files?.[0] ?? null,
    [files, activeName],
  );

  const lines = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return (active?.lines ?? []).filter((line) => {
      if (level !== "all" && lineLevel(line) !== level) return false;
      if (!needle) return true;
      return line.toLowerCase().includes(needle);
    });
  }, [active, level, query]);

  return (
    <div className={styles.page}>
      <SectionHeading
        title="Logs"
        description="Tails of the Hermes log files on this host. The collector reads the last bounded chunk of each file, so these are recent lines — not a complete archive."
      />

      {!files || files.length === 0 ? (
        <EmptyState
          icon={FileClock}
          title="Log files are not available"
          description="The collector could not read the log directory. Nothing is shown rather than implying there is nothing to report."
        />
      ) : (
        <>
          <div className={styles.logTabs}>
            {files.map((file) => (
              <button
                key={file.name}
                type="button"
                className={file.name === active?.name ? styles.chipActive : styles.chip}
                onClick={() => setActiveName(file.name)}
              >
                {file.name}
                <span className={styles.fileMeta}> · {file.lines.length} lines</span>
              </button>
            ))}
          </div>

          <div className={styles.filterRow}>
            {LEVELS.map((option) => (
              <button
                key={option}
                type="button"
                className={level === option ? styles.chipActive : styles.chip}
                onClick={() => setLevel(option)}
              >
                {option}
              </button>
            ))}
            <label className={styles.searchBox} style={{ maxWidth: 320 }}>
              <Search aria-hidden="true" size={14} />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Filter lines"
                aria-label="Filter log lines"
              />
            </label>
          </div>

          <Panel label={`${active?.name ?? "log"} contents`}>
            <div className={styles.fileHead}>
              <span className={styles.fileName}>{active?.name}</span>
              <span className={styles.fileMeta}>
                {bytes(active?.sizeBytes ?? 0)} · modified{" "}
                <span title={absolute(active?.modifiedAt ?? null)}>
                  {relative(active?.modifiedAt ?? null)}
                </span>{" "}
                · showing {lines.length} of {active?.lines.length ?? 0} lines
              </span>
            </div>
            {lines.length === 0 ? (
              <p className={styles.emptyBody}>No line matches this filter.</p>
            ) : (
              <pre className={styles.logBlock}>{lines.join("\n")}</pre>
            )}
          </Panel>

          <p className={styles.footNote} title={absolute(collectedAt)}>
            Log tails collected {relative(collectedAt)}.
          </p>
        </>
      )}
    </div>
  );
}
