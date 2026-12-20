import Link from 'next/link';
import { ArrowRight, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { SectionHeading } from '@/components/website/sections/ContentSections';
import { Reveal } from '@/components/website/Motion';
import { T } from '@/components/website/i18n';
import { formatPrice, type PackageKey } from '@/lib/service-packages';
import { getWhatsAppUrl, pageMessage } from '@/lib/social';
import { serviceData } from '@/lib/seo';
import { getServicePrices } from '@/lib/supabase/public-data';

// One card per row on tablets: name, price and button on the left, what you get on the right.
const splitOnTablet = 'md:max-lg:grid md:max-lg:grid-cols-2 md:max-lg:gap-x-12 md:max-lg:gap-y-6';

/** Price cards with a WhatsApp button each, then short notes. Shared by the service detail pages; both are edited in /admin/services/prices. */
export default async function ServicePackages({ page, path, name, number }: {
  page: PackageKey;
  /** This page's address: picks the WhatsApp message. */
  path: string;
  /** The service's name for search engines. */
  name: string;
  number: string | null;
}) {
  const { packages, notes } = await getServicePrices(page);
  const threeAcross = packages.length % 3 === 0 || packages.length > 4;
  return (
    <section aria-labelledby="price-title" className="py-10 sm:py-14">
      <div className="container-site">
        <SectionHeading id="price-title" title={<T en="Price and timeline">Harga dan waktu pengerjaan</T>} />
        <div className={`mt-6 grid gap-5 sm:mt-8 ${threeAcross ? 'lg:grid-cols-3' : 'md:grid-cols-2'}`}>
          {packages.map((item, index) => {
            const href = getWhatsAppUrl(number, pageMessage(path, item.name));
            const price = formatPrice(item.price);
            const examples = (list: string[]) => list.map((example, position) => (
              <li key={position} className="flex items-start gap-2.5 text-[15px] leading-snug text-foreground/85">
                <Check className="mt-0.5 size-4 shrink-0 text-brand-accent" aria-hidden="true" />
                {example}
              </li>
            ));
            return (
              <Reveal key={index} delay={index * 0.06} className={`flex h-full flex-col rounded-3xl border border-border bg-card p-6 sm:p-7 ${threeAcross ? splitOnTablet : ''}`}>
                <div>
                <h3 className="text-2xl font-bold tracking-tight text-foreground">
                  <T en={item.name_en || item.name}>{item.name}</T>
                </h3>
                <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground lg:min-h-[3.25em]">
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
                </div>
                <div className={threeAcross ? 'md:max-lg:row-span-2' : ''}>
                {item.facts.length > 0 && <dl className="mt-6 grid gap-3 border-y border-border py-5 text-[15px] md:max-lg:mt-0 md:max-lg:border-t-0 md:max-lg:pt-0">
                  {item.facts.map((fact, position) => (
                    <div key={position} className="flex justify-between gap-4">
                      <dt className="text-muted-foreground"><T en={fact.label_en || fact.label}>{fact.label}</T></dt>
                      <dd className="text-right font-semibold text-foreground"><T en={fact.value_en || fact.value}>{fact.value}</T></dd>
                    </div>
                  ))}
                </dl>}
                {item.examples.length > 0 && <div className="mb-7 mt-5 md:max-lg:mb-0">
                  <p className="text-[15px] font-semibold text-foreground"><T en="What you get">Yang Anda dapat</T></p>
                  <ul className="mt-3 grid gap-2">
                    <T en={examples(item.examples_en.length ? item.examples_en : item.examples)}>{examples(item.examples)}</T>
                  </ul>
                </div>}
                </div>
                <Button
                  render={href ? <a href={href} target="_blank" rel="noreferrer" /> : <Link href="/contact" />}
                  className="mt-auto h-12 w-full rounded-full text-[15px] font-semibold"
                >
                  <T en="Chat on WhatsApp">Konsultasi via WhatsApp</T>
                  <span className="sr-only">: <T en={item.name_en || item.name}>{item.name}</T></span>
                  <ArrowRight className="size-4" />
                </Button>
              </Reveal>
            );
          })}
        </div>

        {notes.length > 0 && <dl className="mt-10 grid gap-6 sm:mt-12 sm:grid-cols-2 sm:gap-x-8 lg:grid-cols-3 lg:gap-x-10">
          {notes.map((note, index) => (
            <div key={index} className="border-t border-border pt-5">
              <dt className="text-lg font-bold tracking-tight text-foreground"><T en={note.title_en || note.title}>{note.title}</T></dt>
              <dd className="mt-2 text-[15px] leading-relaxed text-muted-foreground"><T en={note.text_en || note.text}>{note.text}</T></dd>
            </div>
          ))}
        </dl>}
      </div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serviceData({ name, path, packages }) }} />
    </section>
  );
}
