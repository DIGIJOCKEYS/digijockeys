import Link from "next/link";
import {
  Activity,
  ArrowUpRight,
  AudioLines,
  Bot,
  CalendarClock,
  ChartNoAxesCombined,
  CircleHelp,
  ClipboardList,
  FileClock,
  Files,
  LockKeyhole,
  Settings2,
  ShieldCheck,
  type LucideIcon,
} from "lucide-react";
import type { NavigationItem } from "@/config/navigation";
import { ThemeSwitcher } from "@/components/theme/theme-switcher";
import { AvailabilityBadge } from "@/components/ui/availability-badge";
import { EmptyState } from "@/components/ui/empty-state";
import { SectionHeading } from "@/components/ui/section-heading";
import styles from "./section-landing.module.css";

type Detail = { label: string; value: string; note?: string };
type PageSpec = {
  icon: LucideIcon;
  eyebrow: string;
  description: string;
  source: string;
  emptyTitle: string;
  emptyDescription: string;
  details: Detail[];
  related: { label: string; href: string }[];
};

const pageSpecs: Record<string, PageSpec> = {
  "/agents": {
    icon: Bot,
    eyebrow: "AGENT MONITORING",
    description: "Review registered profiles and verified runtime evidence. Agent activity and messaging gateway health are tracked as separate signals.",
    source: "Hermes Agent",
    emptyTitle: "No verified agent records",
    emptyDescription: "Registered profiles and runtime states will appear after an authorized, read-only Hermes collector is connected.",
    details: [
      { label: "Registered agents", value: "Not available", note: "Registry data is not connected" },
      { label: "Agent runtime", value: "Unknown", note: "No activity evidence received" },
      { label: "Messaging gateway", value: "Not connected", note: "Gateway state does not determine agent activity" },
      { label: "Last observation", value: "Not available", note: "No successful source timestamp" },
    ],
    related: [{ label: "Virtual Office", href: "/virtual-office" }, { label: "Activity", href: "/activity" }],
  },
  "/tasks": {
    icon: ClipboardList,
    eyebrow: "READ-ONLY TASK BOARD",
    description: "Task records will be shown with their source workflow, ownership, and provenance. This board does not run or modify tasks.",
    source: "Hermes task source",
    emptyTitle: "Task data is not available",
    emptyDescription: "No task records or verified task IDs have been received. Board lanes are a presentation target and will be aligned to the source contract before tasks are displayed.",
    details: [
      { label: "Workflow status", value: "Not available", note: "Source ordering has not been verified" },
      { label: "Assignee and priority", value: "Not available", note: "No verified task records" },
      { label: "Runs and dependencies", value: "Not available", note: "No task detail payloads" },
      { label: "Search and filters", value: "Pending data", note: "Read-only filters require connected records" },
    ],
    related: [{ label: "Schedules", href: "/schedules" }, { label: "Logs", href: "/logs" }],
  },
  "/schedules": {
    icon: CalendarClock,
    eyebrow: "SCHEDULE MONITORING",
    description: "Inspect verified cron jobs and scheduled tasks, including owner, timing, outcome, and timezone where the source provides them.",
    source: "Hermes schedule source",
    emptyTitle: "No verified schedules",
    emptyDescription: "Cron expressions and run history will appear after schedule data is available. This page will not create, pause, resume, or delete schedules.",
    details: [
      { label: "Next execution", value: "Not available", note: "No schedule source connected" },
      { label: "Previous execution", value: "Not available", note: "No run history received" },
      { label: "Outcome and paused state", value: "Unknown", note: "No verified schedule state" },
      { label: "Timezone", value: "Not available", note: "No schedule timezone received" },
    ],
    related: [{ label: "Tasks", href: "/tasks" }, { label: "Activity", href: "/activity" }],
  },
  "/activity": {
    icon: Activity,
    eyebrow: "OBSERVED ACTIVITY",
    description: "A chronological view of source-attributed sessions, agent activity, tool events, and task outcomes.",
    source: "Hermes activity source",
    emptyTitle: "No activity records",
    emptyDescription: "Activity will appear after a monitoring source provides verified records. Events will not be synthesized or attributed without reliable source identifiers.",
    details: [
      { label: "Sessions", value: "Not available", note: "No verified session records" },
      { label: "Agent and tool events", value: "Not available", note: "No source activity received" },
      { label: "Task outcomes", value: "Not available", note: "No verified task attribution" },
      { label: "Timestamps and timezone", value: "Not available", note: "No observation timestamps" },
    ],
    related: [{ label: "Agents", href: "/agents" }, { label: "Logs", href: "/logs" }],
  },
  "/memory-files": {
    icon: Files,
    eyebrow: "READ-ONLY MEMORY & FILES",
    description: "Browse only directories and context files that a verified collector explicitly exposes through an authenticated read-only interface.",
    source: "Allowlisted Hermes file source",
    emptyTitle: "No approved files are exposed",
    emptyDescription: "No file listing or preview is available. Future browsing will be confined to approved agent roots and will reject traversal and symlink escapes.",
    details: [
      { label: "Agent directories", value: "Not available", note: "No allowlisted roots configured" },
      { label: "Memory and context", value: "Not available", note: "Files are not read from the browser or VPS directly" },
      { label: "Preview and metadata", value: "Unavailable", note: "No verified file payload" },
      { label: "Write access", value: "Disabled", note: "This dashboard is read-only" },
    ],
    related: [{ label: "Agents", href: "/agents" }, { label: "Logs", href: "/logs" }],
  },
  "/logs": {
    icon: FileClock,
    eyebrow: "REDACTED SOURCE LOGS",
    description: "Review bounded, redacted log records from verified sources. Credentials and unrestricted process output must never leave the collector.",
    source: "Hermes and collector logs",
    emptyTitle: "No redacted logs available",
    emptyDescription: "Log search, severity, source, and time filters become useful when verified log records are connected. No raw VPS or credential output is exposed here.",
    details: [
      { label: "Log sources", value: "Not connected", note: "No approved log adapter" },
      { label: "Severity and time range", value: "Not available", note: "No records to filter" },
      { label: "Latest record", value: "Not available", note: "No source timestamp" },
      { label: "Redaction", value: "Required", note: "Sensitive values must be removed before delivery" },
    ],
    related: [{ label: "Activity", href: "/activity" }, { label: "Agents", href: "/agents" }],
  },
  "/usage-costs": {
    icon: ChartNoAxesCombined,
    eyebrow: "USAGE & COST ANALYTICS",
    description: "Show only token, request, session, model, provider, and cost data that a trusted source actually records.",
    source: "9Router and verified agent telemetry",
    emptyTitle: "Usage telemetry is unavailable",
    emptyDescription: "There is no trusted usage series to chart. Totals, breakdowns, and cost estimates remain unavailable instead of being treated as zero.",
    details: [
      { label: "Input and output tokens", value: "Not available", note: "No verified token counts" },
      { label: "Requests and tool calls", value: "Not available", note: "No usage records received" },
      { label: "Agents, models, providers", value: "Not available", note: "No verified attribution" },
      { label: "Estimated costs", value: "Not available", note: "No trusted estimate source" },
    ],
    related: [{ label: "Agents", href: "/agents" }, { label: "Overview", href: "/overview" }],
  },
  "/settings": {
    icon: Settings2,
    eyebrow: "DASHBOARD PREFERENCES",
    description: "Manage this dashboard's appearance and review its current access and integration readiness.",
    source: "Dashboard configuration",
    emptyTitle: "Dashboard preferences",
    emptyDescription: "Appearance preferences work locally. Authentication, automatic data refresh, and monitored-service integrations are not configured.",
    details: [
      { label: "Appearance", value: "Available", note: "Light, Dark, and System themes" },
      { label: "Automatic refresh", value: "Unavailable", note: "No monitoring source is connected" },
      { label: "Signed-in session", value: "Not configured", note: "No sign-in provider or login flow" },
      { label: "Route protection", value: "Not enabled", note: "The dashboard currently has no authentication guard" },
    ],
    related: [{ label: "Overview", href: "/overview" }, { label: "Virtual Office", href: "/virtual-office" }],
  },
};

const taskStages = ["Triage", "Todo", "Scheduled", "Ready", "Running", "Blocked", "Review", "Done"];

function TaskWorkflowPreview() {
  return (
    <section className={styles.workflow} aria-labelledby="workflow-title">
      <SectionHeading
        title="Requested workflow stages"
        description="Stage names are a UI target; the source ordering and supported statuses still require verification."
        titleId="workflow-title"
      />
      <div className={styles.stageList}>
        {taskStages.map((stage, index) => (
          <div className={styles.stage} key={stage}>
            <span className={styles.stageIndex}>{String(index + 1).padStart(2, "0")}</span>
            <span>{stage}</span>
            <span className={styles.stageValue}>Not available</span>
          </div>
        ))}
      </div>
    </section>
  );
}

function SettingsPreferences() {
  return (
    <section className={styles.settingsGrid} aria-label="Dashboard preferences and access status">
      <article className={styles.preferenceCard}>
        <div className={styles.preferenceHeading}>
          <span className={styles.preferenceIcon}><AudioLines aria-hidden="true" size={17} /></span>
          <div><h2>Appearance</h2><p>Choose the dashboard color theme.</p></div>
        </div>
        <ThemeSwitcher />
      </article>
      <article className={styles.preferenceCard}>
        <div className={styles.preferenceHeading}>
          <span className={styles.preferenceIcon}><Activity aria-hidden="true" size={17} /></span>
          <div><h2>Refresh preferences</h2><p>Refresh is not available until a monitoring source is connected.</p></div>
        </div>
        <span className={styles.pendingValue}>Automatic refresh · unavailable</span>
      </article>
      <article className={styles.preferenceCard}>
        <div className={styles.preferenceHeading}>
          <span className={styles.preferenceIcon}><LockKeyhole aria-hidden="true" size={17} /></span>
          <div><h2>Session and access</h2><p>Supabase session helpers are prepared, but no sign-in provider is configured.</p></div>
        </div>
        <span className={styles.pendingValue}>No signed-in session</span>
        <span className={styles.accessWarning}><CircleHelp aria-hidden="true" size={15} />Dashboard routes are not protected by authentication.</span>
      </article>
      <article className={styles.preferenceCard}>
        <div className={styles.preferenceHeading}>
          <span className={styles.preferenceIcon}><ShieldCheck aria-hidden="true" size={17} /></span>
          <div><h2>Read-only boundary</h2><p>Dashboard controls do not mutate agents, tasks, schedules, or monitored services.</p></div>
        </div>
        <span className={styles.pendingValue}>Monitoring integrations · not connected</span>
      </article>
    </section>
  );
}

export function SectionLanding({ item }: { item: NavigationItem }) {
  const spec = pageSpecs[item.href];
  const Icon = spec?.icon ?? CircleHelp;
  const isSettings = item.href === "/settings";
  const isTasks = item.href === "/tasks";

  if (!spec) return null;

  return (
    <div className={styles.page}>
      <header className={styles.pageHeader}>
        <div className={styles.titleBlock}>
          <div className={styles.eyebrow}><span className={styles.eyebrowMark} />{spec.eyebrow}</div>
          <div className={styles.titleLine}>
            <span className={styles.pageIcon}><Icon aria-hidden="true" size={20} strokeWidth={1.8} /></span>
            <h1>{item.label}</h1>
          </div>
          <p>{spec.description}</p>
        </div>
        <div className={styles.pageStatus}>
          <span className={styles.statusLabel}>{isSettings ? "PREFERENCES" : "SOURCE STATUS"}</span>
          {isSettings ? <strong className={styles.preferenceStatus}>Local settings available</strong> : <AvailabilityBadge state="not-connected" />}
          <span className={styles.sourceName}>{isSettings ? "Access protection is not enabled" : spec.source}</span>
        </div>
      </header>

      <div className={styles.truthNotice} role="note">
        <CircleHelp aria-hidden="true" size={16} />
        <p><strong>{isSettings ? "Dashboard access is not configured." : "Monitoring data is not connected."}</strong> No live records, counts, or timestamps are being simulated.</p>
      </div>

      {isTasks && <TaskWorkflowPreview />}
      {isSettings && <SettingsPreferences />}

      <div className={styles.contentGrid}>
        <section className={styles.emptyPanel} aria-labelledby="empty-panel-title">
          <SectionHeading
            title={isSettings ? "Current configuration" : "Source data"}
            description={isSettings ? "Preferences and access controls for this dashboard." : `Expected read-only information from ${spec.source}.`}
            titleId="empty-panel-title"
            action={isSettings ? <Settings2 aria-hidden="true" size={17} /> : <AvailabilityBadge state="not-connected" compact />}
          />
          <EmptyState icon={Icon} title={spec.emptyTitle} description={spec.emptyDescription} />
        </section>

        <section className={styles.detailsPanel} aria-labelledby="details-title">
          <SectionHeading title="Data availability" description="Missing values stay distinct from zero and healthy." titleId="details-title" />
          <dl className={styles.detailList}>
            {spec.details.map((detail) => (
              <div className={styles.detailRow} key={detail.label}>
                <dt>{detail.label}</dt>
                <dd>{detail.value}</dd>
                {detail.note && <span>{detail.note}</span>}
              </div>
            ))}
          </dl>
          <p className={styles.provenanceNote}><ShieldCheck aria-hidden="true" size={15} />Source provenance and freshness will accompany records when a verified collector is available.</p>
        </section>
      </div>

      <nav className={styles.related} aria-label={`Related ${item.label} pages`}>
        <span>RELATED PAGES</span>
        {spec.related.map((link) => (
          <Link href={link.href} key={link.href}>{link.label}<ArrowUpRight aria-hidden="true" size={14} /></Link>
        ))}
      </nav>
    </div>
  );
}
