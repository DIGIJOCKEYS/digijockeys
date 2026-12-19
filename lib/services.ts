import type { PackageKey, ServicePackage } from '@/lib/service-packages';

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
