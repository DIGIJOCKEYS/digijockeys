import { defaultHero, parseHero } from '@/lib/home-hero';
import { createClient as createSupabaseClient } from '@supabase/supabase-js';
import { cacheLife } from 'next/cache';
import { parseProjectDetails } from '@/lib/projects';
import { defaultPrices, fromPrice, parsePrices, type PackageKey } from '@/lib/service-packages';
import { serviceSlug } from '@/lib/reviews';
import { getServicePage, groupServices, parseServiceDetails, servicePackages } from '@/lib/services';
import { defaultContent, defaultContentDate, parseItems, type ContentKey } from '@/lib/site-content';
import type { ClosedReason } from '@/components/invoice/ClosedInvoice';
import type { SharedInvoice } from '@/lib/invoices';
import { fallbackLinks, isAllowedLinkUrl, type HubLink } from '@/lib/links';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

const publicDb = url && key
  ? createSupabaseClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
  : null;

export type SiteSettings = {
  business_name: string;
  tagline: string | null;
  description: string | null;
  logo_path: string | null;
  email: string | null;
  phone_number: string | null;
  whatsapp: string | null;
  instagram: string | null;
  meta_title: string | null;
  meta_description: string | null;
  keywords: string[];
};

const defaultSettings: SiteSettings = {
  business_name: 'DigiJockeys', tagline: null, description: null, logo_path: '/logo.png',
  email: 'digijockeys@gmail.com', phone_number: '082241826598', whatsapp: '6282241826598', instagram: 'https://www.instagram.com/digijockeys/',
  meta_title: null, meta_description: null, keywords: [],
};

export { extractServiceName } from './client-utils';

function mediaUrl(path: string | null) {
  if (!path) return null;
  if (/^(https?:)?\/\//i.test(path) || path.startsWith('/')) return path;
  return publicDb?.storage.from('site-media').getPublicUrl(path).data.publicUrl ?? path;
}

export async function getSiteSettings(): Promise<SiteSettings> {
  'use cache';
  cacheLife('content');
  if (!publicDb) return defaultSettings;
  const { data } = await publicDb.from('site_settings').select('business_name,tagline,description,logo_path,email,phone_number,whatsapp,instagram,meta_title,meta_description,keywords').eq('id', 1).maybeSingle();
  const settings = {
    ...defaultSettings,
    ...(data ?? {}),
    email: data?.email || defaultSettings.email,
    phone_number: data?.phone_number || defaultSettings.phone_number,
    whatsapp: data?.whatsapp || defaultSettings.whatsapp,
    instagram: data?.instagram || defaultSettings.instagram,
  };
  return { ...settings, logo_path: mediaUrl(settings.logo_path) };
}

export async function getServices() {
  'use cache';
  cacheLife('content');
  if (!publicDb) return [];
  const { data } = await publicDb.from('services').select('id,name,category,description,cover_image,details').eq('status', 'active').order('created_at');
  return (data ?? []).map((service) => ({ ...service, details: parseServiceDetails(service.details), cover_image: mediaUrl(service.cover_image) }));
}

/** Every active service per category with its address and lowest price: the one list behind the home page, /services and the footer. */
export async function getServiceGroups() {
  const services = await Promise.all(
    (await getServices()).map(async (service) => {
      const page = getServicePage(service.name);
      const anchor = serviceSlug(service.name);
      return {
        ...service,
        label: service.name.replace(/^jasa\s+/i, ''),
        anchor,
        page: page?.page ?? null,
        href: page?.page ?? `/services#${anchor}`,
        from: page && fromPrice(servicePackages(page, (await getServicePrices(page.prices)).packages)),
      };
    })
  );
  return groupServices(services);
}
export type ServiceGroup = Awaited<ReturnType<typeof getServiceGroups>>[number];

export async function getProjects() {
  'use cache';
  cacheLife('content');
  if (!publicDb) return [];
  const { data } = await publicDb.from('portfolio_projects').select('id,project_name,category,description,cover_image,project_url,slug,details,portfolio_images(id,image_path,alt_text,sort_order)').eq('status', 'published').order('created_at', { ascending: false });
  return (data ?? []).map((project) => ({
    ...project,
    // A project added before addresses existed is reachable by its id.
    slug: (project.slug as string | null) ?? project.id,
    details: parseProjectDetails(project.details),
    cover_image: mediaUrl(project.cover_image),
    portfolio_images: [...(project.portfolio_images ?? [])]
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((image) => ({ ...image, image_path: mediaUrl(image.image_path) ?? image.image_path })),
  }));
}

export async function getTestimonials() {
  'use cache';
  cacheLife('content');
  if (!publicDb) return [];
  const { data } = await publicDb.from('testimonials').select('id,customer_name,service_id,rating,description,created_at,services(name)').eq('status', 'published').order('created_at', { ascending: false });
  return data ?? [];
}

export async function getProofs() {
  'use cache';
  cacheLife('content');
  if (!publicDb) return [];
  const { data } = await publicDb.from('customer_proofs').select('id,image_path,description,proof_date,services(name)').eq('status', 'published').order('proof_date', { ascending: false });
  return (data ?? []).map((proof) => ({ ...proof, image_path: mediaUrl(proof.image_path) ?? proof.image_path }));
}

/** The FAQ, privacy or terms text saved in the admin, else the built-in one. */
export async function getSiteContent(key: ContentKey) {
  'use cache';
  cacheLife('content');
  const { data } = publicDb ? await publicDb.from('site_content').select('items,updated_at').eq('key', key).maybeSingle() : { data: null };
  const items = parseItems(data?.items);
  return data && items.length ? { items, updatedAt: data.updated_at as string } : { items: defaultContent[key], updatedAt: defaultContentDate };
}

/** The first screen of the home page saved in the admin, else the built-in one. */
export async function getHomeHero() {
  'use cache';
  cacheLife('content');
  const { data } = publicDb ? await publicDb.from('site_content').select('items').eq('key', 'home').maybeSingle() : { data: null };
  return parseHero(data?.items) ?? defaultHero;
}

/** A service's price cards and notes saved in the admin, else the built-in ones. */
export async function getServicePrices(key: PackageKey) {
  'use cache';
  cacheLife('content');
  const { data } = publicDb ? await publicDb.from('site_content').select('items').eq('key', key).maybeSingle() : { data: null };
  const defaults = defaultPrices(key);
  return parsePrices(data?.items, defaults) ?? defaults;
}

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

/** The invoice behind a client's link. Null when the link is wrong or has expired. Never cached. */
export async function getSharedInvoice(token: string): Promise<(SharedInvoice & { expires_at: string | null }) | null> {
  if (!publicDb || !UUID.test(token)) return null;
  const { data, error } = await publicDb.rpc('shared_invoice', { p_token: token });
  if (error) throw new Error(`The invoice could not be read: ${error.message}`);
  return data;
}

/** Why a link shows no invoice. */
export async function getClosedReason(token: string): Promise<ClosedReason> {
  if (!publicDb || !UUID.test(token)) return 'not_found';
  const { data, error } = await publicDb.rpc('closed_invoice_reason', { p_token: token });
  if (error) console.error('The reason of a closed invoice link could not be read:', error.message);
  return data ?? 'not_found';
}

/** Active links for /links, in the admin's order. Falls back to the built-in list if the table is missing or empty. */
export async function getHubLinks(): Promise<HubLink[]> {
  'use cache';
  cacheLife('content');
  if (!publicDb) return fallbackLinks;
  const { data, error } = await publicDb
    .from('hub_links')
    .select('id,key,label,detail_id,detail_en,url,icon,sort_order,is_active')
    .eq('is_active', true)
    .order('sort_order')
    .order('created_at');
  if (error || !data?.length) return fallbackLinks;
  // The database already rejects other schemes; checked again because this is what the public page links to.
  return data.filter((link) => isAllowedLinkUrl(link.url));
}
