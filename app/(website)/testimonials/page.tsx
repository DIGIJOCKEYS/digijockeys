import Link from 'next/link';
import { ArrowDown, Check, Images, MessageSquareQuote, ShieldCheck, Star } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { PageIntro, ReviewCards } from '@/components/website/sections/ContentSections';
import ProofGallery from '@/components/website/sections/ProofGallery';
import TestimonialForm from '@/components/website/sections/TestimonialForm';
import { Reveal } from '@/components/website/Motion';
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
        eyebrow="ULASAN & DOKUMENTASI"
        title="Pengalaman pelanggan dan bukti kerja"
        text="Baca ulasan pelanggan atau kirimkan pengalaman Anda. Dokumentasi pekerjaan tersedia di halaman ini."
      />

      {/* Submit review section */}
      <section id="bagikan-ulasan" className="scroll-mt-24 border-b border-border px-4 py-16 sm:px-6 sm:py-24">
        <div className="mx-auto grid max-w-6xl items-start gap-10 lg:grid-cols-2 lg:gap-16">
          <Reveal className="lg:sticky lg:top-32">
            <span className="flex size-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <MessageSquareQuote className="size-6" />
            </span>
            <p className="mt-5 text-xs font-semibold uppercase tracking-widest text-primary">Bagikan Cerita Anda</p>
            <h2 className="mt-2 text-3xl font-bold leading-tight tracking-tight text-foreground sm:text-4xl">
              Bagikan pengalaman Anda.
            </h2>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-muted-foreground">
              Ulasan ditinjau sebelum ditampilkan di website.
            </p>
            <div className="mt-5 flex flex-wrap gap-2 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5">
                <ShieldCheck className="size-3.5 text-primary" /> Ditinjau sebelum tayang
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5">
                <Star className="size-3.5 fill-amber-500 text-amber-500" /> Rating 1–5 bintang
              </span>
            </div>
            <Button
              render={<Link href="#hasil-testimoni" />}
              variant="ghost"
              className="mt-5 rounded-lg px-0 text-sm text-primary hover:bg-transparent hover:text-primary/80"
            >
              Lihat hasil testimoni <ArrowDown className="size-3.5" />
            </Button>
          </Reveal>

          <Reveal delay={0.08}>
            <Card className="overflow-hidden rounded-2xl border border-border bg-card">
              <CardHeader className="border-b border-border p-5 sm:p-6">
                <CardTitle className="text-lg font-bold">Kirim ulasan</CardTitle>
                <CardDescription className="text-sm text-muted-foreground">
                  Ceritakan pengalaman Anda menggunakan layanan DigiJockeys.
                </CardDescription>
              </CardHeader>
              <CardContent className="p-5 sm:p-6">
                <TestimonialForm services={services.map(({ id, name }) => ({ id, name }))} />
                <p className="mt-4 flex items-start gap-1.5 text-xs text-muted-foreground">
                  <Check className="mt-0.5 size-3 shrink-0 text-primary" />
                  Dengan mengirim ulasan, Anda mengizinkan DigiJockeys menampilkannya setelah proses verifikasi.
                </p>
              </CardContent>
            </Card>
          </Reveal>
        </div>
      </section>

      {/* Reviews list */}
      <section id="hasil-testimoni" className="border-b border-border px-4 py-16 sm:px-6 sm:py-24">
        <div className="mx-auto max-w-6xl">
          <div className="mb-10">
            <p className="text-xs font-semibold uppercase tracking-widest text-primary">
              Ulasan Pelanggan
            </p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              Ulasan pelanggan
            </h2>
          </div>
          <ReviewCards reviews={reviews} />
        </div>
      </section>

      {/* Proof gallery */}
      <section id="bukti-pengerjaan" className="px-4 py-16 sm:px-6 sm:py-24">
        <div className="mx-auto max-w-6xl">
          <div className="mb-10">
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-primary">
              <Images className="size-3.5" /> Dokumentasi Proyek
            </p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              Bukti pengerjaan
            </h2>
          </div>
          <ProofGallery proofs={proofs} />
        </div>
      </section>
    </>
  );
}
