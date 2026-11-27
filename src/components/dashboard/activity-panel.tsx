import { Activity } from "lucide-react";
import { activityEmptyState } from "@/config/overview";
import { EmptyState } from "@/components/ui/empty-state";
import { Panel } from "@/components/ui/panel";
import { SectionHeading } from "@/components/ui/section-heading";
import styles from "./activity-panel.module.css";

export function ActivityPanel() {
  return (
    <Panel className={styles.panel} label="Recent activity">
      <SectionHeading title="Recent activity" description="Verified events and sessions" compact />
      <EmptyState icon={Activity} {...activityEmptyState} compact />
    </Panel>
  );
}
