"use client";

import { useMemo } from "react";
import { ChartNoAxesCombined } from "lucide-react";

import { EmptyState } from "@/components/ui/empty-state";
import { Panel, PanelHeader } from "@/components/ui/panel";
import { SectionHeading } from "@/components/ui/section-heading";
import type {
  MissionSessions,
  MissionUsage,
} from "@/lib/monitoring/mission-control";
import styles from "./mission-pages.module.css";

function compact(value: number | null): string {
  if (value === null || !Number.isFinite(value)) return "—";
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(2)}M`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(1)}k`;
  return String(value);
}

function money(value: number | null): string {
  if (value === null || !Number.isFinite(value)) return "—";
  return `$${value.toFixed(4)}`;
}

function relative(iso: string | null): string {
  if (!iso) return "—";
  const then = Date.parse(iso);
  if (!Number.isFinite(then)) return "—";
  const seconds = Math.max(0, Math.round((Date.now() - then) / 1000));
  if (seconds < 60) return `${seconds}s ago`;
  if (seconds < 3600) return `${Math.round(seconds / 60)}m ago`;
  if (seconds < 86_400) return `${Math.round(seconds / 3600)}h ago`;
  return `${Math.round(seconds / 86_400)}d ago`;
}

function absolute(iso: string | null): string {
  if (!iso) return "—";
  const then = Date.parse(iso);
  return Number.isFinite(then) ? new Date(then).toLocaleString() : "—";
}

export function UsagePage({
  usage,
  sessions,
  collectedAt,
}: {
  usage: MissionUsage | null;
  sessions: MissionSessions | null;
  collectedAt: string | null;
}) {
  // Memoised so the derived scale below does not recompute on every render.
  const models = useMemo(() => usage?.models ?? [], [usage]);
  const bySource = useMemo(() => usage?.bySource ?? [], [usage]);

  // Bars are scaled against the largest token count so the widest bar always
  // fills the track — a linear scale against "some maximum" would flatten small
  // models into invisible slivers.
  const maxTokens = useMemo(() => {
    const totals = models.map((model) => (model.inputTokens ?? 0) + (model.outputTokens ?? 0));
    return Math.max(1, ...totals);
  }, [models]);

  return (
    <div className={styles.page}>
      <SectionHeading
        title="Usage"
        description="Token and cost totals reported by the model router across every Hermes profile. Costs are only shown when the router actually prices the model — an unpriced model is not free."
      />

      {!usage ? (
        <EmptyState
          icon={ChartNoAxesCombined}
          title="Usage data is not available"
          description="The collector could not read the router's usage database. No totals are shown rather than reporting zero spend."
        />
      ) : (
        <>
          <div className={styles.summaryRow}>
            <div className={styles.summaryCard}>
              <span className={styles.summaryLabel}>Sessions</span>
              <strong className={styles.summaryValue}>{compact(usage.totals.sessions)}</strong>
            </div>
            <div className={styles.summaryCard}>
              <span className={styles.summaryLabel}>API calls</span>
              <strong className={styles.summaryValue}>{compact(usage.totals.apiCalls)}</strong>
            </div>
            <div className={styles.summaryCard}>
              <span className={styles.summaryLabel}>Input tokens</span>
              <strong className={styles.summaryValue}>
                {compact(usage.totals.inputTokens)}
              </strong>
            </div>
            <div className={styles.summaryCard}>
              <span className={styles.summaryLabel}>Output tokens</span>
              <strong className={styles.summaryValue}>
                {compact(usage.totals.outputTokens)}
              </strong>
            </div>
            <div className={styles.summaryCard}>
              <span className={styles.summaryLabel}>Cache read</span>
              <strong className={styles.summaryValue}>
                {compact(usage.totals.cacheReadTokens)}
              </strong>
            </div>
            <div className={styles.summaryCard}>
              <span className={styles.summaryLabel}>Reasoning</span>
              <strong className={styles.summaryValue}>
                {compact(usage.totals.reasoningTokens)}
              </strong>
            </div>
            <div className={styles.summaryCard}>
              <span className={styles.summaryLabel}>Cost</span>
              <strong className={styles.summaryValue}>
                {usage.costPriced
                  ? money(usage.totals.actualCostUsd ?? usage.totals.estimatedCostUsd)
                  : "not priced"}
              </strong>
            </div>
          </div>

          {!usage.costPriced && (
            <p className={styles.warning}>
              The router reports no pricing for any of these models, so spend is
              unknown rather than $0. Token counts above are still accurate.
            </p>
          )}

          <Panel label="Tokens by model">
            <PanelHeader>
              <span className={styles.note}>
                {models.length} model{models.length === 1 ? "" : "s"} · input + output
              </span>
            </PanelHeader>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {models.map((model) => {
                const total = (model.inputTokens ?? 0) + (model.outputTokens ?? 0);
                const width = Math.round((total / maxTokens) * 100);
                return (
                  <div className={styles.barRow} key={`${model.provider}-${model.model}`}>
                    <span className={styles.barLabel} title={model.model}>
                      {model.model}
                    </span>
                    <span className={styles.barTrack}>
                      <span className={styles.barFill} style={{ width: `${width}%` }} />
                    </span>
                    <span className={styles.barValue}>{compact(total)}</span>
                  </div>
                );
              })}
              {models.length === 0 && (
                <p className={styles.emptyBody}>No model usage recorded yet.</p>
              )}
            </div>
          </Panel>

          <Panel label="Model detail">
            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col">Model</th>
                  <th scope="col">Provider</th>
                  <th scope="col">Billing</th>
                  <th scope="col" className={styles.numeric}>Calls</th>
                  <th scope="col" className={styles.numeric}>In</th>
                  <th scope="col" className={styles.numeric}>Out</th>
                  <th scope="col" className={styles.numeric}>Cache R</th>
                  <th scope="col" className={styles.numeric}>Reasoning</th>
                  <th scope="col" className={styles.numeric}>Cost</th>
                  <th scope="col">Last seen</th>
                </tr>
              </thead>
              <tbody>
                {models.map((model) => (
                  <tr key={`${model.provider}-${model.model}`}>
                    <td className={styles.mono}>{model.model}</td>
                    <td>{model.provider || "—"}</td>
                    <td>{model.billingMode ?? "—"}</td>
                    <td className={styles.numeric}>{compact(model.calls)}</td>
                    <td className={styles.numeric}>{compact(model.inputTokens)}</td>
                    <td className={styles.numeric}>{compact(model.outputTokens)}</td>
                    <td className={styles.numeric}>{compact(model.cacheReadTokens)}</td>
                    <td className={styles.numeric}>{compact(model.reasoningTokens)}</td>
                    <td className={styles.numeric}>
                      {/* A $0.0000 row contradicts the "not priced" banner above:
                          the router reported no price, it did not report free
                          inference. Show the absence instead of a zero. */}
                      {usage.costPriced &&
                      (model.actualCostUsd !== null || model.estimatedCostUsd !== null)
                        ? money(model.actualCostUsd ?? model.estimatedCostUsd)
                        : "—"}
                    </td>
                    <td title={absolute(model.lastSeen)}>{relative(model.lastSeen)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Panel>

          {bySource.length > 0 && (
            <Panel label="By session source">
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th scope="col">Source</th>
                    <th scope="col" className={styles.numeric}>Sessions</th>
                    <th scope="col" className={styles.numeric}>In</th>
                    <th scope="col" className={styles.numeric}>Out</th>
                  </tr>
                </thead>
                <tbody>
                  {bySource.map((source) => (
                    <tr key={source.source}>
                      <td>{source.source}</td>
                      <td className={styles.numeric}>{compact(source.sessions)}</td>
                      <td className={styles.numeric}>{compact(source.inputTokens)}</td>
                      <td className={styles.numeric}>{compact(source.outputTokens)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Panel>
          )}

          <p className={styles.footNote} title={absolute(collectedAt)}>
            Usage collected {relative(collectedAt)}
            {sessions ? ` · ${sessions.sessions.length} sessions in the current window` : ""}.
          </p>
        </>
      )}
    </div>
  );
}
