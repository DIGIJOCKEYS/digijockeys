import { CalendarClock } from "lucide-react";
import { scheduleEmptyState } from "@/config/overview";
import { EmptyState } from "@/components/ui/empty-state";
import { Panel } from "@/components/ui/panel";
import { SectionHeading } from "@/components/ui/section-heading";
import type { ProviderRow } from "@/lib/monitoring/view-model";
import styles from "./schedule-panel.module.css";

export function SchedulePanel({ providers }: { providers: ProviderRow[] | null }) {
  const healthy = providers?.filter((provider) => provider.health === "healthy").length ?? null;

  return (
    <Panel className={styles.panel} label="Upcoming schedules">
      <SectionHeading
        title="Upcoming schedules"
        description="Cron jobs and scheduled tasks"
        action={<span className={styles.meta}>Not collected</span>}
        compact
      />
      <EmptyState icon={CalendarClock} {...scheduleEmptyState} compact />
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
