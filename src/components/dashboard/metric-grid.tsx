import { metricIcons } from "@/config/overview";
import type { MetricCard } from "@/lib/monitoring/view-model";
import { Panel } from "@/components/ui/panel";
import { SectionHeading } from "@/components/ui/section-heading";
import styles from "./metric-grid.module.css";

const unitLabels: Record<MetricCard["id"], string> = {
  "active-agents": "COUNT",
  "running-tasks": "COUNT",
  "scheduled-jobs": "COUNT",
  "failed-tasks": "COUNT",
  "token-usage": "TOKENS",
  "estimated-costs": "ESTIMATE",
};

export function MetricGrid({ metrics }: { metrics: MetricCard[] }) {
  const unavailable = metrics.filter((metric) => !metric.available).length;

  return (
    <section aria-labelledby="metrics-title">
      <SectionHeading
        title="Key metrics"
        description="Every value below is read from a live source; nothing is estimated on this page."
        action={<span className={styles.metricBasis}>{unavailable === 0 ? "All sources reporting" : `${unavailable} unavailable`}</span>}
        titleId="metrics-title"
      />
      <div className={styles.grid}>
        {metrics.map((metric) => {
          const Icon = metricIcons[metric.id];
          return (
            <Panel
              className={styles.card}
              key={metric.id}
              label={`${metric.id.replace(/-/g, " ")}, ${metric.available ? metric.value : "not available"}`}
            >
              <div className={styles.cardTop}>
                <span className={styles.icon}><Icon aria-hidden="true" size={17} strokeWidth={1.8} /></span>
                <span className={styles.metricUnit}>{unitLabels[metric.id]}</span>
              </div>
              <p className={styles.label}>{metric.id.replace(/-/g, " ").replace(/^\w/, (c) => c.toUpperCase())}</p>
              <p className={`${styles.value} ${metric.available ? "" : styles.valueMuted}`}>{metric.value}</p>
              <p className={styles.detail}>{metric.detail}</p>
            </Panel>
          );
        })}
      </div>
    </section>
  );
}
