import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { Suspense } from 'react';
import { ArrowLeft } from 'lucide-react';
import { LanguageMenu, ThemeSwitch } from '@/components/website/layout/SiteToggles';
import TestimonialForm from '@/components/website/sections/TestimonialForm';
import { T } from '@/components/website/i18n';
import { pageMetadata } from '@/lib/seo';
import { getServices } from '@/lib/supabase/public-data';

export const metadata: Metadata = {
  ...pageMetadata({ title: 'Tulis Ulasan | DigiJockeys', description: 'Ceritakan pengalaman Anda memakai layanan DigiJockeys.', path: '/ulasan' }),
  robots: { index: false, follow: true }, // for clients who get the link, not for search results
};

/** Only the review form: the link a client gets. ?layanan=<service> chooses the service (lib/reviews.ts). */
export default async function ReviewPage() {
  const services = (await getServices()).map(({ id, name }) => ({ id, name }));

  return (
    <div className="flex min-h-[100svh] flex-col">
      <header className="mx-auto flex w-full max-w-lg items-center justify-between px-5 pt-4">
        <Link href="/" className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground">
          <ArrowLeft className="size-4" aria-hidden="true" />
          <T en="Back to website">Ke website</T>
        </Link>
        <div className="flex items-center">
          <LanguageMenu />
          <ThemeSwitch />
        </div>
      </header>

      <main id="main-content" className="mx-auto w-full max-w-lg flex-1 px-5 pb-12 pt-5 sm:pt-8">
        <div className="flex items-center gap-4">
          <Image src="/logo.png" alt="" width={56} height={56} priority className="size-14 shrink-0 rounded-2xl ring-1 ring-border" />
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl"><T en="Write a review">Tulis ulasan</T></h1>
            <p className="mt-1 text-[15px] leading-snug text-muted-foreground"><T en="How was working with DigiJockeys?">Bagaimana pengalaman Anda bersama DigiJockeys?</T></p>
          </div>
        </div>
        <div className="mt-6 rounded-3xl border border-border bg-card p-5 sm:mt-8 sm:p-8">
          <Suspense fallback={<div className="h-[34rem]" aria-hidden="true" />}>
            <TestimonialForm services={services} />
          </Suspense>
        </div>
      </main>
    </div>
  );
}
