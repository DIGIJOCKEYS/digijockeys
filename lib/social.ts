const greeting = 'Halo DigiJockeys 👋';

/** "0822-4182-6598", "+62 822…" or "62822…" -> "62822…" */
export function internationalNumber(number: string | null | undefined) {
  const digits = number?.replace(/\D/g, '');
  if (!digits) return null;
  return digits.startsWith('0') ? `62${digits.slice(1)}` : digits;
}

/** A wa.me link with the greeting filled in. */
export function getWhatsAppUrl(number: string | null | undefined, message = greeting) {
  const normalized = internationalNumber(number);
  return normalized && `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
}

// What each page is about, and the two lines a visitor fills in so the first reply can already be useful.
const deadline = 'Dibutuhkan tanggal:';
const topics: Record<string, [topic: string, ...lines: string[]]> = {
  '/services/pembuatan-website': ['pembuatan website', 'Untuk usaha/instansi:', 'Target selesai:'],
  '/services/bimbingan-skripsi-olah-data': ['skripsi atau olah data', 'Jurusan dan topik:', 'Yang perlu dibantu:'],
  '/services/pembuatan-cv-ats': ['pembuatan CV ATS', 'Posisi yang dilamar:', deadline],
  '/services/pembuatan-ppt': ['pembuatan PPT', 'Untuk acara dan jumlah slide:', deadline],
  '/services/desain-grafis-feed-instagram': ['desain', 'Jenis desain dan jumlahnya:', deadline],
};

const compose = (opening: string, lines: string[]) => [`${greeting} ${opening}`, '', ...lines].join('\n');

/** The first WhatsApp message for a page of the website. `item` names the price package it is about. */
export function pageMessage(pathname: string, item?: string) {
  if (pathname.startsWith('/portfolio')) return compose('Saya sudah melihat portofolionya dan ingin membuat yang serupa.', ['Kebutuhan saya:', deadline]);
  const [topic, ...lines] = topics[pathname] ?? [];
  if (topic) return compose(`Saya ingin konsultasi ${topic}${item ? `, paket ${item}` : ''}.`, lines);
  return compose('Saya ingin konsultasi.', ['Layanan yang dibutuhkan:', deadline]);
}

/** The first WhatsApp message about a service that has no page of its own. */
export const serviceMessage = (name: string) => compose(`Saya ingin konsultasi ${name}.`, ['Kebutuhan saya:', deadline]);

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
