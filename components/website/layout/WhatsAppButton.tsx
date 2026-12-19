'use client';

import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { Button } from '@/components/ui/button';
import WhatsAppLink from '@/components/website/WhatsAppLink';
import { useLang } from '@/components/website/i18n';

/** Floating shortcut. Smaller on phones so it covers less text, and absent on the contact page, which is all contact buttons. */
export default function WhatsAppButton({ number }: { number: string | null }) {
  const pathname = usePathname();
  const { t } = useLang();
  if (!number || pathname === '/contact') return null;
  return <Button render={<WhatsAppLink number={number} aria-label={t('Konsultasi via WhatsApp', 'Chat on WhatsApp')} />} size="icon-lg" className="fixed bottom-4 right-4 z-40 size-12 rounded-full bg-[#25D366] text-white shadow-xl hover:bg-[#1fbd5b] sm:bottom-5 sm:right-5 sm:size-14">
    <Image src="/icon/whatsapp.svg" alt="" width={30} height={30} className="size-7 sm:size-8" />
  </Button>;
}
