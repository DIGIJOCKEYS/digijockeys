import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Reveal } from '@/components/website/Motion';
import WhatsAppLink from '@/components/website/WhatsAppLink';
import { T } from '@/components/website/i18n';
import { getSiteSettings } from '@/lib/supabase/public-data';

const links = {
  services: { href: '/services', id: 'Lihat layanan', en: 'View services' },
  portfolio: { href: '/portfolio', id: 'Lihat portofolio', en: 'See the portfolio' },
};

/** Closing band of a page. `secondary` picks where the second button goes. */
export default async function CTASection({ secondary = 'services' }: { secondary?: keyof typeof links }) {
  const settings = await getSiteSettings();
  const link = links[secondary];
  return (
    <section aria-labelledby="cta-title" className="py-14 sm:py-20">
      <div className="container-site">
        <Reveal className="relative overflow-hidden rounded-[2rem] bg-primary px-6 py-10 text-primary-foreground sm:px-14 sm:py-16">
          <div className="relative flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <h2 id="cta-title" className="max-w-[16ch] text-balance text-[clamp(2rem,4.6vw,3.5rem)] font-bold leading-[1.06] tracking-[-0.03em]">
                <T en="Have a plan you'd like to talk through?">Ada rencana yang ingin dibahas?</T>
              </h2>
              <p className="mt-4 max-w-[40ch] text-base leading-relaxed opacity-80 sm:text-lg">
                <T en="Free consultation. We reply within 24 hours, every day.">Konsultasi gratis. Dibalas di bawah 24 jam, setiap hari.</T>
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Button render={<WhatsAppLink number={settings.whatsapp || settings.phone_number} />} size="lg" className="h-12 rounded-full bg-primary-foreground px-7 text-[15px] font-semibold text-(--primary) hover:bg-primary-foreground/90">
                <T en="Chat on WhatsApp">Konsultasi via WhatsApp</T>
                <ArrowRight className="size-4" />
              </Button>
              <Button render={<Link href={link.href} />} size="lg" variant="outline" className="h-12 rounded-full border-primary-foreground/30 bg-transparent px-7 text-[15px] font-semibold text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground">
                <T en={link.en}>{link.id}</T>
              </Button>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
