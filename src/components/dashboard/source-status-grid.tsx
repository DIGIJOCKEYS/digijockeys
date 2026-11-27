import { Activity, Cloud, Database, Network, Server, type LucideIcon } from "lucide-react";
import { monitoringSources } from "@/config/overview";
import type { MonitoringSourceId } from "@/types/dashboard";
import { AvailabilityBadge } from "@/components/ui/availability-badge";
import { Panel } from "@/components/ui/panel";
import { SectionHeading } from "@/components/ui/section-heading";
import styles from "./source-status-grid.module.css";

const sourceIcons: Record<MonitoringSourceId, LucideIcon> = {
  hermes: Activity,
  ninerouter: Network,
  vps: Server,
  collector: Cloud,
  supabase: Database,
};

export function SourceStatusGrid() {
  return (
    <section aria-labelledby="system-status-title">
      <SectionHeading
        title="System status"
        description="Connection state is shown separately from service health. No sources are connected yet."
        action={<span className={styles.sectionMeta}>5 sources</span>}
        titleId="system-status-title"
      />
      <div className={styles.grid}>
        {monitoringSources.map((source) => {
          const Icon = sourceIcons[source.id];
          return (
            <Panel className={styles.sourceCard} key={source.id} label={`${source.name} status`}>
              <div className={styles.sourceTopline}>
                <span className={styles.sourceIcon}><Icon aria-hidden="true" size={17} strokeWidth={1.8} /></span>
                <AvailabilityBadge state={source.state} compact />
              </div>
              <h3 className={styles.sourceName}>{source.name}</h3>
              <p className={styles.sourceDescription}>{source.description}</p>
            </Panel>
          );
        })}
      </div>
    </section>
  );
}
