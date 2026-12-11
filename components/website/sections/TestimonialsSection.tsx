import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ReviewCards, SectionHeading } from '@/components/website/sections/ContentSections';
import { Reveal } from '@/components/website/Motion';
import { T } from '@/components/website/i18n';
import type { getTestimonials } from '@/lib/supabase/public-data';

type Review = Awaited<ReturnType<typeof getTestimonials>>[number];

export default function TestimonialsSection({ reviews = [] }: { reviews?: Review[] }) {
  return (
    <section id="testimonials" aria-labelledby="testimonials-title" className="border-t border-border py-24 sm:py-32">
      <div className="container-site">
        <SectionHeading
          id="testimonials-title"
          eyebrow={<T en="Customer reviews">Ulasan pelanggan</T>}
          title={<T en="Stories from our customers.">Cerita dari pelanggan.</T>}
          action={
            <Button render={<Link href="/testimonials" />} variant="outline" className="h-12 rounded-full bg-transparent px-6 text-[15px] font-semibold">
              <T en="Read all reviews">Baca semua ulasan</T>
              <ArrowRight className="size-4" />
            </Button>
          }
        />
        <Reveal className="mt-12">
          <ReviewCards reviews={reviews.slice(0, 3)} />
        </Reveal>
      </div>
    </section>
  );
}
