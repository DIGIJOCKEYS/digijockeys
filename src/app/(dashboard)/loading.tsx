import styles from "./loading.module.css";

export default function DashboardLoading() {
  return (
    <div className={styles.page} role="status" aria-label="Loading dashboard page">
      <span className={styles.eyebrow}>OPERATIONS</span>
      <span className={styles.title} />
      <span className={styles.description} />
      <div className={styles.grid}>
        <span /><span /><span />
      </div>
      <span className={styles.srOnly}>Loading dashboard page</span>
    </div>
  );
}
