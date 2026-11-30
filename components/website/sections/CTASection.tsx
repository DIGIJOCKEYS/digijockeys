import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Reveal } from '@/components/website/Motion';

export default function CTASection() {
  return (
    <section className="px-4 py-20 sm:px-6 sm:py-28">
      <Reveal className="mx-auto max-w-6xl">
        <div className="rounded-2xl border border-border bg-card px-6 py-14 text-center sm:px-12 sm:py-20">
          {/* Heading */}
          <p className="text-xs font-semibold uppercase tracking-widest text-primary">
            Let&apos;s Work Together
          </p>
          <h2 className="mt-4 text-balance text-3xl font-bold tracking-tight text-foreground sm:text-4xl lg:text-5xl">
            Ada rencana yang ingin dibahas?
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-base text-muted-foreground sm:text-lg">
            Ceritakan kebutuhan Anda kepada tim DigiJockeys.
          </p>

          {/* CTAs */}
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Button
              render={<Link href="/contact" />}
              size="lg"
              className="h-11 rounded-xl bg-primary px-7 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
            >
              Hubungi DigiJockeys
              <ArrowRight className="size-4" />
            </Button>
            <Button
              render={<Link href="/services" />}
              size="lg"
              variant="outline"
              className="h-11 rounded-xl border-border px-7 text-sm font-semibold text-foreground transition-colors hover:border-primary/40 hover:text-primary"
            >
              Lihat layanan
            </Button>
          </div>

          {/* Tagline */}
          <p className="mt-10 border-t border-border pt-6 text-xs font-semibold uppercase tracking-widest text-muted-foreground">
            Ide Anda, solusi kami.
          </p>
        </div>
      </Reveal>
    </section>
  );
}
