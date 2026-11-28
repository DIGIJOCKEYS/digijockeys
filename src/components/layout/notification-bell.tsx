"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Bell, CheckCheck, ChevronRight } from "lucide-react";
import {
  getStoredNotifications,
  markAllAsRead,
  markAsRead,
  type NotificationItem,
} from "@/lib/notifications";
import styles from "./notification-bell.module.css";

export function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<NotificationItem[]>([]);
  const containerRef = useRef<HTMLDivElement>(null);

  function sync() {
    setItems(getStoredNotifications());
  }

  useEffect(() => {
    sync();
    function onUpdate() {
      sync();
    }
    window.addEventListener("dj_notifications_updated", onUpdate);
    window.addEventListener("storage", onUpdate);
    return () => {
      window.removeEventListener("dj_notifications_updated", onUpdate);
      window.removeEventListener("storage", onUpdate);
    };
  }, []);

  useEffect(() => {
    function onPointerDown(e: PointerEvent) {
      if (!containerRef.current?.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, []);

  const unreadCount = items.filter((n) => !n.read).length;

  function handleMarkAll() {
    markAllAsRead();
    sync();
  }

  function handleItemClick(id: string) {
    markAsRead(id);
    sync();
    setOpen(false);
  }

  return (
    <div className={styles.container} ref={containerRef}>
      <button
        type="button"
        className={styles.bellButton}
        onClick={() => setOpen((v) => !v)}
        aria-label={`Notifikasi (${unreadCount} belum dibaca)`}
        aria-expanded={open}
      >
        <Bell size={18} strokeWidth={1.8} />
        {unreadCount > 0 && <span className={styles.badge}>{unreadCount > 9 ? "9+" : unreadCount}</span>}
      </button>

      {open && (
        <div className={styles.dropdown}>
          <div className={styles.dropdownHeader}>
            <div className={styles.dropdownTitle}>
              <span>Notifikasi (24 Jam)</span>
              {unreadCount > 0 && <span className={styles.unreadPill}>{unreadCount} baru</span>}
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                className={styles.markAllButton}
                onClick={handleMarkAll}
                title="Tandai semua sudah dibaca"
              >
                <CheckCheck size={14} />
                <span>Baca Semua</span>
              </button>
            )}
          </div>

          <div className={styles.list}>
            {items.length === 0 ? (
              <div className={styles.empty}>Tidak ada notifikasi dalam 24 jam terakhir</div>
            ) : (
              items.slice(0, 8).map((item) => (
                <Link
                  key={item.id}
                  href={item.href}
                  className={`${styles.item} ${!item.read ? styles.itemUnread : ""}`}
                  onClick={() => handleItemClick(item.id)}
                >
                  <div className={styles.itemBullet} data-category={item.category} />
                  <div className={styles.itemBody}>
                    <div className={styles.itemTitle}>{item.title}</div>
                    <div className={styles.itemMessage}>{item.message}</div>
                    <div className={styles.itemTime}>
                      {new Date(item.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                    </div>
                  </div>
                  <ChevronRight size={14} className={styles.itemChevron} />
                </Link>
              ))
            )}
          </div>

          <div className={styles.dropdownFooter}>
            <Link
              href="/notifications"
              className={styles.viewAllLink}
              onClick={() => setOpen(false)}
            >
              Lihat Riwayat Lengkap & Filter →
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
