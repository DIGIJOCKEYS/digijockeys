import { parseItems, type ContentItem } from '@/lib/site-content';

/** The story of a project (portfolio_projects.details), written in the admin. Name and description stay in their own columns. */
export type ProjectDetails = {
  title_en: string;
  description_en: string;
  type: string;
  type_en: string;
  users: string;
  users_en: string;
  technologies: string[];
  features: ContentItem[];
};

/** Reads the details column. Also the empty form: parseProjectDetails(null). */
export function parseProjectDetails(value: unknown): ProjectDetails {
  const details = (value && typeof value === 'object' ? value : {}) as Record<string, unknown>;
  const text = (key: string) => (typeof details[key] === 'string' ? (details[key] as string).trim() : '');
  return {
    title_en: text('title_en'),
    description_en: text('description_en'),
    type: text('type'),
    type_en: text('type_en'),
    users: text('users'),
    users_en: text('users_en'),
    technologies: Array.isArray(details.technologies) ? details.technologies.filter((item) => typeof item === 'string' && item.trim() !== '') : [],
    features: parseItems(details.features),
  };
}

/** "Sistem Stok Barang" -> "sistem-stok-barang", the project's address. Same rule as supabase/site-content.sql. */
export const toProjectSlug = (name: string) =>
  name
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, 70)
    .replace(/^-+|-+$/g, '') || 'proyek';
