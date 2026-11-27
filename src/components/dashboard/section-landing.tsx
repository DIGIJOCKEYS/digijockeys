import Link from "next/link";
import { ArrowLeft, CircleHelp } from "lucide-react";
import type { NavigationItem } from "@/config/navigation";
import { AvailabilityBadge } from "@/components/ui/availability-badge";
import styles from "./section-landing.module.css";

const sectionDescriptions: Record<string, string> = {
  "/virtual-office": "The accessible office view will be introduced in a later phase, after verified agent data is available.",
  "/agents": "Agent profiles and runtime states will appear after a trusted Hermes source is connected.",
  "/tasks": "Read-only task records will appear here when the collector provides verified task data.",
  "/schedules": "Verified cron jobs and schedules will appear here when a monitoring source is connected.",
  "/activity": "Verified sessions and activity records will appear here when a source is available.",
  "/memory-files": "Only files explicitly exposed through an authenticated, read-only collector will appear here.",
  "/logs": "Redacted, source-provided logs will appear here after a collector is configured.",
  "/usage-costs": "Trusted usage telemetry and clearly labeled estimates will appear here when available.",
  "/settings": "Dashboard preferences will be available here. Monitored services cannot be changed from this workspace.",
};

export function SectionLanding({ item }: { item: NavigationItem }) {
  const Icon = item.icon;
  return (
    <section className={styles.page} aria-labelledby="section-title">
      <span className={styles.icon}><Icon aria-hidden="true" size={21} strokeWidth={1.8} /></span>
      <div className={styles.eyebrow}>DASHBOARD FOUNDATION</div>
      <h1 id="section-title">{item.label}</h1>
      <AvailabilityBadge state="unavailable" />
      <p className={styles.description}>{sectionDescriptions[item.href]}</p>
      <div className={styles.notice}>
        <CircleHelp aria-hidden="true" size={16} />
        <p>This section is not connected to a data source yet. No operational values are being simulated.</p>
      </div>
      <Link className={styles.backLink} href="/overview"><ArrowLeft aria-hidden="true" size={15} /> Back to overview</Link>
    </section>
  );
}
