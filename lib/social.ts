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
