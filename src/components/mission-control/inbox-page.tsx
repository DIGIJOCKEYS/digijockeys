"use client";

import { useEffect, useState } from "react";
import { Mail, RefreshCw, Send, User } from "lucide-react";
import { Panel } from "@/components/ui/panel";
import { SectionHeading } from "@/components/ui/section-heading";
import { EmptyState } from "@/components/ui/empty-state";
import styles from "./google-pages.module.css";
import tableStyles from "./mission-pages.module.css";

type Email = {
  id: string;
  from: string;
  subject: string;
  date: string;
};

export function InboxPage() {
  const [emails, setEmails] = useState<Email[]>([]);
  const [loading, setLoading] = useState(true);

  async function refresh() {
    setLoading(true);
    try {
      const res = await fetch("/api/google/inbox");
      const data = await res.json();
      setEmails(data.messages || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    fetch("/api/google/inbox")
      .then((res) => res.json())
      .then((data) => {
        if (active) setEmails(data.messages || []);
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
        title="Inbox" 
        description="Pesan terbaru dari digijockeysagent@gmail.com via Google Gmail API." 
      />
      
      <div className={styles.toolbar}>
        <button className={styles.btnSecondary} onClick={refresh} disabled={loading}>
          <RefreshCw size={14} className={loading ? styles.spin : ""} /> Refresh
        </button>
      </div>

      <Panel label="Unread Messages">
        {emails.length === 0 && !loading ? (
          <EmptyState icon={Mail} title="Inbox Kosong" description="Tidak ada pesan belum terbaca saat ini." />
        ) : (
          <table className={tableStyles.table}>
            <thead>
              <tr>
                <th scope="col">Pengirim</th>
                <th scope="col">Subjek</th>
                <th scope="col">Tanggal</th>
                <th scope="col">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {emails.map((m) => (
                <tr key={m.id}>
                  <td>
                    <div className={styles.senderWrap}>
                      <User size={14} />
                      <span className={styles.sender}>{m.from}</span>
                    </div>
                  </td>
                  <td className={styles.subject}>{m.subject}</td>
                  <td className={tableStyles.mono}>{new Date(m.date).toLocaleString('id-ID')}</td>
                  <td>
                    <button className={styles.btnAction} title="Reply">
                      <Send size={12} />
                    </button>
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
