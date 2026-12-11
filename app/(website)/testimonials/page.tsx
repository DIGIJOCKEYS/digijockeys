import Link from 'next/link';
import { ArrowDown, Check, MessageSquareQuote, ShieldCheck, Star } from 'lucide-react';
import { PageIntro, ReviewCards, SectionHeading } from '@/components/website/sections/ContentSections';
import ProofGallery from '@/components/website/sections/ProofGallery';
import TestimonialForm from '@/components/website/sections/TestimonialForm';
import { Reveal } from '@/components/website/Motion';
import { T } from '@/components/website/i18n';
import { getProofs, getServices, getTestimonials } from '@/lib/supabase/public-data';
import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({
  title: 'Testimoni & Bukti Pengerjaan DigiJockeys',
  description: 'Baca ulasan pelanggan dan lihat dokumentasi pekerjaan DigiJockeys.',
  path: '/testimonials',
  keywords: ['testimoni DigiJockeys', 'bukti pengerjaan', 'ulasan pelanggan', 'review layanan digital'],
});

export default async function TestimonialsPage() {
  const [reviews, services, proofs] = await Promise.all([getTestimonials(), getServices(), getProofs()]);

  return (
    <>
      <PageIntro
        eyebrow={<T en="Reviews & documentation">Ulasan & dokumentasi</T>}
        title={<T en="Customer experiences and proof of work">Pengalaman pelanggan dan bukti kerja</T>}
        text={
          <T en="Read customer reviews or share your own experience. Project documentation is on this page too.">
            Baca ulasan pelanggan atau kirimkan pengalaman Anda. Dokumentasi pekerjaan tersedia di halaman ini.
          </T>
        }
      />

      <section id="hasil-testimoni" aria-labelledby="reviews-title" className="scroll-mt-20 py-24 sm:py-32">
        <div className="container-site">
          <SectionHeading id="reviews-title" eyebrow={<T en="Customer reviews">Ulasan pelanggan</T>} title={<T en="What customers say.">Kata pelanggan.</T>} />
          <Reveal className="mt-12">
            <ReviewCards reviews={reviews} />
          </Reveal>
        </div>
      </section>

      <section id="bagikan-ulasan" aria-labelledby="share-title" className="scroll-mt-20 border-t border-border py-24 sm:py-32">
        <div className="container-site grid items-start gap-12 lg:grid-cols-2 lg:gap-20">
          <Reveal className="lg:sticky lg:top-32">
            <span className="flex size-12 items-center justify-center rounded-2xl bg-brand-accent/12 text-brand-accent">
              <MessageSquareQuote className="size-6" aria-hidden="true" />
            </span>
            <p className="eyebrow mt-6">
              <T en="Share your story">Bagikan cerita Anda</T>
            </p>
            <h2 id="share-title" className="mt-5 max-w-[16ch] text-balance text-[clamp(1.85rem,3.6vw,2.75rem)] font-bold leading-[1.1] tracking-[-0.03em] text-foreground">
              <T en="Share your experience.">Bagikan pengalaman Anda.</T>
            </h2>
            <p className="mt-4 max-w-[40ch] text-base leading-relaxed text-muted-foreground">
              <T en="Reviews are checked before they appear on the website.">Ulasan ditinjau sebelum ditampilkan di website.</T>
            </p>
            <ul className="mt-6 flex flex-wrap gap-2 text-sm text-muted-foreground">
              <li className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5">
                <ShieldCheck className="size-4 text-brand-accent" aria-hidden="true" /> <T en="Checked before publishing">Ditinjau sebelum tayang</T>
              </li>
              <li className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5">
                <Star className="size-4 fill-amber-500 text-amber-500" aria-hidden="true" /> <T en="1–5 star rating">Rating 1–5 bintang</T>
              </li>
            </ul>
            <Link href="#bukti-pengerjaan" className="mt-6 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-foreground">
              <span className="link-draw">
                <T en="See proof of work">Lihat bukti pengerjaan</T>
              </span>
              <ArrowDown className="size-4" />
            </Link>
          </Reveal>

          <Reveal delay={0.08} className="rounded-3xl border border-border bg-card p-6 sm:p-8">
            <h3 className="text-xl font-bold tracking-tight text-foreground">
              <T en="Send a review">Kirim ulasan</T>
            </h3>
            <p className="mt-1 text-[15px] text-muted-foreground">
              <T en="Tell us about your experience with DigiJockeys.">Ceritakan pengalaman Anda menggunakan layanan DigiJockeys.</T>
            </p>
            <div className="mt-6 border-t border-border pt-6">
              <TestimonialForm services={services.map(({ id, name }) => ({ id, name }))} />
            </div>
            <p className="mt-4 flex items-start gap-1.5 text-sm text-muted-foreground">
              <Check className="mt-0.5 size-4 shrink-0 text-brand-accent" aria-hidden="true" />
              <T en="By sending a review, you allow DigiJockeys to show it after verification.">
                Dengan mengirim ulasan, Anda mengizinkan DigiJockeys menampilkannya setelah proses verifikasi.
              </T>
            </p>
          </Reveal>
        </div>
      </section>

      <section id="bukti-pengerjaan" aria-labelledby="proofs-title" className="scroll-mt-20 border-t border-border py-24 sm:py-32">
        <div className="container-site">
          <SectionHeading id="proofs-title" eyebrow={<T en="Project documentation">Dokumentasi proyek</T>} title={<T en="Proof of work">Bukti pengerjaan</T>} />
          <div className="mt-12">
            <ProofGallery proofs={proofs} />
          </div>
        </div>
      </section>
    </>
  );
}
