import { defaultNotes, defaultPackages } from '@/lib/price-defaults';
import { parseItems, type ContentItem } from '@/lib/site-content';

/** One price card on a service page. Empty English falls back to Indonesian. */
export type ServicePackage = {
  name: string;
  name_en: string;
  text: string;
  text_en: string;
  /** Starting price in rupiah. */
  price: number;
  /** Shown after the price, e.g. "per sesi". */
  unit: string;
  unit_en: string;
  facts: Array<{ label: string; label_en: string; value: string; value_en: string }>;
  /** What the client gets, shown with check marks. Who the package is for goes in `text`. */
  examples: string[];
  examples_en: string[];
};

/** What a service page shows about prices: the cards, then short notes under them. */
export type ServicePrices = { packages: ServicePackage[]; notes: ContentItem[] };

export type PackageKey = 'packages-website' | 'packages-thesis' | 'packages-cv' | 'packages-ppt' | 'packages-design';

export const MAX_PRICE = 1_000_000_000;

const toText = (value: unknown) => (typeof value === 'string' ? value.trim() : '');
const toList = (value: unknown) => (Array.isArray(value) ? value.map(toText).filter(Boolean) : []);

/** Reads packages from a jsonb column; anything without a name or a valid price is dropped. */
function parsePackages(value: unknown): ServicePackage[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => ({
      name: toText(item?.name),
      name_en: toText(item?.name_en),
      text: toText(item?.text),
      text_en: toText(item?.text_en),
      price: Number(item?.price),
      unit: toText(item?.unit),
      unit_en: toText(item?.unit_en),
      facts: (Array.isArray(item?.facts) ? (item.facts as Array<Record<string, unknown> | null>) : [])
        .map((fact) => ({ label: toText(fact?.label), label_en: toText(fact?.label_en), value: toText(fact?.value), value_en: toText(fact?.value_en) }))
        .filter((fact) => fact.label && fact.value),
      examples: toList(item?.examples),
      examples_en: toList(item?.examples_en),
    }))
    .filter((item) => item.name && Number.isInteger(item.price) && item.price > 0 && item.price <= MAX_PRICE);
}

const format = (value: number, locale: string) => new Intl.NumberFormat(locale, { maximumFractionDigits: 3 }).format(value);

/** 750000 -> "Rp750 ribu" / "Rp750,000"; 1500000 -> "Rp1,5 juta" / "Rp1.5 million". Amounts that do not shorten exactly are written in full. */
export function formatPrice(price: number) {
  if (price >= 1_000_000 && price % 1_000 === 0) return { id: `Rp${format(price / 1_000_000, 'id-ID')} juta`, en: `Rp${format(price / 1_000_000, 'en-US')} million` };
  const id = price >= 1_000 && price % 1_000 === 0 ? `${format(price / 1_000, 'id-ID')} ribu` : format(price, 'id-ID');
  return { id: `Rp${id}`, en: `Rp${format(price, 'en-US')}` };
}

/** "Mulai Rp10 ribu per slide" for lists of services. Null without packages. */
export function fromPrice(packages: ServicePackage[]) {
  if (!packages.length) return null;
  const { price, unit, unit_en } = packages.reduce((low, item) => (item.price < low.price ? item : low));
  const amount = formatPrice(price);
  return { id: ['Mulai', amount.id, unit].filter(Boolean).join(' '), en: ['From', amount.en, unit_en || unit].filter(Boolean).join(' ') };
}

/** The cheapest package for titles and descriptions: "Rp10 ribu per slide". */
export function startingPrice(packages: ServicePackage[]) {
  const cheapest = packages.reduce((low, item) => (item.price < low.price ? item : low));
  return `${formatPrice(cheapest.price).id}${cheapest.unit ? ` ${cheapest.unit}` : ''}`;
}

/** Shown until a service's prices are saved in /admin/services/prices. */
export const defaultPrices = (key: PackageKey): ServicePrices => ({ packages: defaultPackages[key], notes: defaultNotes[key] });

/** Reads the saved prices: { packages, notes }, or only the packages as saved before notes could be edited. Null without a valid package. */
export function parsePrices(value: unknown, defaults: ServicePrices): ServicePrices | null {
  const saved = (Array.isArray(value) ? { packages: value } : value) as Partial<Record<keyof ServicePrices, unknown>> | null | undefined;
  const packages = parsePackages(saved?.packages);
  if (!packages.length) return null;
  return { packages, notes: saved?.notes === undefined ? defaults.notes : parseItems(saved.notes) };
}
