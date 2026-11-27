import { CalendarClock } from "lucide-react";
import { scheduleEmptyState } from "@/config/overview";
import { EmptyState } from "@/components/ui/empty-state";
import { Panel } from "@/components/ui/panel";
import { SectionHeading } from "@/components/ui/section-heading";
import styles from "./schedule-panel.module.css";

export function SchedulePanel() {
  return (
    <Panel className={styles.panel} label="Upcoming schedules">
      <SectionHeading title="Upcoming schedules" description="Cron jobs and scheduled tasks" compact />
      <EmptyState icon={CalendarClock} {...scheduleEmptyState} compact />
    </Panel>
  );
}
