'use client';

import { T } from '@/components/website/i18n';

export default function SkipLink() {
  return (
    <a
      href="#main-content"
      className="sr-only fixed left-4 top-4 z-[100] rounded-lg bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground focus:not-sr-only"
    >
      <T en="Skip to main content">Lewati ke konten utama</T>
    </a>
  );
}
