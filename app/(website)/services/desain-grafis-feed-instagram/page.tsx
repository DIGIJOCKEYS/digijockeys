import { PageIntro } from '@/components/website/sections/ContentSections';
import CTASection from '@/components/website/sections/CTASection';
import ServicePackages from '@/components/website/sections/ServicePackages';
import { T } from '@/components/website/i18n';
import { startingPrice } from '@/lib/service-packages';
import { getServicePrices, getSiteSettings } from '@/lib/supabase/public-data';
import { breadcrumbs, pageMetadata } from '@/lib/seo';

// The lowest price comes from the admin, so a price change also reaches Google.
export async function generateMetadata() {
  const { packages } = await getServicePrices('packages-design');
  return pageMetadata({
    title: 'Jasa Desain Grafis, Logo & Feed Instagram | DigiJockeys',
    description: `Jasa desain banner, poster, logo, dan feed Instagram mulai ${startingPrice(packages)}. Lihat gambaran harga dan waktu, lalu konsultasi lewat WhatsApp.`,
    path: '/services/desain-grafis-feed-instagram',
    keywords: ['jasa desain grafis', 'jasa desain logo', 'jasa desain feed Instagram', 'jasa desain banner', 'jasa desain poster'],
  });
}

export default async function DesignServicePage() {
  const settings = await getSiteSettings();

  return (
    <>
      <PageIntro
        back={{ href: '/services', id: 'Semua layanan', en: 'All services' }}
        title={<T en="Graphic design and Instagram feed">Jasa desain grafis dan feed Instagram</T>}
        text={
          <T en="For businesses, communities and events that need banners, logos or social media content.">
            Untuk usaha, komunitas, dan acara yang butuh banner, logo, atau konten media sosial.
          </T>
        }
      />
      <ServicePackages page="packages-design" path="/services/desain-grafis-feed-instagram" name="Jasa desain grafis dan feed Instagram" number={settings.whatsapp || settings.phone_number} />
      <CTASection secondary="portfolio" />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: breadcrumbs([{ name: 'Layanan', path: '/services' }, { name: 'Jasa desain grafis dan feed Instagram', path: '/services/desain-grafis-feed-instagram' }]) }} />
    </>
  );
}
