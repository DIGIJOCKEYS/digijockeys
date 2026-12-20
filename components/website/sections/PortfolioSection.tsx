import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { EmptyNote, ProjectCard, SectionHeading } from '@/components/website/sections/ContentSections';
import StackedCards from '@/components/website/StackedCards';
import { T } from '@/components/website/i18n';
import type { pickHomeProjects } from '@/lib/home-projects';
import type { getProjects } from '@/lib/supabase/public-data';

type HomeProject = ReturnType<typeof pickHomeProjects<Awaited<ReturnType<typeof getProjects>>[number]>>[number];

/** Three projects on the home page. The full story is on the project page. */
export default function PortfolioSection({ projects }: { projects: HomeProject[] }) {
  return (
    <section aria-labelledby="portfolio-title" className="border-t border-border py-10 sm:py-14">
      <div className="container-site">
        <SectionHeading
          id="portfolio-title"
          title={<T en="Work we have done">Karya yang pernah kami kerjakan</T>}
          text={<T en="Some of the websites, internal systems and apps we helped build.">Beberapa website, sistem internal, dan aplikasi yang kami bantu kembangkan.</T>}
          action={
            <Button render={<Link href="/portfolio" />} variant="outline" className="h-12 rounded-full bg-transparent px-6 text-[15px] font-semibold">
              <T en="See the portfolio">Lihat portofolio</T>
              <ArrowRight className="size-4" />
            </Button>
          }
        />
        <div className="mt-6 sm:mt-8">
          {projects.length === 0 && (
            <EmptyNote
              title={<T en="Our selected work is being curated.">Portofolio pilihan kami sedang dikurasi.</T>}
              text={<T en="Chat with us to see recent project examples.">Konsultasi via WhatsApp untuk melihat contoh proyek terbaru.</T>}
            />
          )}
          <StackedCards>
            {projects.map((project) => <ProjectCard key={project.id} project={project} />)}
          </StackedCards>
        </div>
      </div>
    </section>
  );
}
