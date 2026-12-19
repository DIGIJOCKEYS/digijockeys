import type { MetadataRoute } from 'next';
import { siteUrl } from '@/lib/seo';

export default function sitemap(): MetadataRoute.Sitemap {
  // Only pages worth finding in Google. Each project, /links, the legal pages and /ulasan carry `noindex`.
  const pages: Array<{ path: string; priority: number; changeFrequency: MetadataRoute.Sitemap[number]['changeFrequency'] }> = [
    { path: '/', priority: 1, changeFrequency: 'weekly' },
    { path: '/about', priority: 0.7, changeFrequency: 'monthly' },
    { path: '/services', priority: 0.9, changeFrequency: 'weekly' },
    { path: '/services/pembuatan-website', priority: 0.9, changeFrequency: 'monthly' },
    { path: '/services/bimbingan-skripsi-olah-data', priority: 0.9, changeFrequency: 'monthly' },
    { path: '/services/pembuatan-cv-ats', priority: 0.9, changeFrequency: 'monthly' },
    { path: '/services/pembuatan-ppt', priority: 0.9, changeFrequency: 'monthly' },
    { path: '/services/desain-grafis-feed-instagram', priority: 0.9, changeFrequency: 'monthly' },
    { path: '/portfolio', priority: 0.8, changeFrequency: 'weekly' },
    { path: '/testimonials', priority: 0.6, changeFrequency: 'weekly' },
    { path: '/contact', priority: 0.8, changeFrequency: 'monthly' },
  ];

  return pages.map(({ path, priority, changeFrequency }) => ({
    url: `${siteUrl}${path}`,
    changeFrequency,
    priority,
  }));
}
