'use client';

import Link from 'next/link';
import { useLayoutEffect, useRef, useState } from 'react';
import { ArrowRight, Check } from 'lucide-react';
import { motion, useScroll, useTransform } from '@/lib/motion';
import { Button } from '@/components/ui/button';
import { Reveal } from '@/components/website/Motion';
import { useLang } from '@/components/website/i18n';
import { servicePillars } from '@/lib/services';

function PillarCard({ pillar, index }: { pillar: (typeof servicePillars)[number]; index: number }) {
  const { t } = useLang();
  const Icon = pillar.icon;
  return (
    <Link
      href={`/services#${pillar.key}`}
      className="card-hover-border group flex h-full flex-col rounded-3xl border border-border bg-card p-7 sm:p-9"
    >
      <div className="flex items-start justify-between">
        <span className="flex size-12 items-center justify-center rounded-2xl bg-brand-accent/12 text-brand-accent transition-transform duration-300 group-hover:scale-105">
          <Icon className="size-6" />
        </span>
        <span className="font-mono text-sm text-muted-foreground">0{index + 1}</span>
      </div>
      <p className="mt-10 text-sm font-medium text-muted-foreground">{t(pillar.tag.id, pillar.tag.en)}</p>
      <h3 className="mt-2 text-2xl font-bold tracking-tight text-foreground sm:text-[1.75rem]">{t(pillar.pillar.id, pillar.pillar.en)}</h3>
      <p className="mt-3 max-w-[38ch] text-base leading-relaxed text-muted-foreground">{t(pillar.tagline.id, pillar.tagline.en)}</p>
      <ul className="mt-6 grid gap-2.5">
        {pillar.examples.map((example) => (
          <li key={example.id} className="flex items-center gap-2.5 text-[15px] text-foreground/85">
            <Check className="size-4 text-brand-accent" />
            {t(example.id, example.en)}
          </li>
        ))}
      </ul>
      <span className="mt-auto inline-flex items-center gap-2 pt-10 text-sm font-semibold text-foreground">
        <span className="link-draw">{t('Jelajahi bidang ini', 'Explore this area')}</span>
        <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-1" />
      </span>
    </Link>
  );
}

function Intro({ className = '', headingId }: { className?: string; headingId?: string }) {
  const { t } = useLang();
  return (
    <div className={className}>
      <p className="eyebrow">{t('Layanan', 'Services')}</p>
      <h2 id={headingId} className="mt-5 max-w-[14ch] text-balance text-[clamp(2rem,4.2vw,3.25rem)] font-bold leading-[1.08] tracking-[-0.03em] text-foreground">
        {t('Tiga bidang, satu langkah awal.', 'Three areas, one first step.')}
      </h2>
      <p className="mt-4 max-w-[36ch] text-base leading-relaxed text-muted-foreground sm:text-lg">
        {t('Pilih bidang yang paling dekat dengan kebutuhan Anda.', 'Pick the area closest to what you need.')}
      </p>
      <Button render={<Link href="/services" />} className="mt-8 h-12 rounded-full px-6 text-[15px] font-semibold">
        {t('Lihat katalog layanan', 'View the service catalogue')}
        <ArrowRight className="size-4" />
      </Button>
    </div>
  );
}

/** Desktop: the section pins while the three cards slide in horizontally. */
function PinnedServices() {
  const sectionRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const [distance, setDistance] = useState(0);
  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ['start start', 'end end'] });
  const x = useTransform(scrollYProgress, [0, 1], [0, -distance]);

  useLayoutEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const measure = () => setDistance(Math.max(0, track.scrollWidth - window.innerWidth));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(track);
    window.addEventListener('resize', measure);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, []);

  return (
    <div ref={sectionRef} className="relative hidden lg:block" style={{ height: `calc(100vh + ${distance}px)` }}>
      <div className="sticky top-0 flex h-screen items-center overflow-hidden">
        <motion.div ref={trackRef} style={{ x }} className="flex w-max items-stretch gap-6 pl-[max(2rem,calc((100vw-72rem)/2+2rem))] pr-[max(2rem,calc((100vw-72rem)/2+2rem))]">
          <Intro headingId="services-title" className="flex w-[26rem] shrink-0 flex-col justify-center pr-8" />
          {servicePillars.map((pillar, index) => (
            <div key={pillar.key} className="h-[min(34rem,72vh)] w-[26rem] shrink-0">
              <PillarCard pillar={pillar} index={index} />
            </div>
          ))}
        </motion.div>
      </div>
    </div>
  );
}

export default function ServicesSection() {
  return (
    <section id="services" aria-labelledby="services-title" className="scroll-mt-0 border-t border-border">
      <PinnedServices />
      <div className="container-site py-24 sm:py-28 lg:hidden">
        <Intro />
        <div className="mt-12 grid gap-5 md:grid-cols-2">
          {servicePillars.map((pillar, index) => (
            <Reveal key={pillar.key} delay={(index % 2) * 0.08} className="h-full">
              <PillarCard pillar={pillar} index={index} />
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
