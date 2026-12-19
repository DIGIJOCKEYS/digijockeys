'use client';

import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { BriefcaseBusiness, ChartColumn, FileText, FolderKanban, House, LayoutDashboard, Link2, MessageSquareQuote, ReceiptText, Settings, Tags, UserRound, Wallet, type LucideIcon } from 'lucide-react';

import { cn } from '@/lib/utils';

type Item = { title: string; href: string; icon: LucideIcon };

// Every page is in sight: one click to anything, nothing to fold open first.
const groups: Array<{ title: string | null; items: Item[] }> = [
  { title: null, items: [{ title: 'Dasbor', href: '/admin', icon: LayoutDashboard }] },
  {
    title: 'Transaksi',
    items: [
      { title: 'Invoice', href: '/admin/invoices', icon: ReceiptText },
      { title: 'Keuangan', href: '/admin/finance', icon: Wallet },
    ],
  },
  {
    title: 'Isi website',
    items: [
      { title: 'Hero beranda', href: '/admin/home', icon: House },
      { title: 'Layanan', href: '/admin/services', icon: BriefcaseBusiness },
      { title: 'Harga paket', href: '/admin/services/prices', icon: Tags },
      { title: 'Portofolio', href: '/admin/portfolio', icon: FolderKanban },
      { title: 'Testimoni', href: '/admin/testimonials', icon: MessageSquareQuote },
      { title: 'FAQ dan kebijakan', href: '/admin/pages', icon: FileText },
    ],
  },
  {
    title: 'Halaman link',
    items: [
      { title: 'Kelola link', href: '/admin/links/manage', icon: Link2 },
      { title: 'Analitik link', href: '/admin/links', icon: ChartColumn },
    ],
  },
  {
    title: 'Pengaturan',
    items: [
      { title: 'Kontak dan SEO', href: '/admin/settings', icon: Settings },
      { title: 'Profil saya', href: '/admin/profile', icon: UserRound },
    ],
  },
];
const items = groups.flatMap((group) => group.items);

/** The menu item of an address. The most specific one wins, so /admin/links/manage does not also light up /admin/links. */
export const currentItem = (pathname: string) =>
  items.filter(({ href }) => pathname === href || (href !== '/admin' && pathname.startsWith(`${href}/`))).sort((a, b) => b.href.length - a.href.length)[0];

interface AdminSidebarProps {
  onNavigate?: () => void;
}

export default function AdminSidebar({ onNavigate }: AdminSidebarProps) {
  const active = currentItem(usePathname());

  return (
    <aside className="flex h-full w-64 flex-col border-r border-border bg-card">
      <div className="flex h-16 shrink-0 items-center gap-3 px-5">
        <Image src="/logo.png" alt="" width={36} height={36} className="size-9 rounded-lg" priority />
        <div>
          <p className="text-[15px] font-bold leading-tight tracking-tight">DigiJockeys</p>
          <p className="text-xs text-muted-foreground">Admin</p>
        </div>
      </div>

      <nav aria-label="Menu admin" className="flex-1 space-y-4 overflow-y-auto px-3 pb-4 pt-2">
        {groups.map((group) => (
          <div key={group.title ?? 'utama'}>
            {group.title && <p id={`menu-${group.title}`} className="px-3 pb-1 text-xs font-medium text-muted-foreground">{group.title}</p>}
            <ul aria-labelledby={group.title ? `menu-${group.title}` : undefined} className="space-y-0.5">
              {group.items.map((item) => {
                const { title, href, icon: Icon } = item;
                const current = item === active;
                return (
                  <li key={href}>
                    <Link href={href} onClick={onNavigate} aria-current={current ? 'page' : undefined} className={cn('flex min-h-9 items-center gap-3 rounded-lg px-3 text-sm transition-colors max-lg:min-h-11', current ? 'bg-primary font-semibold text-primary-foreground' : 'font-medium text-foreground/75 hover:bg-muted hover:text-foreground')}>
                      <Icon className="size-[18px] shrink-0" aria-hidden="true" />
                      {title}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <p className="shrink-0 border-t border-border px-6 py-3 text-xs text-muted-foreground">Mulai dibangun 15 November 2026</p>
    </aside>
  );
}
