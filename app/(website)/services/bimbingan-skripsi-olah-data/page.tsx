import { PageIntro } from '@/components/website/sections/ContentSections';
import CTASection from '@/components/website/sections/CTASection';
import ServicePackages from '@/components/website/sections/ServicePackages';
import { T } from '@/components/website/i18n';
import { getSiteSettings } from '@/lib/supabase/public-data';
import { breadcrumbs, pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({
  title: 'Jasa Olah Data SPSS, Excel & SmartPLS | DigiJockeys',
  description: 'Jasa olah data SPSS, Excel, dan SmartPLS beserta penjelasan hasilnya, dan bimbingan skripsi per sesi. Lihat isi paket, harga, dan waktunya.',
  path: '/services/bimbingan-skripsi-olah-data',
  keywords: ['bimbingan skripsi', 'jasa olah data', 'jasa olah data SPSS', 'jasa olah data SmartPLS', 'konsultasi skripsi'],
});

export default async function ThesisServicePage() {
  const settings = await getSiteSettings();

  return (
    <>
      <PageIntro
        back={{ href: '/services', id: 'Semua layanan', en: 'All services' }}
        title={<T en="Thesis guidance and data analysis">Bimbingan skripsi dan olah data</T>}
        text={
          <T en="For students who are writing a proposal, processing research data or preparing for a defence.">
            Untuk mahasiswa yang sedang menyusun proposal, mengolah data penelitian, atau menyiapkan sidang.
          </T>
        }
      />
      <ServicePackages page="packages-thesis" path="/services/bimbingan-skripsi-olah-data" name="Bimbingan skripsi dan olah data" number={settings.whatsapp || settings.phone_number} />
      <CTASection secondary="portfolio" />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: breadcrumbs([{ name: 'Layanan', path: '/services' }, { name: 'Bimbingan skripsi dan olah data', path: '/services/bimbingan-skripsi-olah-data' }]) }} />
    </>
  );
}
