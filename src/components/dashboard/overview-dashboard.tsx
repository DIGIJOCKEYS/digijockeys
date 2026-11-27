import { Activity, ShieldCheck, ShieldAlert } from "lucide-react";
import { AgentOverview } from "@/components/dashboard/agent-overview";
import { ActivityPanel } from "@/components/dashboard/activity-panel";
import { InfrastructurePanel } from "@/components/dashboard/infrastructure-panel";
import { MetricGrid } from "@/components/dashboard/metric-grid";
import { Reveal } from "@/components/dashboard/reveal";
import { SchedulePanel } from "@/components/dashboard/schedule-panel";
import { SourceStatusGrid } from "@/components/dashboard/source-status-grid";
import type { ApiFailureKind } from "@/lib/api/types";
import {
  buildActivity,
  buildAgents,
  buildMetrics,
  buildProviders,
  buildSchedules,
  buildSourceCards,
  buildVpsSummary,
  overallFreshness,
} from "@/lib/monitoring/view-model";
import type { MonitoringView } from "@/lib/monitoring/snapshot";
import styles from "./overview-dashboard.module.css";

function failureCopy(kind: ApiFailureKind | undefined): string {
  switch (kind) {
    case "unauthorized":
      return "Your session is no longer valid. Sign in again to load live data.";
    case "not_configured":
      return "The monitoring API is not configured on the server. No live values can be read.";
    case "timeout":
      return "The monitoring API did not respond in time. Values shown are unavailable, not zero.";
    case "invalid_response":
      return "The monitoring API returned a payload that did not match its contract. Values are withheld.";
    default:
      return "The monitoring API is unreachable. No live values can be read right now.";
  }
}

export function OverviewDashboard({
  view,
  collectorEnabled,
  supabaseConfigured,
}: {
  view: MonitoringView;
  collectorEnabled: boolean;
  supabaseConfigured: boolean;
}) {
  const bundle = view.status === "ok" && view.result?.ok ? view.result.data : null;
  const failure = view.status === "unavailable" && view.result && !view.result.ok ? view.result.error : null;
  const freshness = overallFreshness(bundle);

  const sources = buildSourceCards(bundle);
  const metrics = buildMetrics(bundle);
  const agents = buildAgents(bundle);
  const activity = buildActivity(bundle);
  const providers = buildProviders(bundle);
  const schedules = buildSchedules(bundle);
  const vps = buildVpsSummary(bundle);

  const notice =
    view.status === "signed_out"
      ? { tone: "warning" as const, title: "Sign in required.", body: "This dashboard shows private operational data. Sign in with your Supabase account to load it." }
      : failure
        ? { tone: "warning" as const, title: "Live data unavailable.", body: failureCopy(failure.kind) }
        : null;

  return (
    <div className={styles.dashboard}>
      <div className={styles.intro}>
        <div className={styles.introCopy}>
          <div className={styles.eyebrow}><span className={styles.eyebrowMark} /> OPERATIONS OVERVIEW</div>
          <h1>See the whole operation.</h1>
          <p>A clear view of agents, services, and infrastructure — built around verified signals.</p>
        </div>
        <div className={styles.freshness} aria-label={`Data freshness: ${freshness.label}`}>
          <span className={styles.freshnessIcon}><Activity aria-hidden="true" size={17} /></span>
          <div>
            <span className={styles.freshnessLabel}>DATA FRESHNESS</span>
            <span className={styles.freshnessValue}>{freshness.label}</span>
            <span className={styles.freshnessDetail}>{freshness.detail}</span>
          </div>
        </div>
      </div>

      {notice ? (
        <div className={styles.truthNotice} role="note">
          <span className={styles.noticeIcon}><ShieldAlert aria-hidden="true" size={17} /></span>
          <p><strong>{notice.title}</strong> {notice.body}</p>
        </div>
      ) : (
        <div className={styles.truthNotice} role="note">
          <span className={styles.noticeIcon}><ShieldCheck aria-hidden="true" size={17} /></span>
          <p>
            <strong>Live sources connected.</strong> Values come from read-only host, runtime, and router
            collection. Anything a source did not report is shown as unavailable, never as zero.
          </p>
        </div>
      )}

      <div className={styles.sectionStack}>
        <Reveal>
          <SourceStatusGrid
            sources={sources}
            extraSources={[
              {
                id: "collector",
                name: "Data Collector",
                badge: collectorEnabled ? "connected" : "not-configured",
                description: collectorEnabled ? "Read-only collection enabled" : "No collector enabled",
              },
              {
                id: "supabase",
                name: "Supabase",
                badge: supabaseConfigured ? "connected" : "not-configured",
                description: supabaseConfigured ? "Session verification active" : "Auth not configured",
              },
            ]}
          />
        </Reveal>
        <Reveal delay={0.035}><MetricGrid metrics={metrics} /></Reveal>

        <div className={styles.contentGrid}>
          <Reveal><AgentOverview agents={agents} /></Reveal>
          <Reveal delay={0.04}><ActivityPanel activity={activity} /></Reveal>
        </div>

        <div className={`${styles.contentGrid} ${styles.lowerGrid}`}>
          <Reveal><SchedulePanel schedules={schedules} providers={providers} /></Reveal>
          <Reveal delay={0.04}>
            <InfrastructurePanel vps={vps} collectorEnabled={collectorEnabled} supabaseConfigured={supabaseConfigured} />
          </Reveal>
        </div>
      </div>
    </div>
  );
}
