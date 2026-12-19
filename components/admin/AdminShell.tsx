'use client';

import { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import type { ReactNode } from 'react';

import AdminSidebar, { currentItem } from '@/components/admin/AdminSidebar';
import AdminHeader from '@/components/admin/AdminHeader';

import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet';
import { isAuthRetryableFetchError } from '@supabase/supabase-js';
import { createClient } from '@/lib/supabase/client';
import ActionToast from '@/components/shared/ActionToast';

interface AdminShellProps {
  children: ReactNode;
}

interface AdminProfile {
  fullName: string;
  email: string;
  avatarUrl: string;
}

export default function AdminShell({ children }: AdminShellProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const pathname = usePathname();
  const router = useRouter();
  const [authorized, setAuthorized] = useState(false);
  const [failed, setFailed] = useState(false);
  const [adminProfile, setAdminProfile] = useState<AdminProfile>({ fullName: 'Administrator', email: '', avatarUrl: '' });
  useEffect(() => {
    let active = true;
    const supabase = createClient();
    void (async () => {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();
      // A lost connection is not a sign-out.
      if (userError && isAuthRetryableFetchError(userError)) return setFailed(true);
      if (!user) {
        router.replace('/login');
        return;
      }
      const { data: profile, error: profileError } = await supabase.from('profiles').select('id,full_name,email,avatar_path').eq('id', user.id).maybeSingle();
      if (profileError) return setFailed(true);
      if (!profile) {
        await supabase.auth.signOut();
        router.replace('/login');
        return;
      }
      if (active) {
        setAdminProfile({
          fullName: profile.full_name ?? user.user_metadata.full_name ?? 'Administrator',
          email: profile.email ?? user.email ?? '',
          avatarUrl: profile.avatar_path ? (profile.avatar_path.startsWith('http') ? profile.avatar_path : supabase.storage.from('site-media').getPublicUrl(profile.avatar_path).data.publicUrl) : '',
        });
        setAuthorized(true);
      }
    })();
    return () => {
      active = false;
    };
  }, [router]);

  if (!authorized)
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        {failed ? <p role="alert" className="px-6 text-center text-sm">Admin gagal dimuat. Periksa koneksi internet, lalu muat ulang halaman.</p> : <div role="status" className="flex items-center gap-3 text-sm text-muted-foreground">
          <span className="size-5 animate-spin rounded-full border-2 border-muted border-t-primary" />
          Tunggu ya bro🥱…
        </div>}
      </div>
    );
  return (
      <div className="min-h-screen bg-background text-foreground">
        <ActionToast />
        {/* Desktop Sidebar */}
        <div className="fixed inset-y-0 left-0 z-40 hidden w-64 lg:block">
          <AdminSidebar />
        </div>

        {/* Mobile Sidebar */}
        <Sheet open={sidebarOpen} onOpenChange={setSidebarOpen}>
          <SheetContent side="left" className="w-64 max-w-[80vw] border-0 p-0 shadow-none">
            <SheetTitle className="sr-only">Menu admin</SheetTitle>

            <SheetDescription className="sr-only">Pindah ke halaman admin lain.</SheetDescription>

            <AdminSidebar onNavigate={() => setSidebarOpen(false)} />
          </SheetContent>
        </Sheet>

        {/* Main Area */}
        <div className="flex min-h-screen flex-col lg:pl-64">
          <AdminHeader profile={adminProfile} title={currentItem(pathname)?.title ?? 'Admin'} onMenuClick={() => setSidebarOpen(true)} />

          <main className="flex-1 px-4 py-5 sm:p-6 lg:p-8">
            <div className="mx-auto w-full max-w-7xl">{children}</div>
          </main>
        </div>
      </div>
  );
}
