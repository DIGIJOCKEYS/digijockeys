import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ReviewCards } from '@/components/website/sections/ContentSections';
import { Reveal } from '@/components/website/Motion';
import type { getTestimonials } from '@/lib/supabase/public-data';

type Review = Awaited<ReturnType<typeof getTestimonials>>[number];

export default function TestimonialsSection({ reviews = [] }: { reviews?: Review[] }) {
  return (
    <section
      id="testimonials"
      className="border-t border-border px-4 py-16 sm:px-6 sm:py-24"
    >
      <div className="mx-auto max-w-6xl">
        <Reveal className="mb-10 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-primary">
              Ulasan Pelanggan
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              Cerita dari pelanggan
            </h2>
          </div>
          <Button
            render={<Link href="/testimonials" />}
            variant="outline"
            className="w-fit rounded-xl border-border text-sm font-semibold transition-colors hover:border-primary/40 hover:text-primary"
          >
            Baca semua ulasan <ArrowRight className="size-4" />
          </Button>
        </Reveal>
        <ReviewCards reviews={reviews.slice(0, 3)} />
      </div>
    </section>
  );
}
