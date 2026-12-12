import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Reveal } from '@/components/website/Motion';
import AboutVideo from '@/components/website/AboutVideo';
import ScrollHighlight from '@/components/website/ScrollHighlight';
import { T } from '@/components/website/i18n';

export default function AboutSection() {
  return (
    <section id="about" aria-labelledby="about-title" className="scroll-mt-24 border-t border-border py-24 sm:py-32">
      <div className="container-site">
        <h2 id="about-title" className="sr-only">
          <T en="About DigiJockeys">Tentang DigiJockeys</T>
        </h2>
        <AboutVideo>
          <ScrollHighlight
            className="max-w-[24ch] text-balance text-[clamp(1.85rem,4.4vw,3.5rem)] font-semibold leading-[1.15] tracking-[-0.03em] text-foreground"
            id="Solusi yang baik dimulai dari kebutuhan yang jelas. Kami mulai dari tujuan Anda, lalu menemukan langkah yang sesuai."
            en="Good solutions start with clear needs. We begin with your goal, then find the steps that fit."
          />
          <Reveal className="mt-12 flex flex-col gap-6 border-t border-border pt-8 sm:flex-row sm:items-center sm:justify-between md:flex-col md:items-start">
            <p className="max-w-[52ch] text-base leading-relaxed text-muted-foreground sm:text-lg">
              <T en="DigiJockeys works from the goal you share, then helps you find the right next step.">
                DigiJockeys bekerja dari tujuan yang Anda sampaikan, lalu membantu menemukan langkah yang sesuai.
              </T>
            </p>
            <Button render={<Link href="/about" />} variant="outline" className="h-12 shrink-0 rounded-full px-6 text-[15px] font-semibold">
              <T en="About DigiJockeys">Tentang DigiJockeys</T>
              <ArrowRight className="size-4" />
            </Button>
          </Reveal>
        </AboutVideo>
      </div>
    </section>
  );
}
