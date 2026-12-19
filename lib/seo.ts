import type { Metadata } from 'next';

export const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'https://digijockeys.com').replace(/\/$/, '');
/** The preview shown when a page is shared on WhatsApp, Instagram, X and the like. */
export const shareImage = { url: `${siteUrl}/og.png`, width: 1200, height: 630, alt: 'DigiJockeys: website, desain, dan bantuan akademik' };
/** Search Console: digijockeys.com, then the old digijockeys.vercel.app. */
export const googleVerificationTokens = ['z8HGyPe4-VMrSgaNkRd79FK6jUy12w_uPwL_B-d0WWQ', 'slnqBhkw2UGauEfaS5uK3vlUEoGPbI9RVU05LtA8E2o'];

/** Cuts a description at a word, to the length Google shows. */
export const shorten = (text: string, max = 155) => (text.length <= max ? text : `${text.slice(0, max).replace(/\s+\S*$/, '')}…`);

/** Breadcrumb data for a script tag: Google shows the path instead of the bare address. Starts at the home page. */
export const breadcrumbs = (trail: Array<{ name: string; path: string }>) =>
  JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [{ name: 'Beranda', path: '/' }, ...trail].map(({ name, path }, index) => ({ '@type': 'ListItem', position: index + 1, name, item: new URL(path, siteUrl).toString() })),
  }).replace(/</g, '\\u003c');

export function pageMetadata({
  title,
  description,
  path,
  keywords = [],
  index = true,
}: {
  title: string;
  description: string;
  path: string;
  keywords?: string[];
  /** False keeps the page out of search results. Leave such a page out of app/sitemap.ts too. */
  index?: boolean;
}): Metadata {
  // Titles that already name the brand skip the layout's "%s | DigiJockeys" template (no "| DigiJockeys" twice).
  const hasBrand = title.includes('DigiJockeys');
  const fullTitle = hasBrand ? title : `${title} | DigiJockeys`;
  return {
    title: hasBrand ? { absolute: title } : title,
    description,
    keywords,
    ...(!index && { robots: { index: false, follow: true } }),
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
