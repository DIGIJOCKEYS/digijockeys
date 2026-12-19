'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';

const tabs = [
  { href: '/admin/testimonials/reviews', label: 'Ulasan' },
  { href: '/admin/testimonials/proofs', label: 'Bukti pengerjaan' },
];

export default function TestimonialTabs() {
  const pathname = usePathname();
  return (
    <nav aria-label="Bagian testimoni" className="flex gap-6 border-b border-border">
      {tabs.map(({ href, label }) => (
        <Link key={href} href={href} aria-current={pathname === href ? 'page' : undefined} className={cn('-mb-px border-b-2 px-0.5 py-2.5 text-sm font-medium transition-colors', pathname === href ? 'border-foreground text-foreground' : 'border-transparent text-muted-foreground hover:text-foreground')}>{label}</Link>
      ))}
    </nav>
  );
}
