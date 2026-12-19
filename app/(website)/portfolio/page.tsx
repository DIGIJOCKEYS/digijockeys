import { PageIntro } from '@/components/website/sections/ContentSections';
import CTASection from '@/components/website/sections/CTASection';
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
        title={<T en="DigiJockeys portfolio">Portofolio DigiJockeys</T>}
        text={<T en="Projects we have built for clients. Open one to see its screens and features.">Proyek yang kami kerjakan untuk klien. Buka salah satunya untuk melihat tampilan dan fiturnya.</T>}
      />
      <section aria-labelledby="projects-title" className="py-10 sm:py-16">
        <div className="container-site">
          <h2 id="projects-title" className="sr-only"><T en="Projects">Daftar proyek</T></h2>
          <PortfolioGallery projects={projects} />
        </div>
      </section>
      <CTASection />
    </>
  );
}
