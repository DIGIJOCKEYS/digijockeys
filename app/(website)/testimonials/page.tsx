import Link from 'next/link';
import { PencilLine } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PageIntro, ReviewCards, SectionHeading } from '@/components/website/sections/ContentSections';
import CTASection from '@/components/website/sections/CTASection';
import ProofGallery from '@/components/website/sections/ProofGallery';
import { Reveal } from '@/components/website/Motion';
import { T } from '@/components/website/i18n';
import { getProofs, getSiteSettings, getTestimonials } from '@/lib/supabase/public-data';
import { reviewPath } from '@/lib/reviews';
import { pageMetadata, reviewData } from '@/lib/seo';

export const metadata = pageMetadata({
  title: 'Testimoni Jasa Website, Desain & Skripsi | DigiJockeys',
  description: 'Baca ulasan pelanggan dan lihat bukti pengerjaan jasa website, desain, dan bimbingan akademik DigiJockeys.',
  path: '/testimonials',
  keywords: ['testimoni DigiJockeys', 'bukti pengerjaan', 'ulasan pelanggan', 'review layanan digital'],
});

export default async function TestimonialsPage() {
  const [reviews, proofs, settings] = await Promise.all([getTestimonials(), getProofs(), getSiteSettings()]);

  return (
    <>
      <PageIntro
        title={<T en="Customer reviews">Ulasan pelanggan</T>}
        text={
          <T en="What people say after using our services.">
            Pengalaman mereka setelah memakai layanan kami.
          </T>
        }
      />

      <section id="hasil-testimoni" aria-label="Ulasan" className="scroll-mt-20 py-8 sm:py-11">
        <div className="container-site">
          <Reveal>
            <ReviewCards reviews={reviews} />
          </Reveal>
        </div>
      </section>

      <section id="bagikan-ulasan" aria-labelledby="share-title" className="scroll-mt-20 border-t border-border py-8 sm:py-11">
        <div className="container-site flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 id="share-title" className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl"><T en="Ordered from us before?">Pernah pesan di sini?</T></h2>
            <p className="mt-2 text-base text-muted-foreground"><T en="Your experience helps the next client.">Pengalaman Anda membantu calon klien berikutnya.</T></p>
          </div>
          <Button render={<Link href={reviewPath()} />} className="h-12 rounded-full px-6 text-[15px] font-semibold">
            <PencilLine className="size-4" aria-hidden="true" />
            <T en="Write a review">Tulis ulasan</T>
          </Button>
        </div>
      </section>

      {proofs.length > 0 && (
        <section id="bukti-pengerjaan" aria-labelledby="proofs-title" className="scroll-mt-20 border-t border-border py-10 sm:py-14">
          <div className="container-site">
            <SectionHeading id="proofs-title" title={<T en="Proof of work">Bukti pengerjaan</T>} />
            <div className="mt-6 sm:mt-8">
              <ProofGallery proofs={proofs} number={settings.whatsapp || settings.phone_number} />
            </div>
          </div>
        </section>
      )}

      <CTASection />
      {reviews.length > 0 && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: reviewData(reviews) }} />}
    </>
  );
}
