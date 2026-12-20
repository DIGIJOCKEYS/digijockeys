import type { PackageKey, ServicePackage } from './service-packages.ts';

/** The three groups on the home page, /services and the footer, in this order. Saved by name in services.category. */
export const SERVICE_CATEGORIES = [
  { name: 'Digital & teknologi', en: 'Digital & technology' },
  { name: 'Visual & konten', en: 'Visual & content' },
  { name: 'Riset & penulisan', en: 'Research & writing' },
] as const;

/** What every service card answers, saved in services.details. An empty answer is left out. */
export type ServiceDetails = { audience: string; problem: string; output: string; duration: string };

/** Reads the details column. Also the empty form: parseServiceDetails(null). */
export function parseServiceDetails(value: unknown): ServiceDetails {
  const details = (value && typeof value === 'object' ? value : {}) as Record<string, unknown>;
  const text = (key: string) => (typeof details[key] === 'string' ? details[key].trim() : '');
  return { audience: text('audience'), problem: text('problem'), output: text('output'), duration: text('duration') };
}

/** Services per category in the order above; an unknown category comes last under its own name, so no service disappears. */
export function groupServices<Service extends { category: string }>(services: Service[]) {
  const names = [...new Set([...SERVICE_CATEGORIES.map(({ name }) => name as string), ...services.map(({ category }) => category)])];
  return names
    .map((name) => ({ name, en: SERVICE_CATEGORIES.find((category) => category.name === name)?.en ?? name, services: services.filter(({ category }) => category === name) }))
    .filter((group) => group.services.length);
}

type ServicePage = {
  /** Matches the service name from the database. */
  name: RegExp;
  page: string;
  prices: PackageKey;
  /** The packages that belong to this service when its page sells more than one. */
  packages?: RegExp;
};

const pages: ServicePage[] = [
  { name: /website/i, page: '/services/pembuatan-website', prices: 'packages-website' },
  { name: /sistem|aplikasi/i, page: '/services/pembuatan-website', prices: 'packages-website', packages: /sistem/i },
  { name: /bimbingan skripsi/i, page: '/services/bimbingan-skripsi-olah-data', prices: 'packages-thesis', packages: /bimbingan/i },
  { name: /olah data/i, page: '/services/bimbingan-skripsi-olah-data', prices: 'packages-thesis', packages: /olah data/i },
  { name: /\bcv\b/i, page: '/services/pembuatan-cv-ats', prices: 'packages-cv' },
  { name: /\bppt\b/i, page: '/services/pembuatan-ppt', prices: 'packages-ppt' },
  { name: /desain feed/i, page: '/services/desain-grafis-feed-instagram', prices: 'packages-design', packages: /feed/i },
  { name: /desain grafis/i, page: '/services/desain-grafis-feed-instagram', prices: 'packages-design', packages: /banner|poster|logo/i },
];

/** The page and price list of a service from the database, matched on its name. Null when it has none yet. */
export const getServicePage = (name: string) => pages.find((page) => page.name.test(name)) ?? null;

/** Only this service's own packages, so a service never shows another one's price. */
export const servicePackages = ({ packages: own }: ServicePage, packages: ServicePackage[]) => (own ? packages.filter(({ name }) => own.test(name)) : packages);
