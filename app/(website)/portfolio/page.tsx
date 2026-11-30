import { PageIntro } from '@/components/website/sections/ContentSections';
import PortfolioGallery from '@/components/website/sections/PortfolioGallery';
import { getProjects } from '@/lib/supabase/public-data';
import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({
  title: 'Portofolio Website & Desain | DigiJockeys',
  description: 'Lihat pilihan proyek website dan desain yang dikerjakan DigiJockeys untuk kebutuhan klien.',
  path: '/portfolio',
  keywords: ['portofolio website', 'portofolio desain', 'karya DigiJockeys'],
});

export default async function PortfolioPage() {
  const projects = await getProjects();

  return (
    <>
      <PageIntro
        eyebrow="PORTOFOLIO"
        title="Karya digital DigiJockeys"
        text="Jelajahi proyek website dan desain yang telah dikerjakan untuk klien."
      />

      <section className="px-4 py-12 sm:px-6 sm:py-20">
        <div className="mx-auto max-w-6xl">
          <PortfolioGallery projects={projects} />
        </div>
      </section>
    </>
  );
}
