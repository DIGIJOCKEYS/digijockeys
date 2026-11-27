"use client";

import { useMemo, useState } from "react";
import { FolderTree, Search } from "lucide-react";

import { EmptyState } from "@/components/ui/empty-state";
import { SectionHeading } from "@/components/ui/section-heading";
import type { MissionFolders } from "@/lib/monitoring/mission-control";
import styles from "./mission-pages.module.css";

function bytes(value: number | null): string {
  if (value === null) return "—";
  if (value >= 1_048_576) return `${(value / 1_048_576).toFixed(1)} MB`;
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

export function FoldersPage({
  folders,
  collectedAt,
}: {
  folders: MissionFolders | null;
  collectedAt: string | null;
}) {
  const [query, setQuery] = useState("");

  const groups = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const list = folders?.groups ?? [];
    if (!needle) return list;
    return list
      .map((group) => ({
        ...group,
        entries: group.entries.filter(
          (entry) =>
            entry.name.toLowerCase().includes(needle) ||
            group.name.toLowerCase().includes(needle),
        ),
      }))
      .filter((group) => group.entries.length > 0);
  }, [folders, query]);

  const totalEntries = (folders?.groups ?? []).reduce(
    (sum, group) => sum + group.entries.length,
    0,
  );

  return (
    <div className={styles.page}>
      <SectionHeading
        title="Folders"
        description="One group per agent-visible directory on this host: skills, plugins, cron, scripts and logs. Read-only, and confined to the Hermes home — the collector never walks outside it."
      />

      {!folders ? (
        <EmptyState
          icon={FolderTree}
          title="Folders are not available"
          description="The collector could not read the Hermes home directory. Nothing is listed rather than implying the directories are empty."
        />
      ) : (
        <>
          <div className={styles.summaryRow}>
            <div className={styles.summaryCard}>
              <span className={styles.summaryLabel}>Groups</span>
              <strong className={styles.summaryValue}>{folders.groups.length}</strong>
            </div>
            <div className={styles.summaryCard}>
              <span className={styles.summaryLabel}>Entries</span>
              <strong className={styles.summaryValue}>{totalEntries}</strong>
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
                placeholder="Search folder or entry name"
                aria-label="Search folders"
              />
            </label>
          </div>

          {groups.length === 0 ? (
            <EmptyState
              icon={FolderTree}
              title="No folder entry matches"
              description="The directories are readable but nothing matches this search."
            />
          ) : (
            <div className={styles.fileGrid}>
              {groups.map((group) => (
                <section className={styles.folderGroup} key={group.path || group.name}>
                  <div className={styles.fileHead}>
                    <span className={styles.fileName}>{group.name}</span>
                    <span className={styles.fileMeta}>{group.entries.length}</span>
                  </div>
                  <span className={styles.folderPath}>{group.path}</span>
                  <ul className={styles.entryList}>
                    {group.entries.map((entry) => (
                      <li key={entry.name}>
                        <span>{entry.name}</span>
                        <span className={styles.fileMeta}>
                          <span className={styles.entryKind}>{entry.kind}</span>
                          {entry.sizeBytes !== null ? ` · ${bytes(entry.sizeBytes)}` : ""}
                          {entry.modifiedAt ? ` · ${relative(entry.modifiedAt)}` : ""}
                        </span>
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
