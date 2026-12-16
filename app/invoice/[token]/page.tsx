import type { Metadata } from 'next';
import ClosedInvoice from '@/components/invoice/ClosedInvoice';
import SharedInvoiceView from '@/components/invoice/SharedInvoiceView';
import { toContact } from '@/lib/invoices';
import { siteUrl } from '@/lib/seo';
import { getWhatsAppUrl } from '@/lib/social';
import { getClosedReason, getSharedInvoice, getSiteSettings } from '@/lib/supabase/public-data';

// Always read fresh: the link stops working one day after the invoice is paid in full, or when the order is cancelled.
export const instant = false;
export const metadata: Metadata = {
  title: 'Invoice',
  description: 'Lihat dan unduh invoice Anda.',
  robots: { index: false, follow: false, noarchive: true },
  referrer: 'no-referrer', // the address is the key
};

export default async function SharedInvoicePage({ params }: PageProps<'/invoice/[token]'>) {
  const { token } = await params;
  const [shared, settings] = await Promise.all([getSharedInvoice(token), getSiteSettings()]);
  if (!shared) return <ClosedInvoice reason={await getClosedReason(token)} home={siteUrl} whatsapp={getWhatsAppUrl(settings.whatsapp || settings.phone_number)} />;
  const { expires_at, ...invoice } = shared;
  return <SharedInvoiceView invoice={invoice} contact={toContact(settings)} expiresAt={expires_at} />;
}
