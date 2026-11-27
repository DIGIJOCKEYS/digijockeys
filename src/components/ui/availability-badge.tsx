import { CircleAlert, CircleCheck, CircleDashed, CircleHelp, CircleSlash, TriangleAlert } from "lucide-react";
import styles from "./availability-badge.module.css";

export type BadgeState =
  | "healthy"
  | "connected"
  | "degraded"
  | "stale"
  | "unhealthy"
  | "error"
  | "not-configured"
  | "not-connected"
  | "unknown"
  | "unavailable"
  | "idle";

type AvailabilityBadgeProps = {
  state: BadgeState;
  compact?: boolean;
};

const stateLabels: Record<BadgeState, string> = {
  healthy: "Healthy",
  connected: "Connected",
  degraded: "Degraded",
  stale: "Stale",
  unhealthy: "Unhealthy",
  error: "Error",
  "not-configured": "Not configured",
  "not-connected": "Not connected",
  unknown: "Unknown",
  unavailable: "Unavailable",
  idle: "Idle",
};

const stateIcons: Record<BadgeState, typeof CircleCheck> = {
  healthy: CircleCheck,
  connected: CircleCheck,
  degraded: TriangleAlert,
  stale: TriangleAlert,
  unhealthy: CircleAlert,
  error: CircleAlert,
  "not-configured": CircleSlash,
  "not-connected": CircleDashed,
  unknown: CircleHelp,
  unavailable: CircleSlash,
  idle: CircleDashed,
};

const toneClass: Record<BadgeState, string> = {
  healthy: styles.healthy,
  connected: styles.healthy,
  degraded: styles.warning,
  stale: styles.warning,
  unhealthy: styles.danger,
  error: styles.danger,
  "not-configured": styles.unavailable,
  "not-connected": styles.warning,
  unknown: styles.unknown,
  unavailable: styles.unavailable,
  idle: styles.unknown,
};

export function AvailabilityBadge({ state, compact = false }: AvailabilityBadgeProps) {
  const Icon = stateIcons[state];
  return (
    <span className={`${styles.badge} ${toneClass[state]} ${compact ? styles.compact : ""}`}>
      <Icon aria-hidden="true" size={14} strokeWidth={1.9} />
      <span>{stateLabels[state]}</span>
    </span>
  );
}
