import { PageIntro, ServiceCards } from '@/components/website/sections/ContentSections';
import Faq from '@/components/website/sections/Faq';
import CTASection from '@/components/website/sections/CTASection';
import { T } from '@/components/website/i18n';
import { getServiceGroups, getSiteSettings } from '@/lib/supabase/public-data';
import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({
  title: 'Daftar Layanan dan Harga Mulai | DigiJockeys',
  description: 'Daftar jasa DigiJockeys: pembuatan website, desain grafis, PPT, CV ATS, bimbingan skripsi, dan olah data. Lihat gambaran harga tiap layanan.',
  path: '/services',
  keywords: ['jasa pembuatan website', 'jasa desain grafis', 'jasa pembuatan CV ATS', 'bimbingan skripsi', 'jasa olah data'],
});

export default async function ServicesPage() {
  const [groups, settings] = await Promise.all([getServiceGroups(), getSiteSettings()]);

  return (
    <>
      <PageIntro
        title={<T en="Services and prices">Layanan dan harga</T>}
        text={<T en="Pick what you need to see the packages, timeline and revision terms.">Pilih yang Anda butuhkan untuk melihat paket, waktu pengerjaan, dan ketentuan revisinya.</T>}
      />

      <section aria-label="Daftar layanan" className="py-8 sm:py-11">
        <div className="container-site">
          <ServiceCards groups={groups} number={settings.whatsapp || settings.phone_number} />
        </div>
      </section>

      <Faq structured />
      <CTASection secondary="portfolio" />
    </>
  );
}
