import { Activity, Database, Server, ShieldCheck, type LucideIcon } from "lucide-react";
import { AvailabilityBadge, type BadgeState } from "@/components/ui/availability-badge";
import { Panel } from "@/components/ui/panel";
import { SectionHeading } from "@/components/ui/section-heading";
import type { VpsSummary } from "@/lib/monitoring/view-model";
import { formatPercent } from "@/lib/monitoring/view-model";
import styles from "./infrastructure-panel.module.css";

type Row = {
  id: "vps" | "collector" | "supabase";
  name: string;
  detail: string;
  badge: BadgeState;
  icon: LucideIcon;
};

export function InfrastructurePanel({
  vps,
  collectorEnabled,
  supabaseConfigured,
}: {
  vps: VpsSummary | null;
  collectorEnabled: boolean;
  supabaseConfigured: boolean;
}) {
  const rows: Row[] = [
    {
      id: "vps",
      name: "VPS Infrastructure",
      detail: vps
        ? [vps.os, vps.cpuCores ? `${vps.cpuCores} vCPU` : null, vps.uptime ? `up ${vps.uptime}` : null]
            .filter(Boolean)
            .join(" · ")
        : "Host metrics not collected",
      badge: vps ? (vps.health === "healthy" ? "healthy" : vps.health === "degraded" ? "degraded" : vps.health === "unhealthy" ? "unhealthy" : "unknown") : "not-configured",
      icon: Server,
    },
    {
      id: "collector",
      name: "Data Collector",
      detail: collectorEnabled ? "Read-only collectors enabled" : "No collector enabled",
      badge: collectorEnabled ? "connected" : "not-configured",
      icon: Activity,
    },
    {
      id: "supabase",
      name: "Supabase",
      detail: supabaseConfigured ? "Session verification active" : "Auth not configured",
      badge: supabaseConfigured ? "connected" : "not-configured",
      icon: Database,
    },
  ];

  const footer = vps
    ? `Memory ${vps.memoryPercent !== null ? formatPercent(vps.memoryPercent) : "unavailable"} · Disk ${vps.diskPercent !== null ? formatPercent(vps.diskPercent) : "unavailable"} · CPU ${vps.cpuPercent !== null ? formatPercent(vps.cpuPercent) : "unavailable"}`
    : "No host metrics, collector responses, or snapshot timestamps are available.";

  return (
    <Panel className={styles.panel} label="Infrastructure overview">
      <SectionHeading
        title="Infrastructure overview"
        description="Connection and health signals for the monitoring path."
        action={<ShieldCheck aria-label="Read-only monitoring" className={styles.shield} size={17} />}
        compact
      />
      <div className={styles.sourceList}>
        {rows.map((row) => {
          const Icon = row.icon;
          return (
            <div className={styles.sourceRow} key={row.id}>
              <span className={styles.sourceIcon}><Icon aria-hidden="true" size={16} /></span>
              <div className={styles.sourceCopy}>
                <span className={styles.sourceName}>{row.name}</span>
                <span className={styles.sourceHealth}>{row.detail}</span>
              </div>
              <AvailabilityBadge state={row.badge} compact />
            </div>
          );
        })}
      </div>
      <p className={styles.footerNote}>{footer}</p>
    </Panel>
  );
}
