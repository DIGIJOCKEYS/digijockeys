import { parseItems, type ContentItem } from './site-content.ts';

/** What a project can be filtered by on /portfolio. A project may have several. */
export const PROJECT_CATEGORIES = [
  { id: 'Website internal', en: 'Internal website' },
  { id: 'Sistem operasional', en: 'Operations system' },
  { id: 'Pemerintahan', en: 'Government' },
  { id: 'Dashboard', en: 'Dashboard' },
  { id: 'Aplikasi bisnis', en: 'Business app' },
] as const;

const textFields = ['title_en', 'description_en', 'type', 'type_en', 'users', 'users_en', 'problem', 'problem_en', 'solution', 'solution_en', 'role', 'role_en', 'duration', 'duration_en', 'result', 'result_en'] as const;

/** The story of a project (portfolio_projects.details), written in the admin. Name and description stay in their own columns. */
export type ProjectDetails = Record<(typeof textFields)[number], string> & {
  categories: string[];
  technologies: string[];
  features: ContentItem[];
  /** Safe numbers and facts beside the story, for example "Peran pengguna: 3". */
  facts: ContentItem[];
  /** Shows that technical details are only shared in private. */
  confidential: boolean;
};

/** Reads the details column. Also the empty form: parseProjectDetails(null). */
export function parseProjectDetails(value: unknown): ProjectDetails {
  const details = (value && typeof value === 'object' ? value : {}) as Record<string, unknown>;
  const list = (key: string) => (Array.isArray(details[key]) ? details[key].filter((item): item is string => typeof item === 'string' && item.trim() !== '') : []);
  const texts = Object.fromEntries(textFields.map((key) => [key, typeof details[key] === 'string' ? details[key].trim() : ''])) as Record<(typeof textFields)[number], string>;
  return {
    ...texts,
    categories: list('categories').filter((name) => PROJECT_CATEGORIES.some(({ id }) => id === name)),
    technologies: list('technologies'),
    features: parseItems(details.features),
    facts: parseItems(details.facts),
    confidential: details.confidential === true,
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
