import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle } from '@/components/ui/card';
import { PageIntro, ServiceCards } from '@/components/website/sections/ContentSections';
import { servicePillars } from '@/components/website/sections/ServicesSection';
import { getServices } from '@/lib/supabase/public-data';
import { Reveal } from '@/components/website/Motion';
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
        eyebrow="LAYANAN"
        title="Layanan DigiJockeys"
        text="Pilih bidang layanan, lalu lihat pilihan yang tersedia saat ini."
      />

      <section className="px-4 py-16 sm:px-6 sm:py-24">
        <div className="mx-auto max-w-6xl">
          <div className="mb-10 text-center">
            <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              Pilih bidang layanan
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Tiga bidang utama untuk kebutuhan yang berbeda.
            </p>
          </div>

          <div className="grid gap-5 md:grid-cols-3">
            {servicePillars.map((pillar, index) => {
              const Icon = pillar.icon;
              return (
                <Reveal key={pillar.key} delay={index * 0.06} className="h-full">
                  <Card id={pillar.key} className="card-hover-border flex h-full flex-col justify-between rounded-2xl border border-border bg-card p-6">
                    <div>
                      <div className="flex items-center gap-3">
                        <span className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                          <Icon className="size-5" />
                        </span>
                        <span className="rounded-full border border-border px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground">
                          {pillar.tag}
                        </span>
                      </div>

                      <CardHeader className="p-0 pt-5">
                        <CardTitle className="text-lg font-bold tracking-tight text-foreground">
                          {pillar.pillar}
                        </CardTitle>
                        <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                          {pillar.tagline}
                        </p>
                      </CardHeader>
                    </div>

                    <div className="mt-6 border-t border-border pt-4">
                      <Button
                        render={<Link href="#katalog" />}
                        className="h-9 w-full rounded-lg bg-primary text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-90"
                      >
                        Lihat layanan tersedia
                        <ArrowRight className="size-3.5" />
                      </Button>
                    </div>
                  </Card>
                </Reveal>
              );
            })}
          </div>

          <div id="katalog" className="mt-16 scroll-mt-28 border-t border-border pt-12">
            <h2 className="mb-7 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">Katalog layanan</h2>
            <ServiceCards services={services} />
          </div>
        </div>
      </section>
    </>
  );
}
