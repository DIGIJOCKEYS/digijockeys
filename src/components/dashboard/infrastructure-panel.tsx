import { Activity, Database, Server, ShieldCheck, type LucideIcon } from "lucide-react";
import { monitoringSources } from "@/config/overview";
import { AvailabilityBadge } from "@/components/ui/availability-badge";
import { Panel } from "@/components/ui/panel";
import { SectionHeading } from "@/components/ui/section-heading";
import type { MonitoringSourceId } from "@/types/dashboard";
import styles from "./infrastructure-panel.module.css";

type InfrastructureSourceId = Extract<MonitoringSourceId, "vps" | "collector" | "supabase">;
const infrastructureSources: InfrastructureSourceId[] = ["vps", "collector", "supabase"];
const infrastructureIcons: Record<(typeof infrastructureSources)[number], LucideIcon> = {
  vps: Server,
  collector: Activity,
  supabase: Database,
};

export function InfrastructurePanel() {
  const sources = monitoringSources.filter((source) => infrastructureSources.includes(source.id as InfrastructureSourceId));

  return (
    <Panel className={styles.panel} label="Infrastructure overview">
      <SectionHeading
        title="Infrastructure overview"
        description="Connection and health signals for the monitoring path."
        action={<ShieldCheck aria-label="Read-only monitoring" className={styles.shield} size={17} />}
        compact
      />
      <div className={styles.sourceList}>
        {sources.map((source) => {
          const Icon = infrastructureIcons[source.id as InfrastructureSourceId];
          return (
            <div className={styles.sourceRow} key={source.id}>
              <span className={styles.sourceIcon}><Icon aria-hidden="true" size={16} /></span>
              <div className={styles.sourceCopy}>
                <span className={styles.sourceName}>{source.name}</span>
                <span className={styles.sourceHealth}>{source.description}</span>
              </div>
              <AvailabilityBadge state={source.state} compact />
            </div>
          );
        })}
      </div>
      <p className={styles.footerNote}>No host metrics, collector responses, or snapshot timestamps are available.</p>
    </Panel>
  );
}
