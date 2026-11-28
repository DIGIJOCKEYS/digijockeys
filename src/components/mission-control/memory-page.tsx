"use client";

import { useMemo, useState } from "react";
import { Search, Sparkles } from "lucide-react";

import { EmptyState } from "@/components/ui/empty-state";
import { SectionHeading } from "@/components/ui/section-heading";
import type { MissionMemory } from "@/lib/monitoring/mission-control";
import styles from "./mission-pages.module.css";

function bytes(value: number): string {
  if (value >= 1024) return `${(value / 1024).toFixed(1)} KB`;
  return `${value} B`;
}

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

export function MemoryPage({
  memory,
  collectedAt,
}: {
  memory: MissionMemory | null;
  collectedAt: string | null;
}) {
  const [query, setQuery] = useState("");

  const files = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const list = memory?.files ?? [];
    if (!needle) return list;
    return list.filter(
      (file) =>
        file.name.toLowerCase().includes(needle) ||
        (file.content ?? "").toLowerCase().includes(needle),
    );
  }, [memory, query]);

  return (
    <div className={styles.page}>
      <SectionHeading
        title="Memory"
        description="What each agent carries into every session: the memory and user profile files on this host. Read-only, and every file is shown whole or explicitly marked truncated."
      />

      {!memory ? (
        <EmptyState
          icon={Sparkles}
          title="Memory files are not available"
          description="The collector could not read the memory directory. Nothing is shown rather than implying the agent carries no memory."
        />
      ) : (
        <>
          <div className={styles.summaryRow}>
            <div className={styles.summaryCard}>
              <span className={styles.summaryLabel}>Files</span>
              <strong className={styles.summaryValue}>
                {memory.files.length}
                {memory.truncated ? "+" : ""}
              </strong>
            </div>
            <div className={styles.summaryCard}>
              <span className={styles.summaryLabel}>Total size</span>
              <strong className={styles.summaryValue}>
                {memory.totalBytes === null ? "unknown" : bytes(memory.totalBytes)}
              </strong>
            </div>
            <div className={styles.summaryCard}>
              <span className={styles.summaryLabel}>Collected</span>
              <strong className={styles.summaryValue} title={absolute(collectedAt)}>
                {relative(collectedAt)}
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
                placeholder="Search file name or contents"
                aria-label="Search memory files"
              />
            </label>
          </div>

          {files.length === 0 ? (
            <EmptyState
              icon={Sparkles}
              title="No memory file matches"
              description="The files are readable but nothing matches this search."
            />
          ) : (
            <div className={styles.fileGrid}>
              {files.map((file) => (
                <article className={styles.fileCard} key={file.name}>
                  <div className={styles.fileHead}>
                    <span className={styles.fileName}>{file.name}</span>
                    <span className={styles.fileMeta}>
                      {file.sizeBytes === null ? "size unknown" : bytes(file.sizeBytes)}
                      {file.truncated ? " · truncated" : ""}
                    </span>
                  </div>
                  <pre className={styles.fileBody}>
                    {file.content ??
                      (file.truncated
                        ? "(content not published — the file exceeds the collector's size cap)"
                        : "(empty file)")}
                  </pre>
                  {file.truncated && (
                    <p className={styles.fileMeta}>
                      Only the first part of this file is published; the collector caps
                      each file to keep the state row bounded.
                    </p>
                  )}
                </article>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
