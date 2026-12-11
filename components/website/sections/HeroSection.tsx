'use client';

import Link from 'next/link';
import Image from 'next/image';
import { useRef, type CSSProperties } from 'react';
import { ArrowRight } from 'lucide-react';
import { motion, useScroll, useTransform } from '@/lib/motion';
import { Button } from '@/components/ui/button';
import { useLang } from '@/components/website/i18n';

const enter = (delay: number) => ({ '--enter-delay': `${delay}s` }) as CSSProperties;

/** The DigiJockeys logo, drifting up slower than the page as you scroll (parallax). */
function HeroLogo() {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] });
  const y = useTransform(scrollYProgress, [0, 1], [0, -90]);

  return (
    <motion.div ref={ref} style={{ y }} className="relative mx-auto aspect-square w-full max-w-[18rem] overflow-hidden rounded-[2.5rem] shadow-[0_40px_80px_-40px_rgba(15,26,42,0.55)] ring-1 ring-border sm:max-w-[22rem] lg:max-w-[26rem]">
      <Image src="/logo.png" alt="DigiJockeys" fill priority sizes="(max-width: 640px) 288px, (max-width: 1024px) 352px, 416px" className="object-cover" />
    </motion.div>
  );
}

export default function HeroSection() {
  const { t } = useLang();

  return (
    <section id="home" className="relative flex min-h-[100svh] items-center overflow-hidden pb-20 pt-28">
      <div className="container-site grid items-center gap-16 lg:grid-cols-[1.1fr_1fr] lg:gap-12">
        <div>
          <h1 className="enter max-w-[13ch] text-balance text-[clamp(2.6rem,6.4vw,5rem)] font-bold leading-[1.02] tracking-[-0.04em] text-foreground">
            {t('Website, desain, dan bantuan akademik.', 'Websites, design and academic help.')}
          </h1>
          <p className="enter mt-6 max-w-[44ch] text-lg leading-relaxed text-muted-foreground" style={enter(0.08)}>
            {t(
              'Kami mengerjakan website bisnis, materi visual, dan pendampingan akademik untuk bisnis, individu, dan mahasiswa.',
              'We build business websites, visual material and academic support for businesses, individuals and students.'
            )}
          </p>
          <div className="enter mt-9 flex flex-col gap-3 sm:flex-row" style={enter(0.16)}>
            <Button render={<Link href="/contact" />} size="lg" className="h-12 rounded-full px-7 text-[15px] font-semibold">
              {t('Ceritakan kebutuhan Anda', 'Tell us what you need')}
              <ArrowRight className="size-4" />
            </Button>
            <Button render={<Link href="/portfolio" />} variant="outline" size="lg" className="h-12 rounded-full bg-transparent px-7 text-[15px] font-semibold">
              {t('Lihat portofolio', 'See the portfolio')}
            </Button>
          </div>
          <p className="enter mt-10 text-sm text-muted-foreground" style={enter(0.24)}>
            {t('Dikerjakan tim sendiri, tanpa template.', 'Built by our own team, no templates.')}
          </p>
        </div>

        <div className="enter" style={enter(0.12)}>
          <HeroLogo />
        </div>
      </div>
    </section>
  );
}
