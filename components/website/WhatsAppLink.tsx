'use client';

import type { ComponentProps } from 'react';
import { usePathname } from 'next/navigation';
import { getWhatsAppUrl, pageMessage } from '@/lib/social';

/** Opens WhatsApp with a message that fits the page the visitor is on. Without a number it leads to the contact page. */
export default function WhatsAppLink({ number, ...props }: { number: string | null } & ComponentProps<'a'>) {
  const href = getWhatsAppUrl(number, pageMessage(usePathname()));
  return href ? <a href={href} target="_blank" rel="noreferrer" {...props} /> : <a href="/contact" {...props} />;
}
