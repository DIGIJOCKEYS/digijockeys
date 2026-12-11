import Link from 'next/link';
import { ArrowDown, Check } from 'lucide-react';
import { PageIntro, SectionHeading, ServiceCards, cardBase } from '@/components/website/sections/ContentSections';
import { Reveal } from '@/components/website/Motion';
import { T } from '@/components/website/i18n';
import { getServices } from '@/lib/supabase/public-data';
import { servicePillars } from '@/lib/services';
import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({
  title: 'Layanan Website, Desain & Pendampingan Akademik | DigiJockeys',
  description: 'Jelajahi katalog layanan DigiJockeys untuk kebutuhan website, desain kreatif, dan pendampingan akademik.',
  path: '/services',
  keywords: ['jasa pembuatan website', 'jasa desain grafis', 'pendampingan akademik', 'layanan DigiJockeys'],
});

export default async function ServicesPage() {
  const services = await getServices();

  return (
    <>
      <PageIntro
        eyebrow={<T en="Services">Layanan</T>}
        title={<T en="DigiJockeys services">Layanan DigiJockeys</T>}
        text={<T en="Pick a service area, then see what is available right now.">Pilih bidang layanan, lalu lihat pilihan yang tersedia saat ini.</T>}
      />

      <section aria-labelledby="areas-title" className="py-24 sm:py-32">
        <div className="container-site">
          <SectionHeading
            id="areas-title"
            eyebrow={<T en="Service areas">Bidang layanan</T>}
            title={<T en="Three main areas for different needs.">Tiga bidang utama untuk kebutuhan yang berbeda.</T>}
          />
          <div className="mt-12 grid gap-5 md:grid-cols-3">
            {servicePillars.map((pillar, index) => {
              const Icon = pillar.icon;
              return (
                <Reveal key={pillar.key} delay={index * 0.06} className="h-full">
                  <Link id={pillar.key} href="#katalog" className={`${cardBase} group flex h-full scroll-mt-28 flex-col p-7`}>
                    <div className="flex items-start justify-between">
                      <span className="flex size-12 items-center justify-center rounded-2xl bg-brand-accent/12 text-brand-accent transition-transform duration-300 group-hover:scale-105">
                        <Icon className="size-6" />
                      </span>
                      <span className="font-mono text-sm text-muted-foreground">0{index + 1}</span>
                    </div>
                    <p className="mt-8 text-sm font-medium text-muted-foreground">
                      <T en={pillar.tag.en}>{pillar.tag.id}</T>
                    </p>
                    <h3 className="mt-1.5 text-2xl font-bold tracking-tight text-foreground">
                      <T en={pillar.pillar.en}>{pillar.pillar.id}</T>
                    </h3>
                    <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
                      <T en={pillar.tagline.en}>{pillar.tagline.id}</T>
                    </p>
                    <ul className="mt-5 grid gap-2">
                      {pillar.examples.map((example) => (
                        <li key={example.id} className="flex items-center gap-2.5 text-[15px] text-foreground/85">
                          <Check className="size-4 text-brand-accent" aria-hidden="true" />
                          <T en={example.en}>{example.id}</T>
                        </li>
                      ))}
                    </ul>
                    <span className="mt-auto inline-flex items-center gap-2 pt-8 text-sm font-semibold text-foreground">
                      <span className="link-draw">
                        <T en="See available services">Lihat layanan tersedia</T>
                      </span>
                      <ArrowDown className="size-4 transition-transform duration-300 group-hover:translate-y-0.5" />
                    </span>
                  </Link>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      <section id="katalog" aria-labelledby="catalog-title" className="scroll-mt-20 border-t border-border py-24 sm:py-32">
        <div className="container-site">
          <SectionHeading id="catalog-title" eyebrow={<T en="Catalogue">Katalog</T>} title={<T en="Service catalogue">Katalog layanan</T>} />
          <div className="mt-12">
            <ServiceCards services={services} />
          </div>
        </div>
      </section>
    </>
  );
}
