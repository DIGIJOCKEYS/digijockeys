import { CircleDashed, CircleHelp } from "lucide-react";
import styles from "./availability-badge.module.css";

type AvailabilityBadgeProps = {
  state: "not-connected" | "unknown" | "unavailable";
  compact?: boolean;
};

const stateLabels = {
  "not-connected": "Not connected",
  unknown: "Unknown",
  unavailable: "Unavailable",
} as const;

export function AvailabilityBadge({ state, compact = false }: AvailabilityBadgeProps) {
  const Icon = state === "not-connected" ? CircleDashed : CircleHelp;
  return (
    <span className={`${styles.badge} ${styles[state]} ${compact ? styles.compact : ""}`}>
      <Icon aria-hidden="true" size={14} strokeWidth={1.9} />
      <span>{stateLabels[state]}</span>
    </span>
  );
}
