import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Reveal } from '@/components/website/Motion';
import { T } from '@/components/website/i18n';

/** Closing band, shared by the home and about pages. */
export default function CTASection() {
  return (
    <section aria-labelledby="cta-title" className="py-20 sm:py-28">
      <div className="container-site">
        <Reveal className="relative overflow-hidden rounded-[2rem] bg-primary px-6 py-16 text-primary-foreground sm:px-14 sm:py-20">
          <div aria-hidden="true" className="dot-ground pointer-events-none absolute inset-0 opacity-25 [--dot:currentColor] [mask-image:linear-gradient(to_left,black,transparent_70%)]" />
          <div className="relative flex flex-col gap-10 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.14em] opacity-70">
                <T en="Let's work together">Mari bekerja sama</T>
              </p>
              <h2 id="cta-title" className="mt-4 max-w-[16ch] text-balance text-[clamp(2rem,4.6vw,3.5rem)] font-bold leading-[1.06] tracking-[-0.03em]">
                <T en="Have a plan you'd like to talk through?">Ada rencana yang ingin dibahas?</T>
              </h2>
              <p className="mt-4 max-w-[40ch] text-base leading-relaxed opacity-80 sm:text-lg">
                <T en="Tell the DigiJockeys team what you need.">Ceritakan kebutuhan Anda kepada tim DigiJockeys.</T>
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Button render={<Link href="/contact" />} size="lg" className="h-12 rounded-full bg-primary-foreground px-7 text-[15px] font-semibold text-primary hover:bg-primary-foreground/90">
                <T en="Contact DigiJockeys">Hubungi DigiJockeys</T>
                <ArrowRight className="size-4" />
              </Button>
              <Button render={<Link href="/services" />} size="lg" variant="outline" className="h-12 rounded-full border-primary-foreground/30 bg-transparent px-7 text-[15px] font-semibold text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground">
                <T en="View services">Lihat layanan</T>
              </Button>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
