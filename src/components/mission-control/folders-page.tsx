"use client";

import { useEffect, useState } from "react";
import { File, Folder, FolderTree, RefreshCw, ExternalLink } from "lucide-react";
import { Panel } from "@/components/ui/panel";
import { SectionHeading } from "@/components/ui/section-heading";
import { EmptyState } from "@/components/ui/empty-state";
import styles from "./google-pages.module.css";
import tableStyles from "./mission-pages.module.css";

type GFile = {
  id: string;
  name: string;
  mimeType: string;
  webViewLink: string;
  modifiedTime: string;
  size?: string;
};

export function FoldersPage() {
  const [files, setFiles] = useState<GFile[]>([]);
  const [loading, setLoading] = useState(true);

  async function refresh() {
    setLoading(true);
    try {
      const res = await fetch("/api/google/drive");
      const data = await res.json();
      setFiles(data.files || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    fetch("/api/google/drive")
      .then((res) => res.json())
      .then((data) => {
        if (active) setFiles(data.files || []);
      })
      .catch((e) => console.error(e))
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className={styles.page}>
      <SectionHeading 
        title="Folders" 
        description="Manajemen dokumen dan file di Google Drive digijockeysagent@gmail.com." 
      />

      <div className={styles.toolbar}>
        <button className={styles.btnSecondary} onClick={refresh} disabled={loading}>
          <RefreshCw size={14} className={loading ? styles.spin : ""} /> Refresh
        </button>
      </div>

      <Panel label="Google Drive Files">
        {files.length === 0 && !loading ? (
          <EmptyState icon={FolderTree} title="Drive Kosong" description="Belum ada file atau folder yang terdeteksi." />
        ) : (
          <table className={tableStyles.table}>
            <thead>
              <tr>
                <th scope="col">Nama</th>
                <th scope="col">Tipe</th>
                <th scope="col">Modifikasi</th>
                <th scope="col">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {files.map((f) => (
                <tr key={f.id}>
                  <td>
                    <div className={styles.fileRow}>
                      {f.mimeType.includes('folder') ? <Folder size={16} /> : <File size={16} />}
                      <span className={styles.fileName}>{f.name}</span>
                    </div>
                  </td>
                  <td className={styles.mimeType}>{f.mimeType.split('.').pop()}</td>
                  <td className={tableStyles.mono}>{new Date(f.modifiedTime).toLocaleDateString('id-ID')}</td>
                  <td>
                    <a href={f.webViewLink} target="_blank" rel="noreferrer" className={styles.btnAction}>
                      <ExternalLink size={14} />
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Panel>
    </div>
  );
}
