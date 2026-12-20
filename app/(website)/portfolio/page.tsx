import { ShieldCheck } from 'lucide-react';
import { PageIntro } from '@/components/website/sections/ContentSections';
import CTASection from '@/components/website/sections/CTASection';
import PortfolioGallery from '@/components/website/sections/PortfolioGallery';
import { T } from '@/components/website/i18n';
import { getProjects } from '@/lib/supabase/public-data';
import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({
  title: 'Portofolio Website & Sistem Operasional | DigiJockeys',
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
        text={<T en="Projects we have built for clients, with the problem, the solution and the result.">Proyek yang kami kerjakan untuk klien, lengkap dengan masalah, solusi, dan hasilnya.</T>}
      />
      <section aria-labelledby="projects-title" className="py-8 sm:py-11">
        <div className="container-site">
          <h2 id="projects-title" className="sr-only"><T en="Projects">Daftar proyek</T></h2>
          <p className="mb-6 flex items-start gap-2.5 rounded-2xl bg-muted px-4 py-3.5 text-sm leading-relaxed text-foreground/85 sm:mb-8">
            <ShieldCheck className="mt-0.5 size-4 shrink-0 text-brand-accent" aria-hidden="true" />
            <T en="Some screenshots use simulated or masked data to keep client information confidential.">Sebagian screenshot menggunakan data simulasi atau data yang telah disamarkan untuk menjaga kerahasiaan klien.</T>
          </p>
          <PortfolioGallery projects={projects} />
        </div>
      </section>
      <CTASection />
    </>
  );
}
