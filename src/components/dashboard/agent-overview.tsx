import { Bot, CircleHelp, UsersRound } from "lucide-react";
import { Panel } from "@/components/ui/panel";
import { SectionHeading } from "@/components/ui/section-heading";
import { AvailabilityBadge } from "@/components/ui/availability-badge";
import styles from "./agent-overview.module.css";

export function AgentOverview() {
  return (
    <Panel className={styles.panel} label="Agent overview">
      <SectionHeading
        title="Agent overview"
        description="Registry membership and runtime activity are tracked separately."
        action={<AvailabilityBadge state="not-connected" compact />}
        compact
      />
      <div className={styles.summaries}>
        <div className={styles.summary}>
          <span className={styles.summaryIcon}><UsersRound aria-hidden="true" size={17} /></span>
          <div className={styles.summaryBody}>
            <span className={styles.summaryLabel}>Registered agents</span>
            <span className={styles.summaryValue}>Not available</span>
          </div>
          <span className={styles.summaryHint}>Registry not connected</span>
        </div>
        <div className={styles.summary}>
          <span className={styles.summaryIcon}><Bot aria-hidden="true" size={17} /></span>
          <div className={styles.summaryBody}>
            <span className={styles.summaryLabel}>Verified active agents</span>
            <span className={styles.summaryValue}>Unknown</span>
          </div>
          <span className={styles.summaryHint}>Runtime signal unavailable</span>
        </div>
      </div>
      <div className={styles.explainer}>
        <CircleHelp aria-hidden="true" size={15} />
        <p>An agent is shown as active only when a trusted runtime or session signal verifies its state.</p>
      </div>
    </Panel>
  );
}
