'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';

import { Menu, Bell, ExternalLink, UserRound, Settings, LogOut, ChevronDown, MessageSquareQuote, Info, CheckCheck, Circle, CheckCircle2, TriangleAlert } from 'lucide-react';
import { useRouter } from 'next/navigation';

import ThemeToggle from '@/components/shared/ThemeToggle';

import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';

import { DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';

import { createClient } from '@/lib/supabase/client';

// ==========================================
// TYPES
// ==========================================

type NotificationType = 'review' | 'info' | 'success' | 'warning';

interface Notification {
  id: string;
  title: string;
  message: string | null;
  link: string | null;
  created_at: string;
  type: NotificationType;
  is_read: boolean;
}

// ==========================================
// INITIAL NOTIFICATIONS
// ==========================================

// ==========================================
// ADMIN HEADER PROPS
// ==========================================

interface AdminHeaderProps {
  title?: string;
  onMenuClick?: () => void;
  profile: { fullName: string; email: string; avatarUrl: string };
}

// ==========================================
// ADMIN HEADER
// ==========================================

export default function AdminHeader({ title = 'Dasbor', onMenuClick, profile }: AdminHeaderProps) {
  const router = useRouter();

  const [notifications, setNotifications] = useState<Notification[]>([]);

  const [logoutError, setLogoutError] = useState('');
  const [loggingOut, setLoggingOut] = useState(false);
  const [adminProfile, setAdminProfile] = useState(profile ?? { fullName: 'Administrator', email: '', avatarUrl: '' });

  useEffect(() => {
    const onProfileUpdate = (event: Event) => {
      const detail = (event as CustomEvent<{ avatarUrl: string | null; fullName: string; email: string }>).detail;
      setAdminProfile((current) => ({ ...current, ...detail, avatarUrl: detail.avatarUrl ?? '' }));
    };
    window.addEventListener('profile-updated', onProfileUpdate);
    return () => window.removeEventListener('profile-updated', onProfileUpdate);
  }, []);

  useEffect(() => {
    const db = createClient();
    const load = async () => {
      const parts = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Jakarta',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      }).formatToParts(new Date());
      const datePart = (type: Intl.DateTimeFormatPartTypes) => parts.find((part) => part.type === type)?.value;
      const todayStart = new Date(`${datePart('year')}-${datePart('month')}-${datePart('day')}T00:00:00+07:00`).toISOString();
      const { data, error } = await db.from('notifications').select('id,title,message,link,created_at,type,is_read').gte('created_at', todayStart).order('created_at', { ascending: false }).limit(30);
      if (error) {
        console.error('Unable to load notifications:', error.message);
        return;
      }
      setNotifications((data ?? []) as Notification[]);
    };
    void load();
    const channel = db
      .channel('admin-notifications')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'notifications' }, () => {
        void load();
      })
      .subscribe();
    return () => {
      void db.removeChannel(channel);
    };
  }, []);

  // ==========================================
  // NOTIFICATION HELPERS
  // ==========================================

  const unreadCount = notifications.filter((notification) => !notification.is_read).length;

  const markAsRead = async (notification: Notification) => {
    if (!notification.is_read) {
      setNotifications((current) => current.map((item) => (item.id === notification.id ? { ...item, is_read: true } : item)));
      const { error } = await createClient().from('notifications').update({ is_read: true }).eq('id', notification.id);
      if (error) console.error('Unable to mark notification as read:', error.message);
    }
    if (notification.link) router.push(notification.link);
  };

  const markAllAsRead = async () => {
    const unreadIds = notifications.filter((item) => !item.is_read).map((item) => item.id);
    if (!unreadIds.length) return;
    setNotifications((current) => current.map((item) => ({ ...item, is_read: true })));
    const { error } = await createClient().from('notifications').update({ is_read: true }).in('id', unreadIds);
    if (error) console.error('Unable to mark notifications as read:', error.message);
  };

  const getNotificationIcon = (type: NotificationType) => {
    switch (type) {
      case 'review':
        return MessageSquareQuote;
      case 'success':
        return CheckCircle2;
      case 'warning':
        return TriangleAlert;

      default:
        return Info;
    }
  };

  const notificationCopy = (notification: Notification) => {
    const customer = notification.message?.match(/submitted by\s+(.+)/i)?.[1]?.trim();
    if (notification.type === 'review' || notification.title === 'New Customer Review') {
      return {
        title: 'Ulasan Pelanggan Baru',
        message: customer ? `Ulasan baru dikirim oleh ${customer}.` : 'Ada ulasan baru yang menunggu peninjauan.',
      };
    }
    const titles: Record<string, string> = { info: 'Informasi', success: 'Berhasil', warning: 'Peringatan' };
    return { title: titles[notification.type] ?? 'Notifikasi', message: notification.message ?? 'Ada informasi baru.' };
  };

  // ==========================================
  // LOGOUT
  // ==========================================

  const handleLogout = async () => {
    if (loggingOut) return;

    setLoggingOut(true);
    setLogoutError('');

    const { error } = await createClient().auth.signOut();

    if (error) {
      setLogoutError(error.message);
      setLoggingOut(false);
      return;
    }

    window.location.replace('/login');
  };

  // ==========================================
  // RENDER
  // ==========================================

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border bg-background px-4 sm:px-6">
      {/* ================================== */}
      {/* LEFT SECTION */}
      {/* ================================== */}

      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" className="lg:hidden" onClick={onMenuClick} aria-label="Buka menu">
          <Menu className="size-5" />
        </Button>

        {/* Every page has its own h1; this only names it while the menu is folded away. */}
        <p className="text-sm font-semibold lg:hidden">{title}</p>
        <Button variant="ghost" size="sm" className="hidden lg:inline-flex" render={<a href="/" target="_blank" rel="noopener noreferrer" />}>
          <ExternalLink />
          Buka website
        </Button>
      </div>

      {/* ================================== */}
      {/* RIGHT SECTION */}
      {/* ================================== */}

      <div className="flex items-center gap-2">
        {/* ================================== */}
        {/* NOTIFICATION DROPDOWN */}
        {/* ================================== */}

        <DropdownMenu>
          <DropdownMenuTrigger render={<Button variant="ghost" size="icon" className="relative" aria-label="Notifikasi" />}>
            <Bell className="size-5" />

            {unreadCount > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex size-[18px] items-center justify-center rounded-full border-2 border-background bg-destructive text-[9px] font-bold text-white">{unreadCount > 9 ? '9+' : unreadCount}</span>
            )}
          </DropdownMenuTrigger>

          <DropdownMenuContent align="end" sideOffset={10} className="w-[340px] max-w-[calc(100vw-2rem)] p-0">
            {/* HEADER */}
            <DropdownMenuGroup>
              <DropdownMenuLabel className="px-4 py-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold text-foreground">Notifikasi</p>

                    <p className="mt-1 text-xs font-normal text-muted-foreground">{`Ada ${unreadCount} notifikasi belum dibaca`}</p>
                  </div>

                  {unreadCount > 0 && <Badge variant="secondary">{unreadCount} Baru</Badge>}
                </div>
              </DropdownMenuLabel>
            </DropdownMenuGroup>

            <DropdownMenuSeparator />

            {/* MARK ALL AS READ */}
            {unreadCount > 0 && (
              <div className="flex justify-end px-3 py-2">
                <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={markAllAsRead}>
                  <CheckCheck className="mr-1.5 size-3.5" />

                  Tandai semua telah dibaca
                </Button>
              </div>
            )}

            {/* NOTIFICATION LIST */}
            <div className="max-h-[360px] overflow-y-auto">
              {notifications.length > 0 ? (
                notifications.map((notification) => {
                  const Icon = getNotificationIcon(notification.type);
                  const copy = notificationCopy(notification);

                  return (
                    <DropdownMenuItem key={notification.id} onClick={() => void markAsRead(notification)} className="flex cursor-pointer items-start gap-3 rounded-none px-4 py-3">
                      {/* ICON */}
                      <div className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                        <Icon className="size-4" />
                      </div>

                      {/* CONTENT */}
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-sm font-medium">{copy.title}</p>

                          {!notification.is_read && <Circle className="size-2 shrink-0 fill-primary text-primary" />}
                        </div>

                        <p className="line-clamp-2 text-xs text-muted-foreground">{copy.message}</p>

                        <p className="text-[11px] text-muted-foreground">{new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(notification.created_at))}</p>
                      </div>
                    </DropdownMenuItem>
                  );
                })
              ) : (
                <div className="flex flex-col items-center justify-center px-4 py-10 text-center">
                  <div className="mb-3 flex size-11 items-center justify-center rounded-full bg-muted">
                    <Bell className="size-5 text-muted-foreground" />
                  </div>

                  <p className="text-sm font-medium">Semua sudah terbaca!</p>

                  <p className="mt-1 text-xs text-muted-foreground">Tidak ada notifikasi.</p>
                </div>
              )}
            </div>
          </DropdownMenuContent>
        </DropdownMenu>

        <Separator orientation="vertical" className="mx-1 h-7" />

        {/* ================================== */}
        {/* THEME TOGGLE */}
        {/* ================================== */}

        <ThemeToggle />

        <Separator orientation="vertical" className="mx-1 hidden h-7 sm:block" />

        {/* ================================== */}
        {/* ADMIN PROFILE DROPDOWN */}
        {/* ================================== */}

        <DropdownMenu>
          <DropdownMenuTrigger render={<Button variant="ghost" className="h-auto gap-2 px-2 py-1.5 hover:bg-muted" />}>
            <div className="flex size-9 items-center justify-center overflow-hidden rounded-full bg-primary text-sm font-semibold text-primary-foreground">
              {adminProfile.avatarUrl ? <Image src={adminProfile.avatarUrl} alt="Foto profil" width={36} height={36} unoptimized className="size-full object-cover" /> : adminProfile.fullName.slice(0, 1).toUpperCase()}
            </div>

            <div className="hidden text-left sm:block">
              <p className="text-sm font-medium leading-tight">{adminProfile.fullName}</p>

              <p className="mt-1 text-xs text-muted-foreground">Admin</p>
            </div>

            <ChevronDown className="hidden size-4 text-muted-foreground sm:block" />
          </DropdownMenuTrigger>

          <DropdownMenuContent align="end" sideOffset={8} className="w-56">
            {logoutError && (
              <p role="alert" className="px-2 py-1.5 text-xs text-destructive">
                {logoutError}
              </p>
            )}

            <DropdownMenuGroup>
              <DropdownMenuLabel className="font-normal">
                <div className="flex flex-col gap-1">
                  <p className="text-sm font-semibold">{adminProfile.fullName}</p>

                  <p className="text-xs text-muted-foreground">{adminProfile.email}</p>
                </div>
              </DropdownMenuLabel>
            </DropdownMenuGroup>

            <DropdownMenuSeparator />

            {/* PROFILE */}
            <DropdownMenuItem
              render={
                <Link href="/admin/profile">
                  <UserRound className="mr-2 size-4" />
                  Profil Saya
                </Link>
              }
            />

            {/* SETTINGS */}
            <DropdownMenuItem
              render={
                <Link href="/admin/settings">
                  <Settings className="mr-2 size-4" />
                  Pengaturan Website
                </Link>
              }
            />

            <DropdownMenuSeparator />

            {/* LOGOUT */}
            <DropdownMenuItem onClick={handleLogout} disabled={loggingOut} className="text-destructive focus:text-destructive">
              <LogOut className="mr-2 size-4" />

              {loggingOut ? 'Sedang keluar…' : 'Keluar'}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
