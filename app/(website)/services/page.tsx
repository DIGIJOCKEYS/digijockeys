import { PageIntro, ServiceCards } from '@/components/website/sections/ContentSections';
import Faq from '@/components/website/sections/Faq';
import CTASection from '@/components/website/sections/CTASection';
import { T } from '@/components/website/i18n';
import { getServicePrices, getServices } from '@/lib/supabase/public-data';
import { fromPrice } from '@/lib/service-packages';
import { getServicePage, servicePackages } from '@/lib/services';
import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({
  title: 'Jasa Website, Desain, CV ATS & Skripsi | DigiJockeys',
  description: 'Daftar jasa DigiJockeys: pembuatan website, desain grafis, PPT, CV ATS, bimbingan skripsi, dan olah data. Lihat gambaran harga tiap layanan.',
  path: '/services',
  keywords: ['jasa pembuatan website', 'jasa desain grafis', 'jasa pembuatan CV ATS', 'bimbingan skripsi', 'jasa olah data'],
});

export default async function ServicesPage() {
  const services = await Promise.all(
    (await getServices()).map(async (service) => {
      const page = getServicePage(service.name);
      return { ...service, href: page?.page ?? null, from: page && fromPrice(servicePackages(page, (await getServicePrices(page.prices)).packages)) };
    })
  );

  return (
    <>
      <PageIntro
        title={<T en="Services and prices">Layanan dan harga</T>}
        text={<T en="Pick what you need to see the packages, timeline and revision terms.">Pilih yang Anda butuhkan untuk melihat paket, waktu pengerjaan, dan ketentuan revisinya.</T>}
      />

      <section aria-label="Daftar layanan" className="py-10 sm:py-16">
        <div className="container-site">
          <ServiceCards services={services} />
        </div>
      </section>

      <Faq />
      <CTASection secondary="portfolio" />
    </>
  );
}
