import { Activity, Cloud, Database, Network, Server, type LucideIcon } from "lucide-react";
import type { SourceCard } from "@/lib/monitoring/view-model";
import type { MonitoringSourceState } from "@/lib/api/types";
import { AvailabilityBadge, type BadgeState } from "@/components/ui/availability-badge";
import { Panel } from "@/components/ui/panel";
import { SectionHeading } from "@/components/ui/section-heading";
import styles from "./source-status-grid.module.css";

const sourceIcons: Record<SourceCard["id"] | "collector" | "supabase", LucideIcon> = {
  hermes: Activity,
  ninerouter: Network,
  vps: Server,
  collector: Cloud,
  supabase: Database,
};

export function toBadgeState(state: MonitoringSourceState): BadgeState {
  if (state === "connected") return "connected";
  if (state === "not_configured") return "not-configured";
  if (state === "stale") return "stale";
  if (state === "error") return "error";
  if (state === "disconnected") return "unhealthy";
  return "unknown";
}

type SourceStatusGridProps = {
  sources: SourceCard[];
  extraSources?: { id: "collector" | "supabase"; name: string; badge: BadgeState; description: string }[];
};

export function SourceStatusGrid({ sources, extraSources = [] }: SourceStatusGridProps) {
  const cards = [
    ...sources.map((source) => ({
      id: source.id as SourceCard["id"] | "collector" | "supabase",
      name: source.name,
      badge: toBadgeState(source.state),
      description: source.description,
    })),
    ...extraSources,
  ];

  return (
    <section aria-labelledby="system-status-title">
      <SectionHeading
        title="System status"
        description="Connection state is reported separately from service health."
        action={<span className={styles.sectionMeta}>{cards.length} sources</span>}
        titleId="system-status-title"
      />
      <div className={styles.grid}>
        {cards.map((source) => {
          const Icon = sourceIcons[source.id];
          return (
            <Panel className={styles.sourceCard} key={source.id} label={`${source.name} status`}>
              <div className={styles.sourceTopline}>
                <span className={styles.sourceIcon}><Icon aria-hidden="true" size={17} strokeWidth={1.8} /></span>
                <AvailabilityBadge state={source.badge} compact />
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
