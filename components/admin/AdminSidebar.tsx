'use client';

import { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { LayoutDashboard, BriefcaseBusiness, ChevronDown, FolderKanban, Globe, MessageSquareQuote, Link2, ChartColumn, FileText, ReceiptText, Tags, Wallet, type LucideIcon } from 'lucide-react';

import { cn } from '@/lib/utils';

type Item = { title: string; href: string; icon: LucideIcon };
type Group = { title: string; icon: LucideIcon; items: Item[] };

const dashboard: Item = { title: 'Dasbor', href: '/admin', icon: LayoutDashboard };
const groups: Group[] = [
  {
    title: 'Transaksi',
    icon: Wallet,
    items: [
      { title: 'Invoice', href: '/admin/invoices', icon: ReceiptText },
      { title: 'Keuangan', href: '/admin/finance', icon: Wallet },
    ],
  },
  {
    title: 'Isi Website',
    icon: Globe,
    items: [
      { title: 'Layanan', href: '/admin/services', icon: BriefcaseBusiness },
      { title: 'Harga Paket', href: '/admin/services/prices', icon: Tags },
      { title: 'Portofolio', href: '/admin/portfolio', icon: FolderKanban },
      { title: 'Testimoni', href: '/admin/testimonials', icon: MessageSquareQuote },
      { title: 'Halaman', href: '/admin/pages', icon: FileText },
    ],
  },
  {
    title: 'Link',
    icon: Link2,
    items: [
      { title: 'Analitik Link', href: '/admin/links', icon: ChartColumn },
      { title: 'Kelola Link', href: '/admin/links/manage', icon: Link2 },
    ],
  },
];
const hrefs = groups.flatMap((group) => group.items.map((item) => item.href));

const rowClass = 'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors';
const idleClass = 'text-muted-foreground hover:bg-muted hover:text-foreground';

interface AdminSidebarProps {
  onNavigate?: () => void;
}

export default function AdminSidebar({ onNavigate }: AdminSidebarProps) {
  const pathname = usePathname();
  // What the admin opened or closed by hand. Until then only the group of the current page is open.
  const [toggled, setToggled] = useState<Record<string, boolean>>({});
  // The most specific menu item wins, so /admin/links/manage does not also light up /admin/links.
  const activeHref = pathname === dashboard.href ? pathname : hrefs.filter((href) => pathname === href || pathname.startsWith(`${href}/`)).sort((a, b) => b.length - a.length)[0];

  const link = ({ title, href, icon: Icon }: Item) => (
    <Link key={href} href={href} onClick={onNavigate} aria-current={href === activeHref ? 'page' : undefined} className={cn(rowClass, href === activeHref ? 'bg-primary text-primary-foreground shadow-sm' : idleClass)}>
      <Icon className="size-[18px]" />
      <span>{title}</span>
    </Link>
  );

  return (
    <aside className="flex h-full w-64 flex-col bg-card">
      {/* Brand */}
      <div className="flex h-20 shrink-0 items-center gap-3 border-b border-border px-6">
        <div className="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
          <Image src="/logo.png" alt="" width={40} height={40} className="size-10 rounded-xl object-contain" priority />
        </div>

        <div>
          <h2 className="text-base font-bold tracking-tight">DigiJockeys</h2>
          <p className="text-xs text-muted-foreground">Dasbor Admin</p>
        </div>
      </div>

      {/* Navigation */}
      <nav aria-label="Menu admin" className="flex-1 space-y-1 overflow-y-auto px-3 py-6">
        {link(dashboard)}

        {groups.map(({ title, icon: Icon, items }) => {
          const hasActive = items.some((item) => item.href === activeHref);
          const open = toggled[title] ?? hasActive;

          return (
            <div key={title}>
              <button type="button" aria-expanded={open} onClick={() => setToggled((current) => ({ ...current, [title]: !open }))} className={cn(rowClass, 'w-full outline-none focus-visible:ring-2 focus-visible:ring-ring', idleClass, hasActive && 'text-foreground')}>
                <Icon className="size-[18px]" />
                <span>{title}</span>
                <ChevronDown className={cn('ml-auto size-4 transition-transform', open && 'rotate-180')} />
              </button>
              {open && <div className="ml-5 mt-1 space-y-1 border-l border-border pl-2">{items.map(link)}</div>}
            </div>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="shrink-0 border-t border-border p-4">
        <p className="text-xs text-muted-foreground">Mulai dibangun 15 November 2026</p>
      </div>
    </aside>
  );
}
