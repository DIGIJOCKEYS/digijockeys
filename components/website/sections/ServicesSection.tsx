import Link from 'next/link';
import { ArrowRight, BookOpen, Code2, Palette, type LucideIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Reveal } from '@/components/website/Motion';
import { SectionHeading } from '@/components/website/sections/ContentSections';
import { T } from '@/components/website/i18n';
import { getServiceGroups } from '@/lib/supabase/public-data';

const icons: Record<string, LucideIcon> = { 'Digital & teknologi': Code2, 'Visual & konten': Palette, 'Riset & penulisan': BookOpen };

/** Every service in its category, one line each, with the lowest price from the admin. The same list as /services and the footer. */
export default async function ServicesSection() {
  const groups = await getServiceGroups();

  return (
    <section id="services" aria-labelledby="services-title" className="scroll-mt-16 border-t border-border py-10 sm:py-14">
      <div className="container-site">
        <SectionHeading
          id="services-title"
          title={<T en="What do you need help with?">Butuh bantuan apa?</T>}
          action={
            <Button render={<Link href="/services" />} variant="outline" className="h-12 rounded-full bg-transparent px-6 text-[15px] font-semibold">
              <T en="Compare all services">Bandingkan semua layanan</T>
              <ArrowRight className="size-4" />
            </Button>
          }
        />
        <div className="mt-6 grid items-start gap-4 sm:mt-8 lg:grid-cols-3 lg:gap-5">
          {groups.map((group, index) => {
            const Icon = icons[group.name] ?? Code2;
            return (
              <Reveal key={group.name} delay={index * 0.06} className="overflow-hidden rounded-3xl border border-border bg-card">
                <div className="flex items-center gap-3 px-5 pb-3 pt-5">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-accent/12 text-brand-accent">
                    <Icon className="size-5" aria-hidden="true" />
                  </span>
                  <h3 className="text-lg font-bold tracking-tight text-foreground"><T en={group.en}>{group.name}</T></h3>
                </div>
                <ul className="divide-y divide-border border-t border-border">
                  {group.services.map(({ id, label, href, from }) => (
                    <li key={id}>
                      <Link href={href} className="group flex min-h-14 items-center gap-3 px-5 py-2.5 transition-colors hover:bg-muted/60 focus-visible:outline-offset-[-3px]">
                        <span className="min-w-0 flex-1">
                          <span className="block text-[15px] font-semibold leading-snug text-foreground">{label}</span>
                          {from && <span className="block text-sm text-muted-foreground"><T en={from.en}>{from.id}</T></span>}
                        </span>
                        <ArrowRight className="size-4 shrink-0 text-muted-foreground transition-transform duration-300 group-hover:translate-x-1 group-hover:text-foreground" aria-hidden="true" />
                      </Link>
                    </li>
                  ))}
                </ul>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
