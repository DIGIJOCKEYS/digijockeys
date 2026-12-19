import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cardBase, EmptyNote, SectionHeading } from '@/components/website/sections/ContentSections';
import StackedCards from '@/components/website/StackedCards';
import { T } from '@/components/website/i18n';
import type { pickHomeProjects } from '@/lib/home-projects';
import type { getProjects } from '@/lib/supabase/public-data';

type HomeProject = ReturnType<typeof pickHomeProjects<Awaited<ReturnType<typeof getProjects>>[number]>>[number];

/** Three projects on the home page: what was needed and what came out of it. The full story is on the project page. */
export default function PortfolioSection({ projects }: { projects: HomeProject[] }) {
  return (
    <section aria-labelledby="portfolio-title" className="border-t border-border py-14 sm:py-20">
      <div className="container-site">
        <SectionHeading
          id="portfolio-title"
          title={<T en="Work we have done">Karya yang pernah kami kerjakan</T>}
          action={
            <Button render={<Link href="/portfolio" />} variant="outline" className="h-12 rounded-full bg-transparent px-6 text-[15px] font-semibold">
              <T en="See the portfolio">Lihat portofolio</T>
              <ArrowRight className="size-4" />
            </Button>
          }
        />
        <div className="mt-8 md:mt-10">
          {projects.length === 0 && (
            <EmptyNote
              title={<T en="Our selected work is being curated.">Portofolio pilihan kami sedang dikurasi.</T>}
              text={<T en="Contact our team to see recent project examples.">Hubungi tim kami untuk melihat contoh proyek terbaru.</T>}
            />
          )}
          <StackedCards>
            {projects.map((project) => (
              <Link key={project.id} href={`/portfolio/${project.slug}`} className={`${cardBase} group flex h-full flex-col overflow-hidden max-md:min-h-[28.5rem]`}>
                <div className="relative aspect-[16/10] overflow-hidden bg-muted">
                  {project.cover_image && (
                    <Image
                      src={project.cover_image}
                      alt={`Tampilan ${project.details.type || 'proyek'} ${project.project_name}`}
                      fill
                      sizes="(max-width: 768px) 100vw, 33vw"
                      className="object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                    />
                  )}
                </div>
                <div className="flex flex-1 flex-col p-6">
                  <h3 className="text-xl font-bold tracking-tight text-foreground">
                    <T en={project.details.title_en || project.project_name}>{project.project_name}</T>
                  </h3>
                  {project.need && project.result ? (
                    <dl className="mt-2 grid md:mt-4 gap-3 text-[15px] leading-relaxed">
                      <div className="max-md:hidden">
                        <dt className="font-semibold text-foreground"><T en="Need">Kebutuhan</T></dt>
                        <dd className="text-muted-foreground"><T en={project.need.en}>{project.need.id}</T></dd>
                      </div>
                      <div>
                        <dt className="font-semibold text-foreground max-md:sr-only"><T en="Result">Hasil</T></dt>
                        <dd className="text-muted-foreground"><T en={project.result.en}>{project.result.id}</T></dd>
                      </div>
                    </dl>
                  ) : (
                    <p className="mt-3 line-clamp-3 text-[15px] leading-relaxed text-muted-foreground">
                      <T en={project.details.description_en || project.description}>{project.description}</T>
                    </p>
                  )}
                  <span className="mt-auto inline-flex items-center gap-2 pt-6 text-sm font-semibold text-foreground">
                    <span className="link-draw"><T en="See project details">Lihat detail proyek</T></span>
                    <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-1" aria-hidden="true" />
                  </span>
                </div>
              </Link>
            ))}
          </StackedCards>
        </div>
      </div>
    </section>
  );
}
