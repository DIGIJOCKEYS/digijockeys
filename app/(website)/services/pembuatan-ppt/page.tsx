import { PageIntro } from '@/components/website/sections/ContentSections';
import CTASection from '@/components/website/sections/CTASection';
import ServicePackages from '@/components/website/sections/ServicePackages';
import { T } from '@/components/website/i18n';
import { startingPrice } from '@/lib/service-packages';
import { getServicePrices, getSiteSettings } from '@/lib/supabase/public-data';
import { breadcrumbs, pageMetadata } from '@/lib/seo';

// The lowest price comes from the admin, so a price change also reaches Google.
export async function generateMetadata() {
  const { packages } = await getServicePrices('packages-ppt');
  return pageMetadata({
    title: 'Jasa Pembuatan PPT Sidang, Sempro & Bisnis | DigiJockeys',
    description: `Jasa pembuatan PPT untuk seminar proposal, sidang skripsi, tugas kuliah, dan presentasi bisnis mulai ${startingPrice(packages)}. Konsultasi lewat WhatsApp.`,
    path: '/services/pembuatan-ppt',
    keywords: ['jasa pembuatan PPT', 'jasa PPT sidang skripsi', 'jasa PPT sempro', 'jasa desain PPT', 'jasa PPT presentasi bisnis'],
  });
}

export default async function SlidesServicePage() {
  const settings = await getSiteSettings();

  return (
    <>
      <PageIntro
        back={{ href: '/services', id: 'Semua layanan', en: 'All services' }}
        title={<T en="Presentation slides">Jasa pembuatan PPT</T>}
        text={
          <T en="For proposal seminars, thesis defences, classes and business presentations.">
            Untuk seminar proposal, sidang skripsi, tugas kuliah, dan presentasi bisnis.
          </T>
        }
      />
      <ServicePackages page="packages-ppt" path="/services/pembuatan-ppt" name="Jasa pembuatan PPT" number={settings.whatsapp || settings.phone_number} />
      <CTASection secondary="portfolio" />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: breadcrumbs([{ name: 'Layanan', path: '/services' }, { name: 'Jasa pembuatan PPT', path: '/services/pembuatan-ppt' }]) }} />
    </>
  );
}
