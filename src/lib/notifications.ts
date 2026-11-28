export type NotificationCategory = "finance" | "marketing" | "system";

export type NotificationItem = {
  id: string;
  category: NotificationCategory;
  title: string;
  message: string;
  timestamp: string; // ISO string
  href: string;
  read: boolean;
};

const STORAGE_KEY = "dj_notifications_v1";

// Default initial seeded notifications (last 24h)
function seedNotifications(): NotificationItem[] {
  const now = Date.now();
  const h = (hoursAgo: number) => new Date(now - hoursAgo * 3600 * 1000).toISOString();

  return [
    {
      id: "notif-1",
      category: "marketing",
      title: "Content Marketing Terjadwal",
      message: "Jadwal konten mingguan untuk Digijockeys telah diperbarui.",
      timestamp: h(2),
      href: "/marketing/overview",
      read: false,
    },
    {
      id: "notif-2",
      category: "finance",
      title: "Sinkronisasi Google Sheets Berhasil",
      message: "Semua entri transaksi keuangan telah disinkronkan ke Digijockeys Finance.",
      timestamp: h(4),
      href: "/finance/history",
      read: false,
    },
    {
      id: "notif-3",
      category: "system",
      title: "Hermes Agent Aktif",
      message: "Agent default (Digi) & marketing-manager beroperasi normal di Telegram.",
      timestamp: h(6),
      href: "/system/overview",
      read: false,
    },
    {
      id: "notif-4",
      category: "marketing",
      title: "Tugas Baru di Marketing Board",
      message: "Tugas optimasi copy landing page siap dieksekusi.",
      timestamp: h(12),
      href: "/marketing/tasks",
      read: false,
    },
    {
      id: "notif-5",
      category: "finance",
      title: "Pembaruan Kas Masuk",
      message: "Pemasukan baru tercatat via bot Telegram.",
      timestamp: h(18),
      href: "/finance/overview",
      read: true,
    },
  ];
}

export function getStoredNotifications(): NotificationItem[] {
  if (typeof window === "undefined") return seedNotifications();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const initial = seedNotifications();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }
    const items = JSON.parse(raw) as NotificationItem[];
    // Filter out older than 24 hours
    const cutoff = Date.now() - 24 * 3600 * 1000;
    const fresh = items.filter((n) => new Date(n.timestamp).getTime() >= cutoff);
    return fresh;
  } catch {
    return seedNotifications();
  }
}

export function saveStoredNotifications(items: NotificationItem[]): void {
  if (typeof window === "undefined") return;
  try {
    const cutoff = Date.now() - 24 * 3600 * 1000;
    const fresh = items.filter((n) => new Date(n.timestamp).getTime() >= cutoff);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
    window.dispatchEvent(new Event("dj_notifications_updated"));
  } catch {
    // ignore
  }
}

export function markAllAsRead(): void {
  const items = getStoredNotifications().map((n) => ({ ...n, read: true }));
  saveStoredNotifications(items);
}

export function markAsRead(id: string): void {
  const items = getStoredNotifications().map((n) => (n.id === id ? { ...n, read: true } : n));
  saveStoredNotifications(items);
}

export function addNotification(
  category: "finance" | "marketing" | "system",
  title: string,
  message: string,
  href: string,
): void {
  const current = getStoredNotifications();
  const newItem: NotificationItem = {
    id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    category,
    title,
    message,
    timestamp: new Date().toISOString(),
    href,
    read: false,
  };
  saveStoredNotifications([newItem, ...current]);
}
