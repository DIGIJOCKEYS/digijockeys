import { siteUrl } from './seo.ts';

/** "Jasa Desain Grafis" -> "jasa-desain-grafis": how a link to the review form names a service. */
export const serviceSlug = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** The address of the review form, with the service already chosen when it is known. */
export const reviewPath = (service?: string | null) => `/ulasan${service ? `?layanan=${serviceSlug(service)}` : ''}`;

/** What the admin sends to a client on WhatsApp. Always the public address: a client cannot open localhost. */
export const reviewRequest = (service?: string | null) =>
  [
    'Halo, terima kasih sudah memakai layanan DigiJockeys.',
    '',
    'Boleh minta waktunya sebentar untuk menulis ulasan? Cukup isi nama, bintang, dan cerita singkat di sini:',
    `${siteUrl}${reviewPath(service)}`,
  ].join('\n');

export type ReviewInput = { name: string; service: string; rating: number; text: string };

/** What still has to be filled in, as [Indonesian, English] per field. The database checks the lengths again. */
export function reviewErrors({ name, service, rating, text }: ReviewInput) {
  const errors: Partial<Record<keyof ReviewInput, [string, string]>> = {};
  if (!name.trim()) errors.name = ['Isi nama Anda.', 'Enter your name.'];
  if (!service) errors.service = ['Pilih layanan yang Anda pakai.', 'Choose the service you used.'];
  if (rating < 1 || rating > 5) errors.rating = ['Pilih jumlah bintangnya.', 'Choose a star rating.'];
  if (text.trim().length < 5) errors.text = ['Tulis ulasan minimal 5 huruf.', 'Write at least 5 characters.'];
  return errors;
}
