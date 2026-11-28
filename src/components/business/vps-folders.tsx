"use client";

import { useEffect, useState } from "react";
import { Folder, HardDrive, RefreshCw, Terminal } from "lucide-react";
import { Panel } from "@/components/ui/panel";
import { SectionHeading } from "@/components/ui/section-heading";
import styles from "@/components/mission-control/mission-pages.module.css";

type VpsDirItem = {
  name: string;
  type: "dir" | "file";
  path: string;
  size?: string;
  perm?: string;
};

const DEFAULT_VPS_DIRS: VpsDirItem[] = [
  { name: "projects", type: "dir", path: "/home/ubuntu/projects" },
  { name: ".hermes", type: "dir", path: "/home/ubuntu/.hermes" },
  { name: ".agent-browser", type: "dir", path: "/home/ubuntu/.agent-browser" },
  { name: ".local", type: "dir", path: "/home/ubuntu/.local" },
  { name: "digijockyes-office", type: "dir", path: "/home/ubuntu/projects/digijockyes-office" },
  { name: "finance_sync.py", type: "file", path: "/home/ubuntu/backend/scripts/finance_sync.py" },
];

export function VpsFoldersPage() {
  const [dirs] = useState<VpsDirItem[]>(DEFAULT_VPS_DIRS);

  return (
    <div className={styles.page}>
      <SectionHeading
        title="VPS Folders"
        description="Struktur direktori, repositori proyek, dan file konfigurasi di server Ubuntu VPS (149.41.198.109)."
      />

      <div className={styles.summaryRow}>
        <div className={styles.summaryCard}>
          <span className={styles.summaryLabel}>Host</span>
          <span className={styles.summaryValue}>Ubuntu 6.8.0-124</span>
        </div>
        <div className={styles.summaryCard}>
          <span className={styles.summaryLabel}>User Home</span>
          <span className={styles.summaryValue}>/home/ubuntu</span>
        </div>
        <div className={styles.summaryCard}>
          <span className={styles.summaryLabel}>Work Directory</span>
          <span className={styles.summaryValue}>projects/digijockyes-office</span>
        </div>
      </div>

      <Panel label="Direktori Server VPS">
        <table className={styles.table}>
          <thead>
            <tr>
              <th>Nama</th>
              <th>Tipe</th>
              <th>Path Lengkap</th>
            </tr>
          </thead>
          <tbody>
            {dirs.map((d) => (
              <tr key={d.path}>
                <td>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    {d.type === "dir" ? <Folder size={16} /> : <HardDrive size={16} />}
                    <strong>{d.name}</strong>
                  </div>
                </td>
                <td><span className={styles.badge}>{d.type === "dir" ? "Directory" : "Script/File"}</span></td>
                <td className={styles.mono}>{d.path}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>
    </div>
  );
}
