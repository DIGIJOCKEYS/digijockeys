import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ProjectCards } from '@/components/website/sections/ContentSections';
import { Reveal } from '@/components/website/Motion';
import type { getProjects } from '@/lib/supabase/public-data';

export default function PortfolioSection({
  projects,
}: {
  projects: Awaited<ReturnType<typeof getProjects>>;
}) {
  return (
    <section className="border-t border-border px-4 py-20 sm:px-6 sm:py-28">
      <div className="mx-auto max-w-6xl">
        <Reveal className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-semibold uppercase tracking-widest text-primary">
            Portofolio
          </p>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Beberapa karya pilihan.
          </h2>
          <p className="mt-3 text-base text-muted-foreground">
            Proyek website dan desain yang dikerjakan untuk kebutuhan klien.
          </p>
        </Reveal>

        <div className="mt-12">
          <ProjectCards projects={projects.slice(0, 4)} />
        </div>

        <Reveal delay={0.15} className="mt-10 text-center">
          <Button
            render={<Link href="/portfolio" />}
            size="lg"
            className="h-11 rounded-xl bg-primary px-7 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
          >
            Lihat semua karya
            <ArrowRight className="size-4" />
          </Button>
        </Reveal>
      </div>
    </section>
  );
}
