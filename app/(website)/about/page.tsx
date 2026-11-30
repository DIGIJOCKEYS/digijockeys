import Link from 'next/link';
import { ArrowRight, MessageSquareCheck, SlidersHorizontal, Sparkles } from 'lucide-react';
import { PageIntro } from '@/components/website/sections/ContentSections';
import { Reveal } from '@/components/website/Motion';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({
  title: 'Tentang DigiJockeys | Studio Digital Kreatif',
  description: 'Kenali pendekatan DigiJockeys dalam mengerjakan solusi teknologi, desain kreatif, dan kebutuhan akademik.',
  path: '/about',
  keywords: ['tentang DigiJockeys', 'studio digital kreatif', 'solusi digital'],
});

const pillars = [
  {
    icon: SlidersHorizontal,
    number: '01',
    title: 'Fokus pada kebutuhan',
    text: 'Kami memahami tujuan sebelum menentukan pendekatan yang sesuai.',
  },
  {
    icon: MessageSquareCheck,
    number: '02',
    title: 'Komunikasi jelas',
    text: 'Ruang lingkup, progres, dan masukan dibahas secara terbuka.',
  },
  {
    icon: Sparkles,
    number: '03',
    title: 'Cermat pada detail',
    text: 'Fungsi, visual, dan kerapian diperhatikan selama pengerjaan.',
  },
];

export default function AboutPage() {
  return (
    <>
      <PageIntro eyebrow="TENTANG KAMI" title="Tentang DigiJockeys" text="Studio digital kreatif untuk kebutuhan teknologi, desain, dan akademik." />

      {/* Narrative */}
      <section className="px-4 py-16 sm:px-6 sm:py-24">
        <div className="mx-auto grid max-w-6xl items-start gap-8 lg:grid-cols-2 lg:gap-16">
          <Reveal className="lg:sticky lg:top-32">
            <p className="text-xs font-semibold uppercase tracking-widest text-primary">Pendekatan Kami</p>
            <h2 className="mt-3 text-3xl font-bold leading-tight tracking-tight text-foreground sm:text-4xl">
              Mulai dari memahami konteks.
            </h2>
          </Reveal>
          <Reveal delay={0.07}>
            <p className="max-w-lg text-base leading-relaxed text-muted-foreground sm:text-lg">
              Kami bekerja bersama individu, mahasiswa, dan bisnis untuk memperjelas kebutuhan sebelum menentukan langkah.
            </p>
          </Reveal>
        </div>
      </section>

      {/* Values */}
      <section className="border-y border-border px-4 py-16 sm:px-6 sm:py-24">
        <div className="mx-auto max-w-6xl">
          <Reveal className="mb-10 max-w-xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-primary">Prinsip Kerja</p>
            <h2 className="mt-3 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              Kolaborasi yang jelas dan cermat.
            </h2>
          </Reveal>
          <div className="grid gap-4 md:grid-cols-3">
            {pillars.map(({ icon: Icon, number, title, text }, index) => (
              <Reveal key={number} delay={index * 0.06} className="h-full">
                <Card className="card-hover-border h-full rounded-2xl border border-border bg-card p-6">
                  <CardContent className="p-0">
                    <div className="flex items-center justify-between">
                      <span className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                        <Icon className="size-5" />
                      </span>
                      <span className="font-mono text-xs text-muted-foreground/50">{number}</span>
                    </div>
                    <h3 className="mt-5 text-lg font-bold tracking-tight text-foreground">{title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{text}</p>
                  </CardContent>
                </Card>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="px-4 py-16 sm:px-6 sm:py-24">
        <Reveal className="mx-auto max-w-6xl">
          <div className="rounded-2xl border border-border bg-card px-6 py-10 sm:px-10 sm:py-14 md:flex md:items-center md:justify-between md:gap-8">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-primary">Kolaborasi Sekarang</p>
              <h2 className="mt-2 max-w-lg text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                Mari bahas kebutuhan Anda.
              </h2>
            </div>
            <Button
              render={<Link href="/contact" />}
              size="lg"
              className="mt-6 h-11 shrink-0 rounded-xl bg-primary px-7 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 md:mt-0"
            >
              Konsultasikan Kebutuhan Anda <ArrowRight className="size-4" />
            </Button>
          </div>
        </Reveal>
      </section>
    </>
  );
}
