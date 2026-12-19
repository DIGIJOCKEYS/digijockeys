const defaultWhatsAppMessage = 'Halo Admin Digijockeys👋';

/** "0822-4182-6598", "+62 822…" or "62822…" -> "62822…" */
export function internationalNumber(number: string | null | undefined) {
  const digits = number?.replace(/\D/g, '');
  if (!digits) return null;
  return digits.startsWith('0') ? `62${digits.slice(1)}` : digits;
}

/** A wa.me link with the greeting filled in. */
export function getWhatsAppUrl(number: string | null | undefined, message = defaultWhatsAppMessage) {
  const normalized = internationalNumber(number);
  return normalized && `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
}

const topics: Record<string, string> = {
  '/services/pembuatan-website': 'pembuatan website',
  '/services/bimbingan-skripsi-olah-data': 'bimbingan skripsi atau olah data',
  '/services/pembuatan-cv-ats': 'pembuatan CV ATS',
  '/services/pembuatan-ppt': 'pembuatan PPT',
  '/services/desain-grafis-feed-instagram': 'desain',
};

/** The first WhatsApp message for a page of the website. */
export function pageMessage(pathname: string) {
  if (pathname.startsWith('/portfolio')) return `${defaultWhatsAppMessage}, saya sudah melihat portofolio Anda dan ingin konsultasi.`;
  return `${defaultWhatsAppMessage}, saya ingin konsultasi${topics[pathname] ? ` ${topics[pathname]}` : ''}.`;
}

/** The Instagram username from "@name", "name" or any instagram.com profile URL. */
function instagramName(value: string | null | undefined) {
  const name = value?.trim().replace(/[?#].*$/, '').replace(/\/+$/, '').split('/').pop()?.replace(/^@/, '');
  return name || null;
}

export function getInstagramUrl(value: string | null | undefined) {
  const name = instagramName(value);
  return name ? `https://www.instagram.com/${name}/` : null;
}

export function getInstagramHandle(value: string | null | undefined) {
  const name = instagramName(value);
  return name ? `@${name}` : null;
}

/** "6282241826598" -> "0822-4182-6598", the way people here read a phone number. */
export function formatLocalNumber(number: string | null | undefined) {
  return internationalNumber(number)?.replace(/^62/, '0').replace(/\d{4}(?=\d{2})/g, '$&-') ?? null;
}
