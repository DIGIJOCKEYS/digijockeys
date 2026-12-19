import { Handshake, LockKeyhole, PencilLine } from 'lucide-react';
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

// Short forms of the terms and privacy policy (/admin/pages); keep them in step.
const principles = [
  {
    icon: Handshake,
    title: { id: 'Disepakati di awal', en: 'Agreed up front' },
    text: { id: 'Isi pekerjaan, harga, dan waktunya disepakati lewat WhatsApp sebelum Anda membayar DP 50%.', en: 'We agree on the work, price and timeline on WhatsApp before you pay the 50% deposit.' },
  },
  {
    icon: PencilLine,
    title: { id: 'Revisi gratis sesuai kesepakatan', en: 'Free revisions within the agreement' },
    text: { id: 'Kalau ada pekerjaan tambahan, biayanya kami sampaikan dulu sebelum dikerjakan.', en: 'If something extra comes up, we tell you the cost before doing it.' },
  },
  {
    icon: LockKeyhole,
    title: { id: 'Data dan naskah dijaga', en: 'Your files stay private' },
    text: { id: 'File Anda hanya dipakai untuk pesanan Anda, lalu dihapus setelah masa revisi atau garansinya selesai.', en: 'We only use your files for your order and delete them once the revision or warranty period ends.' },
  },
];

export default function AboutPage() {
  return (
    <>
      <PageIntro
        title={<T en="About DigiJockeys">Tentang DigiJockeys</T>}
        text={<T en="Websites, design and academic support since 2024, with 40+ clients helped so far.">Jasa website, desain, dan pendampingan akademik sejak 2024. Sudah membantu 40+ klien.</T>}
      />

      <section aria-labelledby="approach-title" className="py-14 sm:py-20">
        <div className="container-site">
          <h2 id="approach-title" className="sr-only">
            <T en="Our approach">Pendekatan kami</T>
          </h2>
          <AboutVideo>
            <ScrollHighlight
              className="max-w-[26ch] text-balance text-[clamp(1.85rem,4.2vw,3.25rem)] font-semibold leading-[1.15] tracking-[-0.03em] text-foreground"
              id="Kami bekerja dengan usaha, mahasiswa, dan perorangan. Anda tahu isi pekerjaan, harga, dan waktunya sebelum kami mulai."
              en="We work with businesses, students and individuals. You know the work, the price and the timeline before we start."
            />
          </AboutVideo>
        </div>
      </section>

      {/* Pinned timeline: the heading stays put while the three principles scroll past it. */}
      <section aria-labelledby="principles-title" className="border-t border-border py-14 sm:py-20">
        <div className="container-site grid gap-8 lg:grid-cols-[1fr_1.2fr] lg:gap-20">
          <div className="lg:sticky lg:top-32 lg:self-start">
            <h2 id="principles-title" className="max-w-[16ch] text-balance text-[clamp(1.85rem,3.6vw,2.75rem)] font-bold leading-[1.1] tracking-[-0.03em] text-foreground">
              <T en="What you can expect from us">Yang bisa Anda harapkan</T>
            </h2>
          </div>
          <ol className="relative grid gap-4 border-l border-border pl-8 sm:pl-12">
            {principles.map(({ icon: Icon, title, text }, index) => (
              <li key={title.id}>
                <Reveal className="relative">
                  <span aria-hidden="true" className="absolute -left-[calc(2rem+5px)] top-9 size-2.5 rounded-full bg-brand-accent ring-4 ring-background sm:-left-[calc(3rem+5px)]" />
                  <div className="card-hover-border rounded-3xl border border-border bg-card p-5 sm:p-8">
                    <div className="flex items-center justify-between">
                      <span className="flex size-12 items-center justify-center rounded-2xl bg-brand-accent/12 text-brand-accent">
                        <Icon className="size-6" />
                      </span>
                      <span className="font-mono text-sm text-muted-foreground">0{index + 1}</span>
                    </div>
                    <h3 className="mt-5 text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                      <T en={title.en}>{title.id}</T>
                    </h3>
                    <p className="mt-2 max-w-[48ch] text-base leading-relaxed text-muted-foreground">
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
