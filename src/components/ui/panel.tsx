import type { ReactNode } from "react";
import styles from "./panel.module.css";

type PanelProps = {
  children: ReactNode;
  className?: string;
  label: string;
};

export function Panel({ children, className = "", label }: PanelProps) {
  return <section className={`${styles.panel} ${className}`} aria-label={label}>{children}</section>;
}

export function PanelHeader({ children, className = "" }: Readonly<{ children: ReactNode; className?: string }>) {
  return <div className={`${styles.panelHeader} ${className}`}>{children}</div>;
}
