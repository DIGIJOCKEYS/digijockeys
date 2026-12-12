import type { Metadata } from 'next';

export const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'https://digijockeys.com').replace(/\/$/, '');
/** The preview shown when a page is shared on WhatsApp, Instagram, X and the like. */
export const shareImage = { url: `${siteUrl}/og.png`, width: 1200, height: 630, alt: 'DigiJockeys: website, desain, dan bantuan akademik' };
/** Search Console: digijockeys.com, then the old digijockeys.vercel.app. */
export const googleVerificationTokens = ['z8HGyPe4-VMrSgaNkRd79FK6jUy12w_uPwL_B-d0WWQ', 'slnqBhkw2UGauEfaS5uK3vlUEoGPbI9RVU05LtA8E2o'];

export function pageMetadata({
  title,
  description,
  path,
  keywords = [],
}: {
  title: string;
  description: string;
  path: string;
  keywords?: string[];
}): Metadata {
  // Titles that already name the brand skip the layout's "%s | DigiJockeys" template (no "| DigiJockeys" twice).
  const hasBrand = title.includes('DigiJockeys');
  const fullTitle = hasBrand ? title : `${title} | DigiJockeys`;
  return {
    title: hasBrand ? { absolute: title } : title,
    description,
    keywords,
    alternates: { canonical: new URL(path, siteUrl).toString() },
    openGraph: {
      type: 'website',
      locale: 'id_ID',
      alternateLocale: ['en_US'],
      siteName: 'DigiJockeys',
      title: fullTitle,
      description,
      url: new URL(path, siteUrl).toString(),
      images: [shareImage],
    },
    twitter: {
      card: 'summary_large_image',
      title: fullTitle,
      description,
      images: [shareImage.url],
    },
  };
}
