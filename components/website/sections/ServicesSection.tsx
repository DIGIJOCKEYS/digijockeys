import Link from 'next/link';
import { ArrowRight, ChartColumn, Code2, FileText, Palette, Presentation, type LucideIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Reveal } from '@/components/website/Motion';
import { SectionHeading } from '@/components/website/sections/ContentSections';
import { T } from '@/components/website/i18n';
import { fromPrice, type PackageKey } from '@/lib/service-packages';
import { getServicePrices } from '@/lib/supabase/public-data';

const needs: Array<{ prices: PackageKey; href: string; icon: LucideIcon; id: string; en: string }> = [
  { prices: 'packages-website', href: '/services/pembuatan-website', icon: Code2, id: 'Buat website', en: 'A website' },
  { prices: 'packages-thesis', href: '/services/bimbingan-skripsi-olah-data', icon: ChartColumn, id: 'Skripsi dan olah data', en: 'Thesis and data analysis' },
  { prices: 'packages-cv', href: '/services/pembuatan-cv-ats', icon: FileText, id: 'CV ATS', en: 'An ATS CV' },
  { prices: 'packages-ppt', href: '/services/pembuatan-ppt', icon: Presentation, id: 'PPT', en: 'Presentation slides' },
  { prices: 'packages-design', href: '/services/desain-grafis-feed-instagram', icon: Palette, id: 'Desain dan feed Instagram', en: 'Design and Instagram feed' },
];

/** What visitors come for, one line each, with the lowest price from the admin. */
export default async function ServicesSection() {
  const rows = await Promise.all(
    needs.map(async (need) => ({ ...need, from: fromPrice((await getServicePrices(need.prices)).packages) }))
  );

  return (
    <section id="services" aria-labelledby="services-title" className="scroll-mt-16 border-t border-border py-14 sm:py-20">
      <div className="container-site grid items-start gap-8 lg:grid-cols-[1fr_1.6fr] lg:gap-12">
        <SectionHeading id="services-title" title={<T en="What do you need help with?">Butuh bantuan apa?</T>} />
        <Reveal>
          <ul className="divide-y divide-border overflow-hidden rounded-3xl border border-border bg-card">
            {rows.map(({ href, icon: Icon, id, en, from }) => (
              <li key={href}>
                <Link href={href} className="group flex min-h-18 items-center gap-4 px-4 py-3.5 transition-colors hover:bg-muted/60 focus-visible:outline-offset-[-3px] sm:px-6">
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-brand-accent/12 text-brand-accent">
                    <Icon className="size-5" aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1 sm:flex sm:items-center sm:justify-between sm:gap-4">
                    <span className="block text-base font-bold tracking-tight text-foreground sm:text-lg"><T en={en}>{id}</T></span>
                    {from && <span className="block text-sm text-muted-foreground"><T en={from.en}>{from.id}</T></span>}
                  </span>
                  <ArrowRight className="size-4 shrink-0 text-muted-foreground transition-transform duration-300 group-hover:translate-x-1 group-hover:text-foreground" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
          <Button render={<Link href="/services" />} variant="outline" className="mt-5 h-12 w-full rounded-full bg-transparent px-6 text-[15px] font-semibold sm:w-auto">
            <T en="See all services">Lihat semua layanan</T>
            <ArrowRight className="size-4" />
          </Button>
        </Reveal>
      </div>
    </section>
  );
}
