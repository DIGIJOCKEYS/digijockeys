import type { LucideIcon } from "lucide-react";
import styles from "./empty-state.module.css";

type EmptyStateProps = {
  icon: LucideIcon;
  title: string;
  description: string;
  compact?: boolean;
};

export function EmptyState({ icon: Icon, title, description, compact = false }: EmptyStateProps) {
  return (
    <div className={`${styles.emptyState} ${compact ? styles.compact : ""}`}>
      <span className={styles.iconWrap}><Icon aria-hidden="true" size={19} strokeWidth={1.75} /></span>
      <div>
        <h3>{title}</h3>
        <p>{description}</p>
      </div>
    </div>
  );
}
