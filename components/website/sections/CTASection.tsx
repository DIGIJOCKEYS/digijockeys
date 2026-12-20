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
    <section aria-labelledby="cta-title" className="py-10 sm:py-14">
      <div className="container-site">
        <Reveal className="relative overflow-hidden rounded-[2rem] bg-primary px-6 py-9 text-primary-foreground sm:px-12 sm:py-12">
          <div className="relative flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <h2 id="cta-title" className="max-w-[18ch] text-balance text-[clamp(1.9rem,4vw,3rem)] font-bold leading-[1.06] tracking-[-0.03em]">
                <T en="Have a plan you'd like to talk through?">Ada rencana yang ingin dibahas?</T>
              </h2>
              <p className="mt-4 max-w-[46ch] text-base leading-relaxed opacity-85 sm:text-lg">
                <T en="Tell us what you need, your deadline and any references. We help you choose the service that fits best.">Ceritakan kebutuhan, deadline, dan referensi Anda. Kami bantu menentukan layanan yang paling sesuai.</T>
              </p>
              <p className="mt-2 text-[15px] opacity-85">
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
