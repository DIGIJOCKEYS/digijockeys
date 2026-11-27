"use client";

import Link from "next/link";
import { AlertTriangle, RotateCcw } from "lucide-react";
import styles from "./error.module.css";

export default function DashboardError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <section className={styles.panel} role="alert" aria-labelledby="dashboard-error-title">
      <span className={styles.icon}><AlertTriangle aria-hidden="true" size={21} /></span>
      <p className={styles.eyebrow}>DASHBOARD ERROR</p>
      <h1 id="dashboard-error-title">This page could not be loaded.</h1>
      <p className={styles.copy}>The dashboard could not render this view. Monitoring services have not been changed.</p>
      <div className={styles.actions}>
        <button type="button" onClick={reset}><RotateCcw aria-hidden="true" size={15} />Try again</button>
        <Link href="/overview">Return to overview</Link>
      </div>
    </section>
  );
}
