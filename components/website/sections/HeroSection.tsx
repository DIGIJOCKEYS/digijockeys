'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useReducedMotion } from '@/lib/motion';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Reveal } from '@/components/website/Motion';

const rotatingLines = [
  'untuk bisnis yang ingin berkembang.',
  'untuk ide yang siap diwujudkan.',
  'untuk belajar dan riset terarah.',
];

export default function HeroSection() {
  const reduceMotion = useReducedMotion();
  const [typedLine, setTypedLine] = useState(rotatingLines[0]);

  useEffect(() => {
    if (reduceMotion) return;

    let lineIndex = 0;
    let characterIndex = rotatingLines[0].length;
    let deleting = false;
    let timer: ReturnType<typeof setTimeout>;

    const tick = () => {
      const currentLine = rotatingLines[lineIndex];

      if (!deleting) {
        if (characterIndex < currentLine.length) {
          characterIndex += 1;
          setTypedLine(currentLine.slice(0, characterIndex));
          timer = setTimeout(tick, 60);
        } else {
          deleting = true;
          timer = setTimeout(tick, 1600);
        }
        return;
      }

      if (characterIndex > 0) {
        characterIndex -= 1;
        setTypedLine(currentLine.slice(0, characterIndex));
        timer = setTimeout(tick, 28);
      } else {
        lineIndex = (lineIndex + 1) % rotatingLines.length;
        deleting = false;
        timer = setTimeout(tick, 220);
      }
    };

    timer = setTimeout(tick, 2000);
    return () => clearTimeout(timer);
  }, [reduceMotion]);

  return (
    <section
      id="home"
      className="relative isolate overflow-hidden px-4 pb-24 pt-36 sm:px-6 sm:pb-32 sm:pt-44"
    >
      {/* Minimal top ambient — single subtle glow, no orbs */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[460px]"
        style={{
          background:
            'radial-gradient(ellipse 72% 55% at 50% -5%, rgba(16,185,129,0.10), transparent 70%)',
        }}
      />

      <div className="relative mx-auto flex w-full max-w-4xl flex-col items-center text-center">
        {/* Eyebrow pill — minimal */}
        <Reveal>
          <div className="inline-flex items-center gap-2 rounded-full border border-border px-4 py-1.5 text-xs font-semibold uppercase tracking-widest text-muted-foreground">
            <span className="size-1.5 rounded-full bg-primary" />
            DigiJockeys Studio
          </div>
        </Reveal>

        {/* H1 */}
        <Reveal delay={0.07}>
          <h1 className="mt-8 max-w-3xl text-balance text-[clamp(2.2rem,5.5vw,4.5rem)] font-bold leading-[1.1] tracking-tight text-foreground">
            Jasa Website, Desain & Solusi Akademik.
          </h1>
        </Reveal>

        {/* Rotating subtitle */}
        <Reveal delay={0.13}>
          <p
            aria-hidden="true"
            className="mt-4 min-h-[1.4em] text-lg font-medium text-primary sm:text-xl"
          >
            {typedLine}
            <span className="typing-caret ml-0.5 inline-block" />
          </p>
        </Reveal>

        {/* Body copy */}
        <Reveal delay={0.19}>
          <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
            DigiJockeys membantu bisnis, individu, dan mahasiswa menemukan solusi
            yang sesuai dengan kebutuhannya.
          </p>
        </Reveal>

        {/* CTAs */}
        <Reveal delay={0.25}>
          <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
            <Button
              render={<Link href="/contact" />}
              size="lg"
              className="h-11 rounded-xl bg-primary px-7 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
            >
              Diskusikan kebutuhan
              <ArrowRight className="size-4" />
            </Button>
            <Button
              render={<Link href="#services" />}
              variant="outline"
              size="lg"
              className="h-11 rounded-xl border-border px-7 text-sm font-semibold text-foreground transition-colors hover:border-primary/40 hover:text-primary"
            >
              Lihat Layanan
            </Button>
          </div>
        </Reveal>

        {/* Trust signals */}
        <Reveal delay={0.31}>
          <div className="mt-10 flex flex-wrap items-center justify-center gap-6 text-xs text-muted-foreground/70">
            <span>No Template · Full Custom</span>
            <span className="hidden sm:block">·</span>
            <span>Tim In-House</span>
            <span className="hidden sm:block">·</span>
            <span>Support 7/24</span>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
