import { Bot, CircleHelp, UsersRound } from "lucide-react";
import { Panel } from "@/components/ui/panel";
import { SectionHeading } from "@/components/ui/section-heading";
import { AvailabilityBadge, type BadgeState } from "@/components/ui/availability-badge";
import type { AgentRow } from "@/lib/monitoring/view-model";
import styles from "./agent-overview.module.css";

const statusBadge: Record<AgentRow["status"], BadgeState> = {
  working: "healthy",
  reviewing: "healthy",
  collaborating: "healthy",
  idle: "unknown",
  offline: "unavailable",
  unknown: "unknown",
};

const statusLabel: Record<AgentRow["status"], string> = {
  working: "Working",
  reviewing: "Reviewing",
  collaborating: "Collaborating",
  idle: "Idle",
  offline: "Offline",
  unknown: "Unknown",
};

export function AgentOverview({ agents }: { agents: AgentRow[] | null }) {
  const active = agents?.filter((agent) => agent.status === "working" || agent.status === "reviewing" || agent.status === "collaborating") ?? null;

  return (
    <Panel className={styles.panel} label="Agent overview">
      <SectionHeading
        title="Agent overview"
        description="Registry membership and runtime activity are tracked separately."
        action={<AvailabilityBadge state={agents ? "connected" : "not-configured"} compact />}
        compact
      />
      <div className={styles.summaries}>
        <div className={styles.summary}>
          <span className={styles.summaryIcon}><UsersRound aria-hidden="true" size={17} /></span>
          <div className={styles.summaryBody}>
            <span className={styles.summaryLabel}>Registered agents</span>
            <span className={styles.summaryValue}>{agents ? String(agents.length) : "Not available"}</span>
          </div>
          <span className={styles.summaryHint}>{agents ? "From Hermes profile registry" : "Registry not connected"}</span>
        </div>
        <div className={styles.summary}>
          <span className={styles.summaryIcon}><Bot aria-hidden="true" size={17} /></span>
          <div className={styles.summaryBody}>
            <span className={styles.summaryLabel}>Verified active agents</span>
            <span className={styles.summaryValue}>{active ? String(active.length) : "Unknown"}</span>
          </div>
          <span className={styles.summaryHint}>{active ? "Session-backed activity" : "Runtime signal unavailable"}</span>
        </div>
      </div>

      {agents && agents.length > 0 ? (
        <ul className={styles.agentList}>
          {agents.map((agent) => (
            <li className={styles.agentRow} key={agent.id}>
              <span className={styles.agentName}>{agent.name}</span>
              <span className={styles.agentModel}>{agent.model ?? "No model recorded"}</span>
              <AvailabilityBadge state={statusBadge[agent.status]} compact />
            </li>
          ))}
        </ul>
      ) : null}

      <div className={styles.explainer}>
        <CircleHelp aria-hidden="true" size={15} />
        <p>
          {agents
            ? `An agent is shown as active only when a trusted runtime or session signal verifies its state. Statuses above: ${[...new Set(agents.map((agent) => statusLabel[agent.status]))].join(", ")}.`
            : "An agent is shown as active only when a trusted runtime or session signal verifies its state."}
        </p>
      </div>
    </Panel>
  );
}
