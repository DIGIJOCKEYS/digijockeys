import { Activity, ShieldCheck } from "lucide-react";
import { AgentOverview } from "@/components/dashboard/agent-overview";
import { ActivityPanel } from "@/components/dashboard/activity-panel";
import { InfrastructurePanel } from "@/components/dashboard/infrastructure-panel";
import { MetricGrid } from "@/components/dashboard/metric-grid";
import { Reveal } from "@/components/dashboard/reveal";
import { SchedulePanel } from "@/components/dashboard/schedule-panel";
import { SourceStatusGrid } from "@/components/dashboard/source-status-grid";
import styles from "./overview-dashboard.module.css";

export function OverviewDashboard() {
  return (
    <div className={styles.dashboard}>
      <div className={styles.intro}>
        <div className={styles.introCopy}>
          <div className={styles.eyebrow}><span className={styles.eyebrowMark} /> OPERATIONS OVERVIEW</div>
          <h1>See the whole operation.</h1>
          <p>A clear view of agents, services, and infrastructure — built around verified signals.</p>
        </div>
        <div className={styles.freshness} aria-label="Data freshness: not available">
          <span className={styles.freshnessIcon}><Activity aria-hidden="true" size={17} /></span>
          <div>
            <span className={styles.freshnessLabel}>DATA FRESHNESS</span>
            <span className={styles.freshnessValue}>Not available</span>
            <span className={styles.freshnessDetail}>Sources are not connected</span>
          </div>
        </div>
      </div>

      <div className={styles.truthNotice} role="note">
        <span className={styles.noticeIcon}><ShieldCheck aria-hidden="true" size={17} /></span>
        <p><strong>Monitoring is not connected.</strong> Operational values remain unavailable until verified data is provided by an authorized source.</p>
      </div>

      <div className={styles.sectionStack}>
        <Reveal><SourceStatusGrid /></Reveal>
        <Reveal delay={0.035}><MetricGrid /></Reveal>

        <div className={styles.contentGrid}>
          <Reveal><AgentOverview /></Reveal>
          <Reveal delay={0.04}><ActivityPanel /></Reveal>
        </div>

        <div className={`${styles.contentGrid} ${styles.lowerGrid}`}>
          <Reveal><SchedulePanel /></Reveal>
          <Reveal delay={0.04}><InfrastructurePanel /></Reveal>
        </div>
      </div>
    </div>
  );
}
