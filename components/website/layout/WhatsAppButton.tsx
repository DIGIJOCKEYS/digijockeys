'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { Button } from '@/components/ui/button';
import WhatsAppLink from '@/components/website/WhatsAppLink';
import { useLang } from '@/components/website/i18n';

/** Floating shortcut. Steps aside while another WhatsApp button is on screen, so it never covers one, and is absent on the contact page. */
export default function WhatsAppButton({ number }: { number: string | null }) {
  const pathname = usePathname();
  const { t } = useLang();
  const [covered, setCovered] = useState(false);

  useEffect(() => {
    const seen = new Set<Element>();
    const observer = new IntersectionObserver((entries) => {
      for (const { target, isIntersecting } of entries) if (isIntersecting) seen.add(target); else seen.delete(target);
      setCovered(seen.size > 0);
    });
    document.querySelectorAll('main a[href^="https://wa.me/"]').forEach((link) => observer.observe(link));
    return () => observer.disconnect();
  }, [pathname]);

  if (!number || pathname === '/contact') return null;
  const label = t('Konsultasi via WhatsApp', 'Chat on WhatsApp');
  return <Button render={<WhatsAppLink number={number} aria-label={label} title={label} />} size="icon-lg" className={`fixed bottom-4 right-4 z-40 size-12 rounded-full bg-[#25D366] text-white shadow-xl hover:bg-[#1fbd5b] sm:bottom-5 sm:right-5 sm:size-14 ${covered ? 'invisible opacity-0' : ''}`}>
    <Image src="/icon/whatsapp.svg" alt="" width={30} height={30} className="size-7 sm:size-8" />
  </Button>;
}
