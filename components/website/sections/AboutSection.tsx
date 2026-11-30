import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Reveal } from '@/components/website/Motion';

export default function AboutSection() {
  return (
    <section
      id="about"
      className="scroll-mt-28 border-t border-border px-4 py-16 sm:px-6 sm:py-24"
    >
      <div className="mx-auto grid max-w-6xl items-center gap-8 lg:grid-cols-2 lg:gap-16">
        <Reveal>
          <p className="text-xs font-semibold uppercase tracking-widest text-primary">
            Tentang Digi Jockeys
          </p>
          <h2 className="mt-3 max-w-lg text-3xl font-bold leading-tight tracking-tight text-foreground sm:text-4xl">
            Solusi yang baik dimulai dari kebutuhan yang jelas.
          </h2>
        </Reveal>
        <Reveal delay={0.07}>
          <p className="max-w-lg text-base leading-relaxed text-muted-foreground sm:text-lg">
            DigiJockeys bekerja dari tujuan yang Anda sampaikan, lalu membantu
            menemukan langkah yang sesuai.
          </p>
          <Button
            render={<Link href="/about" />}
            variant="outline"
            className="mt-5 h-10 rounded-xl border-border text-sm font-semibold transition-colors hover:border-primary/40 hover:text-primary"
          >
            Tentang DigiJockeys <ArrowRight className="size-4" />
          </Button>
        </Reveal>
      </div>
    </section>
  );
}
