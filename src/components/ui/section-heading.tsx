import type { ReactNode } from "react";
import styles from "./section-heading.module.css";

type SectionHeadingProps = {
  title: string;
  description?: string;
  action?: ReactNode;
  compact?: boolean;
  titleId?: string;
};

export function SectionHeading({ title, description, action, compact = false, titleId }: SectionHeadingProps) {
  return (
    <div className={`${styles.heading} ${compact ? styles.compact : ""}`}>
      <div>
        <h2 className={styles.title} id={titleId}>{title}</h2>
        {description && <p className={styles.description}>{description}</p>}
      </div>
      {action && <div className={styles.action}>{action}</div>}
    </div>
  );
}
