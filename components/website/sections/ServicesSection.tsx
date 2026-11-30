import Link from 'next/link';
import { ArrowRight, Code2, Palette, GraduationCap } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle } from '@/components/ui/card';
import { Reveal } from '@/components/website/Motion';

export const servicePillars = [
  {
    key: 'digital-tech',
    pillar: 'Digital & teknologi',
    tag: 'Website & sistem',
    icon: Code2,
    tagline: 'Website dan sistem digital untuk kebutuhan bisnis maupun personal.',
  },
  {
    key: 'creative-design',
    pillar: 'Desain kreatif',
    tag: 'Visual & konten',
    icon: Palette,
    tagline: 'Materi visual yang mendukung identitas dan komunikasi Anda.',
  },
  {
    key: 'academic-support',
    pillar: 'Pendampingan akademik',
    tag: 'Riset & penulisan',
    icon: GraduationCap,
    tagline: 'Dukungan untuk riset, analisis data, dan penyiapan dokumen akademik.',
  },
];

export default function ServicesSection() {
  return (
    <section id="services" className="scroll-mt-24 px-4 py-20 sm:px-6 sm:py-28">
      <div className="mx-auto max-w-6xl">
        {/* Section Header */}
        <Reveal className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-semibold uppercase tracking-widest text-primary">
            Layanan
          </p>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Tiga bidang, satu langkah awal.
          </h2>
          <p className="mt-3 text-base text-muted-foreground">
            Pilih bidang yang paling dekat dengan kebutuhan Anda.
          </p>
        </Reveal>

        {/* Cards */}
        <div className="mt-12 grid gap-5 md:grid-cols-3">
          {servicePillars.map((pillar, index) => {
            const Icon = pillar.icon;
            return (
              <Reveal key={pillar.key} delay={index * 0.07} className="h-full">
                <Card className="card-hover-border flex h-full flex-col justify-between rounded-2xl border border-border bg-card p-6">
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
                      render={<Link href={`/services#${pillar.key}`} />}
                      variant="ghost"
                      className="h-9 w-full rounded-lg text-xs font-semibold text-primary hover:bg-primary/5"
                    >
                      Jelajahi bidang ini
                      <ArrowRight className="size-3.5" />
                    </Button>
                  </div>
                </Card>
              </Reveal>
            );
          })}
        </div>

        {/* CTA */}
        <Reveal delay={0.22} className="mt-10 text-center">
          <Button
            render={<Link href="/services" />}
            size="lg"
            className="h-11 rounded-xl bg-primary px-7 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
          >
            Lihat katalog layanan
            <ArrowRight className="size-4" />
          </Button>
        </Reveal>
      </div>
    </section>
  );
}
