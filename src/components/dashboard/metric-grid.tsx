import { metricDefinitions, metricIcons } from "@/config/overview";
import { Panel } from "@/components/ui/panel";
import { SectionHeading } from "@/components/ui/section-heading";
import styles from "./metric-grid.module.css";

export function MetricGrid() {
  return (
    <section aria-labelledby="metrics-title">
      <SectionHeading
        title="Key metrics"
        description="Metrics remain unavailable until a trusted source provides them."
        action={<span className={styles.metricBasis}>Verified data only</span>}
        titleId="metrics-title"
      />
      <div className={styles.grid}>
        {metricDefinitions.map((metric) => {
          const Icon = metricIcons[metric.id];
          return (
            <Panel className={styles.card} key={metric.id} label={`${metric.label}, not available`}>
              <div className={styles.cardTop}>
                <span className={styles.icon}><Icon aria-hidden="true" size={17} strokeWidth={1.8} /></span>
                <span className={styles.metricUnit}>{metric.format === "tokens" ? "TOKENS" : metric.format === "currency" ? "ESTIMATE" : "COUNT"}</span>
              </div>
              <p className={styles.label}>{metric.label}</p>
              <p className={styles.value}>Not available</p>
              <p className={styles.detail}>{metric.availabilityNote}</p>
            </Panel>
          );
        })}
      </div>
    </section>
  );
}
