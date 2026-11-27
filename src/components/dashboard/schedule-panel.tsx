import { CalendarClock } from "lucide-react";
import { scheduleEmptyState } from "@/config/overview";
import { EmptyState } from "@/components/ui/empty-state";
import { Panel } from "@/components/ui/panel";
import { SectionHeading } from "@/components/ui/section-heading";
import type { ProviderRow, ScheduleRow } from "@/lib/monitoring/view-model";
import styles from "./schedule-panel.module.css";

function formatNextRun(value: string | null): string {
  if (!value) return "Not scheduled";
  const parsed = Date.parse(value);
  if (Number.isNaN(parsed)) return "Not scheduled";
  return new Date(parsed).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function SchedulePanel({
  schedules,
  providers,
}: {
  schedules: ScheduleRow[] | null;
  providers: ProviderRow[] | null;
}) {
  const healthy = providers?.filter((provider) => provider.health === "healthy").length ?? null;
  const enabledCount = schedules?.filter((schedule) => schedule.enabled).length ?? null;

  // Three distinct states, never collapsed into one: no cron source read at all,
  // a source read that found nothing scheduled, and actual jobs.
  const meta = schedules === null ? "Not collected" : `${enabledCount} enabled`;

  return (
    <Panel className={styles.panel} label="Upcoming schedules">
      <SectionHeading
        title="Upcoming schedules"
        description="Cron jobs and scheduled tasks"
        action={<span className={styles.meta}>{meta}</span>}
        compact
      />

      {schedules === null ? (
        <EmptyState icon={CalendarClock} {...scheduleEmptyState} compact />
      ) : schedules.length === 0 ? (
        <EmptyState
          icon={CalendarClock}
          title="No jobs scheduled"
          description="The cron source was read and returned no jobs."
          compact
        />
      ) : (
        <ul className={styles.jobList}>
          {schedules.slice(0, 5).map((schedule) => (
            <li key={schedule.id} className={styles.jobRow} data-enabled={schedule.enabled}>
              <span className={styles.jobName} title={schedule.id}>
                {schedule.name}
              </span>
              <span className={styles.jobSchedule}>{schedule.schedule}</span>
              <span className={styles.jobNext}>
                {schedule.enabled ? formatNextRun(schedule.nextRunAt) : "Paused"}
              </span>
            </li>
          ))}
        </ul>
      )}

      {providers && providers.length > 0 ? (
        <div className={styles.providerStrip}>
          <span className={styles.providerLabel}>ROUTER PROVIDERS</span>
          <span className={styles.providerValue}>
            {healthy} of {providers.length} healthy
          </span>
        </div>
      ) : null}
    </Panel>
  );
}
