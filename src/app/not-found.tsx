import Link from "next/link";
import { ArrowLeft, CircleHelp } from "lucide-react";
import styles from "./not-found.module.css";

export default function NotFound() {
  return (
    <main className={styles.page}>
      <span className={styles.icon}><CircleHelp aria-hidden="true" size={23} /></span>
      <p className={styles.eyebrow}>PAGE NOT FOUND</p>
      <h1>This page is not available.</h1>
      <p>The address may be incorrect, or this dashboard section has not been added.</p>
      <Link href="/overview"><ArrowLeft aria-hidden="true" size={15} />Back to overview</Link>
    </main>
  );
}
