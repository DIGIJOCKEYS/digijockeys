import { MessageSquareCheck, SlidersHorizontal, Sparkles } from 'lucide-react';
import { PageIntro } from '@/components/website/sections/ContentSections';
import CTASection from '@/components/website/sections/CTASection';
import AboutVideo from '@/components/website/AboutVideo';
import ScrollHighlight from '@/components/website/ScrollHighlight';
import { Reveal } from '@/components/website/Motion';
import { T } from '@/components/website/i18n';
import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({
  title: 'Tentang DigiJockeys | Jasa Website, Desain & Olah Data',
  description: 'Kenali DigiJockeys, penyedia jasa pembuatan website, desain grafis, bimbingan skripsi, dan olah data, beserta cara kami bekerja dengan klien.',
  path: '/about',
  keywords: ['tentang DigiJockeys', 'jasa pembuatan website', 'jasa desain grafis', 'jasa olah data'],
});

const principles = [
  {
    icon: SlidersHorizontal,
    title: { id: 'Fokus pada kebutuhan', en: 'Focused on your needs' },
    text: { id: 'Kami memahami tujuan sebelum menentukan pendekatan yang sesuai.', en: 'We understand the goal before choosing the right approach.' },
  },
  {
    icon: MessageSquareCheck,
    title: { id: 'Komunikasi jelas', en: 'Clear communication' },
    text: { id: 'Ruang lingkup, progres, dan masukan dibahas secara terbuka.', en: 'Scope, progress and feedback are discussed openly.' },
  },
  {
    icon: Sparkles,
    title: { id: 'Cermat pada detail', en: 'Careful with details' },
    text: { id: 'Fungsi, visual, dan kerapian diperhatikan selama pengerjaan.', en: 'Function, visuals and polish get attention throughout the work.' },
  },
];

export default function AboutPage() {
  return (
    <>
      <PageIntro
        title={<T en="About DigiJockeys">Tentang DigiJockeys</T>}
        text={<T en="A creative digital studio for technology, design and academic needs.">Studio digital kreatif untuk kebutuhan teknologi, desain, dan akademik.</T>}
      />

      <section aria-labelledby="approach-title" className="py-24 sm:py-32">
        <div className="container-site">
          <h2 id="approach-title" className="sr-only">
            <T en="Our approach">Pendekatan kami</T>
          </h2>
          <AboutVideo>
            <ScrollHighlight
              className="max-w-[26ch] text-balance text-[clamp(1.85rem,4.2vw,3.25rem)] font-semibold leading-[1.15] tracking-[-0.03em] text-foreground"
              id="Mulai dari memahami konteks. Kami bekerja bersama individu, mahasiswa, dan bisnis untuk memperjelas kebutuhan sebelum menentukan langkah."
              en="It starts with understanding the context. We work with individuals, students and businesses to clarify needs before choosing the next step."
            />
          </AboutVideo>
        </div>
      </section>

      {/* Pinned timeline: the heading stays put while the three principles scroll past it. */}
      <section aria-labelledby="principles-title" className="border-t border-border py-24 sm:py-32">
        <div className="container-site grid gap-12 lg:grid-cols-[1fr_1.2fr] lg:gap-20">
          <div className="lg:sticky lg:top-32 lg:self-start">
            <h2 id="principles-title" className="max-w-[16ch] text-balance text-[clamp(1.85rem,3.6vw,2.75rem)] font-bold leading-[1.1] tracking-[-0.03em] text-foreground">
              <T en="Clear, careful collaboration.">Kolaborasi yang jelas dan cermat.</T>
            </h2>
          </div>
          <ol className="relative grid gap-6 border-l border-border pl-8 sm:pl-12">
            {principles.map(({ icon: Icon, title, text }, index) => (
              <li key={title.id}>
                <Reveal className="relative">
                  <span aria-hidden="true" className="absolute -left-[calc(2rem+5px)] top-9 size-2.5 rounded-full bg-brand-accent ring-4 ring-background sm:-left-[calc(3rem+5px)]" />
                  <div className="card-hover-border rounded-3xl border border-border bg-card p-7 sm:p-9">
                    <div className="flex items-center justify-between">
                      <span className="flex size-12 items-center justify-center rounded-2xl bg-brand-accent/12 text-brand-accent">
                        <Icon className="size-6" />
                      </span>
                      <span className="font-mono text-sm text-muted-foreground">0{index + 1}</span>
                    </div>
                    <h3 className="mt-8 text-2xl font-bold tracking-tight text-foreground">
                      <T en={title.en}>{title.id}</T>
                    </h3>
                    <p className="mt-3 max-w-[44ch] text-base leading-relaxed text-muted-foreground">
                      <T en={text.en}>{text.id}</T>
                    </p>
                  </div>
                </Reveal>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <CTASection />
    </>
  );
}
