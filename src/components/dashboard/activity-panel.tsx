import { Activity } from "lucide-react";
import { activityEmptyState } from "@/config/overview";
import { EmptyState } from "@/components/ui/empty-state";
import { Panel } from "@/components/ui/panel";
import { SectionHeading } from "@/components/ui/section-heading";
import type { ActivityRow } from "@/lib/monitoring/view-model";
import styles from "./activity-panel.module.css";

function relativeTime(iso: string): string {
  const parsed = Date.parse(iso);
  if (!Number.isFinite(parsed)) return "Unknown time";
  const seconds = Math.max(0, Math.round((Date.now() - parsed) / 1000));
  if (seconds < 60) return `${seconds}s ago`;
  if (seconds < 3_600) return `${Math.round(seconds / 60)}m ago`;
  if (seconds < 86_400) return `${Math.round(seconds / 3_600)}h ago`;
  return `${Math.round(seconds / 86_400)}d ago`;
}

export function ActivityPanel({ activity }: { activity: ActivityRow[] }) {
  return (
    <Panel className={styles.panel} label="Recent activity">
      <SectionHeading title="Recent activity" description="Verified events and sessions" compact />
      {activity.length === 0 ? (
        <EmptyState icon={Activity} {...activityEmptyState} compact />
      ) : (
        <ul className={styles.list}>
          {activity.map((row, index) => (
            <li className={styles.row} key={`${row.agent}-${row.at}-${index}`}>
              <span className={styles.dot} aria-hidden="true" />
              <div className={styles.copy}>
                <span className={styles.agent}>{row.agent}</span>
                <span className={styles.detail}>{row.detail}</span>
              </div>
              <time className={styles.time} dateTime={row.at}>{relativeTime(row.at)}</time>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
