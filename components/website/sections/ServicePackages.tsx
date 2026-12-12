import Link from 'next/link';
import { ArrowRight, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { SectionHeading } from '@/components/website/sections/ContentSections';
import { Reveal } from '@/components/website/Motion';
import { T } from '@/components/website/i18n';
import { formatPrice, type PackageKey } from '@/lib/service-packages';
import { getWhatsAppUrl } from '@/lib/social';
import { getServicePrices } from '@/lib/supabase/public-data';

/** Price cards with a WhatsApp button each, then short notes. Shared by the service detail pages; both are edited in /admin/services/prices. */
export default async function ServicePackages({ page, topic, number }: {
  page: PackageKey;
  /** Fills the WhatsApp message: "saya ingin konsultasi {topic}: {package}." */
  topic: string;
  number: string | null;
}) {
  const { packages, notes } = await getServicePrices(page);
  return (
    <section aria-labelledby="price-title" className="py-24 sm:py-32">
      <div className="container-site">
        <SectionHeading id="price-title" title={<T en="Price and timeline">Gambaran harga dan waktu</T>} />
        <div className={`mt-12 grid gap-5 ${packages.length % 3 === 0 || packages.length > 4 ? 'lg:grid-cols-3' : 'md:grid-cols-2'}`}>
          {packages.map((item, index) => {
            const href = getWhatsAppUrl(number, `Halo Admin Digijockeys👋, saya ingin konsultasi ${topic}: ${item.name}.`);
            const price = formatPrice(item.price);
            const examples = (list: string[]) => list.map((example, position) => (
              <li key={position} className="flex items-center gap-2.5 text-[15px] text-foreground/85">
                <Check className="size-4 shrink-0 text-brand-accent" aria-hidden="true" />
                {example}
              </li>
            ));
            return (
              <Reveal key={index} delay={index * 0.06} className="flex h-full flex-col rounded-3xl border border-border bg-card p-7">
                <h3 className="text-2xl font-bold tracking-tight text-foreground">
                  <T en={item.name_en || item.name}>{item.name}</T>
                </h3>
                <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground lg:min-h-[4.5em]">
                  <T en={item.text_en || item.text}>{item.text}</T>
                </p>
                <p className="mt-6">
                  <span className="block text-sm text-muted-foreground">
                    <T en="Starting from">Mulai dari</T>
                  </span>
                  <span className="text-3xl font-bold tracking-tight text-foreground">
                    <T en={price.en}>{price.id}</T>
                  </span>
                  {item.unit && <span className="text-[15px] text-muted-foreground"> <T en={item.unit_en || item.unit}>{item.unit}</T></span>}
                </p>
                {item.facts.length > 0 && <dl className="mt-6 grid gap-3 border-y border-border py-5 text-[15px]">
                  {item.facts.map((fact, position) => (
                    <div key={position} className="flex justify-between gap-4">
                      <dt className="text-muted-foreground"><T en={fact.label_en || fact.label}>{fact.label}</T></dt>
                      <dd className="text-right font-semibold text-foreground"><T en={fact.value_en || fact.value}>{fact.value}</T></dd>
                    </div>
                  ))}
                </dl>}
                <ul className="mb-8 mt-5 grid gap-2">
                  <T en={examples(item.examples_en.length ? item.examples_en : item.examples)}>{examples(item.examples)}</T>
                </ul>
                <Button
                  render={href ? <a href={href} target="_blank" rel="noreferrer" /> : <Link href="/contact" />}
                  className="mt-auto h-12 w-full rounded-full text-[15px] font-semibold"
                >
                  <T en="Discuss on WhatsApp">Konsultasi via WhatsApp</T>
                  <span className="sr-only">: <T en={item.name_en || item.name}>{item.name}</T></span>
                  <ArrowRight className="size-4" />
                </Button>
              </Reveal>
            );
          })}
        </div>

        {notes.length > 0 && <dl className="mt-16 grid gap-8 md:grid-cols-3 md:gap-10">
          {notes.map((note, index) => (
            <div key={index} className="border-t border-border pt-5">
              <dt className="text-lg font-bold tracking-tight text-foreground"><T en={note.title_en || note.title}>{note.title}</T></dt>
              <dd className="mt-2 text-[15px] leading-relaxed text-muted-foreground"><T en={note.text_en || note.text}>{note.text}</T></dd>
            </div>
          ))}
        </dl>}
      </div>
    </section>
  );
}
