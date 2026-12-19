import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import AboutVideo from '@/components/website/AboutVideo';
import { T } from '@/components/website/i18n';

export default function AboutSection() {
  return (
    <section id="about" aria-labelledby="about-title" className="scroll-mt-16 border-t border-border py-14 sm:py-20">
      <div className="container-site">
        <AboutVideo compact>
          <h2 id="about-title" className="max-w-[14ch] text-balance text-[clamp(1.45rem,4vw,3rem)] font-bold leading-[1.15] tracking-[-0.03em] text-foreground">
            <T en="Meet DigiJockeys in 36 seconds.">Kenalan dengan DigiJockeys dalam 36 detik.</T>
          </h2>
          <Button render={<Link href="/about" />} variant="outline" className="mt-5 h-11 rounded-full bg-transparent px-5 text-sm font-semibold sm:mt-8 sm:h-12 sm:px-6 sm:text-[15px]">
            <T en="About us">Tentang kami</T>
            <ArrowRight className="size-4" />
          </Button>
        </AboutVideo>
      </div>
    </section>
  );
}
