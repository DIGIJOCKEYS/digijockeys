import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ProjectCards, SectionHeading } from '@/components/website/sections/ContentSections';
import { Reveal } from '@/components/website/Motion';
import { T } from '@/components/website/i18n';
import type { getProjects } from '@/lib/supabase/public-data';

export default function PortfolioSection({ projects }: { projects: Awaited<ReturnType<typeof getProjects>> }) {
  return (
    <section aria-labelledby="portfolio-title" className="border-t border-border py-24 sm:py-32">
      <div className="container-site">
        <SectionHeading
          id="portfolio-title"
          eyebrow={<T en="Portfolio">Portofolio</T>}
          title={<T en="Selected work.">Beberapa karya pilihan.</T>}
          text={<T en="Website and design projects built for our clients.">Proyek website dan desain yang dikerjakan untuk kebutuhan klien.</T>}
          action={
            <Button render={<Link href="/portfolio" />} variant="outline" className="h-12 rounded-full bg-transparent px-6 text-[15px] font-semibold">
              <T en="See all work">Lihat semua karya</T>
              <ArrowRight className="size-4" />
            </Button>
          }
        />
        <Reveal className="mt-12">
          <ProjectCards projects={projects.slice(0, 3)} />
        </Reveal>
      </div>
    </section>
  );
}
