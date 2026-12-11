'use client';

import Link from 'next/link';
import Image from 'next/image';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { ArrowRight, Code2, GraduationCap, Palette } from 'lucide-react';
import { motion, useScroll, useTransform } from '@/lib/motion';
import { Button } from '@/components/ui/button';
import { useLang } from '@/components/website/i18n';

const rotatingLines = {
  id: ['untuk bisnis yang ingin berkembang.', 'untuk ide yang siap diwujudkan.', 'untuk belajar dan riset terarah.'],
  en: ['for businesses ready to grow.', 'for ideas ready to be built.', 'for focused study and research.'],
};

function useTypedLine(lines: string[]) {
  const [typed, setTyped] = useState(lines[0]);

  useEffect(() => {
    let lineIndex = 0;
    let characterIndex = lines[0].length;
    let deleting = false;
    let timer: ReturnType<typeof setTimeout>;

    const tick = () => {
      const line = lines[lineIndex];
      if (!deleting) {
        if (characterIndex < line.length) {
          characterIndex += 1;
          setTyped(line.slice(0, characterIndex));
          timer = setTimeout(tick, 55);
        } else {
          deleting = true;
          timer = setTimeout(tick, 1800);
        }
        return;
      }
      if (characterIndex > 0) {
        characterIndex -= 1;
        setTyped(line.slice(0, characterIndex));
        timer = setTimeout(tick, 26);
      } else {
        lineIndex = (lineIndex + 1) % lines.length;
        deleting = false;
        timer = setTimeout(tick, 240);
      }
    };

    timer = setTimeout(tick, 2200);
    return () => clearTimeout(timer);
  }, [lines]);

  return typed;
}

function TypedLine({ lines }: { lines: string[] }) {
  const typed = useTypedLine(lines);
  return <>{typed}</>;
}

const enter = (delay: number) => ({ '--enter-delay': `${delay}s` }) as CSSProperties;

export default function HeroSection() {
  const { lang, t } = useLang();
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] });
  // Parallax: the visual layers drift at different speeds as the hero scrolls away.
  const tileY = useTransform(scrollYProgress, [0, 1], [0, -90]);
  const chipFastY = useTransform(scrollYProgress, [0, 1], [0, -200]);
  const chipSlowY = useTransform(scrollYProgress, [0, 1], [0, -40]);
  const groundY = useTransform(scrollYProgress, [0, 1], [0, 60]);

  const chips = [
    { icon: Code2, label: t('Website & sistem', 'Websites & systems'), y: chipFastY, className: 'left-0 top-[14%] sm:-left-6' },
    { icon: Palette, label: t('Visual & konten', 'Visuals & content'), y: chipSlowY, className: 'right-0 top-[46%] sm:-right-6' },
    { icon: GraduationCap, label: t('Riset & penulisan', 'Research & writing'), y: chipFastY, className: 'bottom-[8%] left-[8%]' },
  ];

  return (
    <section ref={ref} id="home" className="relative isolate flex min-h-[100svh] items-center overflow-hidden pb-16 pt-28 lg:pb-20">
      <div className="container-site grid items-center gap-14 lg:grid-cols-[1.15fr_1fr] lg:gap-10">
        <div>
          <p className="eyebrow enter" style={enter(0)}>
            DigiJockeys Studio
          </p>
          <h1 className="enter mt-6 max-w-[14ch] text-balance text-[clamp(2.5rem,6.2vw,4.75rem)] font-bold leading-[1.04] tracking-[-0.035em] text-foreground" style={enter(0.08)}>
            {t('Jasa Website, Desain & Solusi Akademik.', 'Websites, Design & Academic Solutions.')}
          </h1>
          <p aria-hidden="true" className="enter mt-5 min-h-[1.5em] text-lg font-medium text-brand-accent sm:text-xl" style={enter(0.16)}>
            {/* keyed by language so the loop restarts in the new language */}
            <TypedLine key={lang} lines={rotatingLines[lang]} />
            <span className="typing-caret ml-0.5 inline-block" />
          </p>
          <p className="enter mt-4 max-w-[46ch] text-base leading-relaxed text-muted-foreground sm:text-lg" style={enter(0.22)}>
            {t(
              'DigiJockeys membantu bisnis, individu, dan mahasiswa menemukan solusi yang sesuai dengan kebutuhannya.',
              'DigiJockeys helps businesses, individuals and students find the solution that fits what they need.'
            )}
          </p>
          <div className="enter mt-9 flex flex-col gap-3 sm:flex-row" style={enter(0.3)}>
            <Button render={<Link href="/contact" />} size="lg" className="h-12 rounded-full px-7 text-[15px] font-semibold">
              {t('Diskusikan kebutuhan', 'Discuss your project')}
              <ArrowRight className="size-4" />
            </Button>
            <Button render={<Link href="#services" />} variant="outline" size="lg" className="h-12 rounded-full bg-transparent px-7 text-[15px] font-semibold">
              {t('Lihat layanan', 'View services')}
            </Button>
          </div>
          <ul className="enter mt-10 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground" style={enter(0.38)}>
            {[t('Tanpa template, full custom', 'No templates, fully custom'), t('Tim in-house', 'In-house team'), t('Dukungan 7/24', 'Support 7/24')].map((item) => (
              <li key={item} className="flex items-center gap-2">
                <span className="size-1.5 rounded-full bg-brand-accent" aria-hidden="true" />
                {item}
              </li>
            ))}
          </ul>
        </div>

        <div className="enter relative mx-auto aspect-square w-full max-w-[26rem] lg:max-w-[30rem]" style={enter(0.2)} aria-hidden="true">
          <motion.div style={{ y: groundY }} className="dot-ground absolute -inset-10 rounded-[2.5rem] [mask-image:radial-gradient(closest-side,black,transparent)]" />
          <motion.div style={{ y: tileY }} className="absolute inset-[12%] overflow-hidden rounded-[2rem] shadow-[0_40px_80px_-40px_rgba(15,26,42,0.55)] ring-1 ring-border">
            <Image src="/logo.png" alt="" fill priority sizes="(max-width: 1024px) 80vw, 400px" className="object-cover transition-transform duration-700 hover:scale-[1.03]" />
          </motion.div>
          {chips.map(({ icon: Icon, label, y, className }) => (
            <motion.div key={label} style={{ y }} className={`absolute ${className}`}>
              <span className="flex items-center gap-2.5 rounded-full border border-border bg-card/95 py-2 pl-2 pr-4 text-sm font-semibold text-foreground shadow-lg shadow-black/5 backdrop-blur">
                <span className="flex size-8 items-center justify-center rounded-full bg-brand-accent/12 text-brand-accent">
                  <Icon className="size-4" />
                </span>
                {label}
              </span>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
