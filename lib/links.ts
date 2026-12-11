import { getWhatsAppUrl } from '@/lib/social';

/** One link on /links. `key` is what analytics stores, so it never changes after the link is created. */
export type HubLink = {
  id: string;
  key: string;
  label: string;
  detail_id: string | null;
  detail_en: string | null;
  url: string;
  icon: string;
  sort_order: number;
  is_active: boolean;
};

/** Icons the admin can pick. Brand icons are files in /public/icon; the rest are drawn by lucide in LinkIcon. */
export const LINK_ICONS = [
  { value: 'whatsapp', label: 'WhatsApp', file: '/icon/whatsapp.svg' },
  { value: 'instagram', label: 'Instagram', file: '/icon/instagram.svg' },
  { value: 'youtube', label: 'YouTube', file: '/icon/youtube.svg' },
  { value: 'tiktok', label: 'TikTok', file: '/icon/tiktok.svg' },
  { value: 'facebook', label: 'Facebook', file: '/icon/facebook.svg' },
  { value: 'x', label: 'X (Twitter)', file: '/icon/x.svg' },
  { value: 'linkedin', label: 'LinkedIn', file: '/icon/linkedin.svg' },
  { value: 'telegram', label: 'Telegram', file: '/icon/telegram.svg' },
  { value: 'email', label: 'Email', file: '/icon/email.svg' },
  { value: 'globe', label: 'Website', file: null },
  { value: 'shop', label: 'Toko / Shop', file: null },
  { value: 'phone', label: 'Telepon / Phone', file: null },
  { value: 'location', label: 'Lokasi / Location', file: null },
  { value: 'file', label: 'Dokumen / Document', file: null },
  { value: 'calendar', label: 'Jadwal / Booking', file: null },
  { value: 'link', label: 'Link lain / Other', file: null },
] as const;

/** Shown when the hub_links table is missing or empty, so /links is never blank. */
export const fallbackLinks: HubLink[] = [
  { key: 'whatsapp', label: 'WhatsApp', detail_id: 'Chat langsung dengan admin', detail_en: 'Chat with our admin', url: getWhatsAppUrl('6282241826598') as string, icon: 'whatsapp' },
  { key: 'instagram', label: 'Instagram', detail_id: '@digijockeys', detail_en: '@digijockeys', url: 'https://www.instagram.com/digijockeys/', icon: 'instagram' },
  { key: 'youtube', label: 'YouTube', detail_id: '@digijockeys', detail_en: '@digijockeys', url: 'https://www.youtube.com/@digijockeys', icon: 'youtube' },
  { key: 'email', label: 'Email', detail_id: 'digijockeys@gmail.com', detail_en: 'digijockeys@gmail.com', url: 'mailto:digijockeys@gmail.com', icon: 'email' },
  { key: 'website', label: 'Website', detail_id: 'digijockeys.vercel.app', detail_en: 'digijockeys.vercel.app', url: 'https://digijockeys.vercel.app/', icon: 'globe' },
].map((link, index) => ({ ...link, id: link.key, sort_order: (index + 1) * 10, is_active: true }));

/** Same rule as the database check: web, mail and phone links only. */
export const isAllowedLinkUrl = (url: string) => /^(https?:\/\/|mailto:|tel:)/i.test(url.trim()) && url.trim().length <= 500;

/** "Shopee Store!" -> "shopee-store" */
export const toLinkKey = (text: string) =>
  text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
