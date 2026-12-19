import type { MetadataRoute } from 'next';
import { connection } from 'next/server';
import { siteUrl } from '@/lib/seo';
import { getProjects } from '@/lib/supabase/public-data';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Built per request: a ready-made sitemap kept listing deleted projects until the next deploy.
  await connection();
  const projects = await getProjects();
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
    ...projects.map(({ slug }) => ({ path: `/portfolio/${slug}`, priority: 0.7, changeFrequency: 'monthly' as const })),
    { path: '/testimonials', priority: 0.6, changeFrequency: 'weekly' },
    { path: '/contact', priority: 0.8, changeFrequency: 'monthly' },
    { path: '/links', priority: 0.5, changeFrequency: 'monthly' },
    { path: '/kebijakan-privasi', priority: 0.2, changeFrequency: 'yearly' },
    { path: '/syarat-layanan', priority: 0.2, changeFrequency: 'yearly' },
  ];

  return pages.map(({ path, priority, changeFrequency }) => ({
    url: `${siteUrl}${path}`,
    changeFrequency,
    priority,
  }));
}
