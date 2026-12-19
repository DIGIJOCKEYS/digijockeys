'use client';

import Link from 'next/link';
import Image from 'next/image';
import { useState, type CSSProperties } from 'react';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import WhatsAppLink from '@/components/website/WhatsAppLink';
import { useLang } from '@/components/website/i18n';
import { splitFact, type HomeHero } from '@/lib/home-hero';

const enter = (delay: number) => ({ '--enter-delay': `${delay}s` }) as CSSProperties;

export type HeroProject = { slug: string; name: string; name_en: string; label: { id: string; en: string } | null; screen: string };

/** One real project on a laptop; the buttons below switch to another. */
// shortcut: laptop only, add tablet and phone frames once real screenshots of those sizes exist.
function ProjectPreview({ projects }: { projects: HeroProject[] }) {
  const { t } = useLang();
  const [selected, setSelected] = useState(0);
  const current = projects[selected];

  return (
    <div>
      <Link href={`/portfolio/${current.slug}`} aria-label={t(`Lihat proyek ${current.name}`, `See the project ${current.name_en}`)} className="block">
        <div className="rounded-t-2xl bg-[#1d2736] p-2 pb-2.5 shadow-[0_40px_80px_-40px_rgba(15,26,42,0.55)] ring-1 ring-black/10 sm:p-3 dark:ring-white/15">
          <div className="relative aspect-[1800/820] overflow-hidden rounded-lg bg-white">
            {projects.map((project, index) => (
              <Image
                key={project.slug}
                src={project.screen}
                alt={index === selected ? t(`Tampilan aplikasi ${project.name}`, `Screen of the ${project.name_en} app`) : ''}
                fill
                priority={index === 0}
                sizes="(max-width: 1024px) 100vw, 620px"
                className={`object-cover object-left-top transition-opacity duration-300 ${index === selected ? 'opacity-100' : 'opacity-0'}`}
              />
            ))}
          </div>
        </div>
        <div aria-hidden="true" className="relative -mx-3 h-3 rounded-b-2xl bg-[#c3cad4] sm:-mx-5 sm:h-4 dark:bg-[#465263]">
          <span className="absolute inset-x-0 top-0 mx-auto h-1.5 w-20 rounded-b-lg bg-black/15" />
        </div>
      </Link>
      <div role="group" aria-label={t('Pilih proyek', 'Choose a project')} className="mt-6 flex flex-wrap justify-center gap-2">
        {projects.map((project, index) => (
          <button
            key={project.slug}
            type="button"
            aria-pressed={index === selected}
            onClick={() => setSelected(index)}
            className={`min-h-11 rounded-full border px-4 text-sm transition-colors ${
              index === selected ? 'border-foreground font-semibold text-foreground' : 'border-border text-muted-foreground hover:text-foreground'
            }`}
          >
            {t(project.label?.id ?? project.name, project.label?.en ?? project.name_en)}
          </button>
        ))}
      </div>
    </div>
  );
}

/** The first screen of the home page. Its content comes from /admin/home (lib/home-hero.ts). */
export default function HeroSection({ hero, projects, whatsapp }: { hero: HomeHero; projects: HeroProject[]; whatsapp: string | null }) {
  const { t } = useLang();

  return (
    <section id="home" className="pb-14 pt-24 sm:pb-20 sm:pt-32">
      <div className={`container-site grid items-center gap-12 ${projects.length ? 'lg:grid-cols-[1fr_1.1fr] lg:gap-14' : ''}`}>
        <div>
          <h1 className="enter max-w-[17ch] text-balance text-[clamp(2.1rem,4.4vw,3.4rem)] font-bold leading-[1.06] tracking-[-0.035em] text-foreground">
            {t(hero.title, hero.title_en || hero.title)}
          </h1>
          <p className="enter mt-5 max-w-[46ch] text-base leading-relaxed text-muted-foreground sm:text-lg" style={enter(0.08)}>
            {t(hero.text, hero.text_en || hero.text)}
          </p>
          <div className="enter mt-7 flex flex-col gap-3 sm:flex-row" style={enter(0.16)}>
            <Button render={<WhatsAppLink number={whatsapp} />} size="lg" className="h-12 rounded-full px-7 text-[15px] font-semibold">
              {t('Konsultasi via WhatsApp', 'Chat on WhatsApp')}
              <ArrowRight className="size-4" />
            </Button>
            <Button render={<Link href="/portfolio" />} variant="outline" size="lg" className="h-12 rounded-full bg-transparent px-7 text-[15px] font-semibold">
              {t('Lihat portofolio', 'See the portfolio')}
            </Button>
          </div>
          {hero.note && <p className="enter mt-4 text-sm text-muted-foreground" style={enter(0.2)}>{t(hero.note, hero.note_en || hero.note)}</p>}
          <ul className="enter mt-8 grid grid-cols-3 divide-x divide-border rounded-2xl border border-border bg-card py-5" style={enter(0.24)}>
            {hero.facts.map((fact, index) => {
              const { number, suffix } = splitFact(fact.value) ?? { number: 0, suffix: '' };
              return (
              <li key={index} className="px-2 text-center sm:px-4">
                <span className="sr-only">{`${fact.value} `}</span>
                <span aria-hidden="true" className="block text-[1.75rem] font-bold leading-none tracking-[-0.03em] tabular-nums text-foreground sm:text-4xl">
                  <span className="count-up" style={{ '--count': `${number}` } as CSSProperties} />
                  {suffix && <span className="text-brand-accent">{suffix}</span>}
                </span>
                <span className="mt-2 block text-[13px] leading-snug text-muted-foreground sm:text-sm">{t(fact.label, fact.label_en || fact.label)}</span>
              </li>
              );
            })}
          </ul>
        </div>

        {projects.length > 0 && (
          <div className="enter min-w-0" style={enter(0.12)}>
            <ProjectPreview projects={projects} />
          </div>
        )}
      </div>
    </section>
  );
}
