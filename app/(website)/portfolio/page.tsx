import { PageIntro } from '@/components/website/sections/ContentSections';
import PortfolioGallery from '@/components/website/sections/PortfolioGallery';
import { T } from '@/components/website/i18n';
import { getProjects } from '@/lib/supabase/public-data';
import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({
  title: 'Portofolio Jasa Pembuatan Website & Desain | DigiJockeys',
  description: 'Contoh hasil jasa pembuatan website, sistem berbasis web, dan desain dari DigiJockeys, lengkap dengan fitur dan tampilan aplikasinya.',
  path: '/portfolio',
  keywords: ['portofolio website', 'portofolio desain', 'karya DigiJockeys'],
});

export default async function PortfolioPage() {
  const projects = await getProjects();

  return (
    <>
      <PageIntro
        title={<T en="DigiJockeys digital work">Karya digital DigiJockeys</T>}
        text={<T en="Browse website and design projects we have built for clients.">Jelajahi proyek website dan desain yang telah dikerjakan untuk klien.</T>}
      />
      <section aria-label="Portfolio" className="py-16 sm:py-24">
        <div className="container-site">
          <PortfolioGallery projects={projects} />
        </div>
      </section>
    </>
  );
}
