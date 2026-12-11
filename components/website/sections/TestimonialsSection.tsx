import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { EmptyNote, SectionHeading, type Review } from '@/components/website/sections/ContentSections';
import ReviewMarquee from '@/components/website/ReviewMarquee';
import { T } from '@/components/website/i18n';

export default function TestimonialsSection({ reviews }: { reviews: Review[] }) {
  return (
    <section id="testimonials" aria-labelledby="testimonials-title" className="border-t border-border py-24 sm:py-32">
      <div className="container-site">
        <SectionHeading
          id="testimonials-title"
          title={<T en="What our customers say.">Kata pelanggan kami.</T>}
          action={
            <Button render={<Link href="/testimonials" />} variant="outline" className="h-12 rounded-full bg-transparent px-6 text-[15px] font-semibold">
              <T en="Read all reviews">Baca semua ulasan</T>
              <ArrowRight className="size-4" />
            </Button>
          }
        />
        <div className="mt-12">
          {reviews.length ? (
            <ReviewMarquee reviews={reviews} />
          ) : (
            <EmptyNote
              title={<T en="No reviews to show yet.">Belum ada ulasan yang ditampilkan.</T>}
              text={<T en="Reviewed testimonials will appear here.">Ulasan yang sudah ditinjau akan muncul di sini.</T>}
            />
          )}
        </div>
      </div>
    </section>
  );
}
