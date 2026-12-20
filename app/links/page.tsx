import Image from 'next/image';
import Link from 'next/link';
import { Suspense } from 'react';
import { ArrowLeft } from 'lucide-react';
import LinkHub from '@/components/links/LinkHub';
import { LanguageMenu, ThemeSwitch } from '@/components/website/layout/SiteToggles';
import { T } from '@/components/website/i18n';
import { pageMetadata } from '@/lib/seo';
import { getHubLinks } from '@/lib/supabase/public-data';

export const metadata = pageMetadata({
  title: 'Link DigiJockeys | WhatsApp, Email, Instagram',
  description: 'Semua kanal DigiJockeys di satu tempat: WhatsApp, email, Instagram, dan website.',
  path: '/links',
  index: false,
  keywords: ['DigiJockeys', 'link DigiJockeys', 'kontak DigiJockeys'],
});

/** Links are fetched per request (short cache), so they stream in behind a placeholder of the same size. */
async function HubLinks() {
  return <LinkHub links={await getHubLinks()} />;
}

function HubLinksPlaceholder() {
  return (
    <ul className="grid gap-3" aria-hidden="true">
      {Array.from({ length: 4 }, (_, index) => (
        <li key={index} className="h-[4.5rem] animate-pulse rounded-2xl border border-border bg-card" />
      ))}
    </ul>
  );
}

export default function LinksPage() {
  return (
    <div className="flex min-h-[100svh] flex-col">
      <header className="mx-auto flex w-full max-w-md items-center justify-between px-5 pt-4">
        <Link href="/" className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground">
          <ArrowLeft className="size-4" />
          <T en="Back to website">Ke website</T>
        </Link>
        <div className="flex items-center">
          <LanguageMenu />
          <ThemeSwitch />
        </div>
      </header>

      <main id="main-content" className="mx-auto w-full max-w-md flex-1 px-5 pb-16 pt-10">
        <div className="enter text-center">
          <Image src="/logo.png" alt="" width={88} height={88} priority className="mx-auto rounded-3xl ring-1 ring-border" />
          <h1 className="mt-5 text-2xl font-bold tracking-tight text-foreground">DigiJockeys</h1>
          <p className="mx-auto mt-2 max-w-[32ch] text-[15px] leading-relaxed text-muted-foreground">
            <T en="Websites, design and academic support. Pick where you want to reach us.">
              Website, desain, dan pendampingan akademik. Pilih tempat Anda ingin menghubungi kami.
            </T>
          </p>
          <p className="mt-2 text-sm text-muted-foreground"><T en="We reply every day.">Balasan admin setiap hari.</T></p>
        </div>
        <div className="mt-10">
          <Suspense fallback={<HubLinksPlaceholder />}>
            <HubLinks />
          </Suspense>
        </div>
      </main>

      <footer className="pb-8 text-center text-sm text-muted-foreground">&copy; DigiJockeys</footer>
    </div>
  );
}
