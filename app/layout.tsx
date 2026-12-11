import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { cacheLife } from 'next/cache';

import { Plus_Jakarta_Sans } from 'next/font/google';

import './globals.css';

import ThemeProvider from '@/components/providers/ThemeProvider';
import { SiteLanguageProvider } from '@/components/website/i18n';
import { googleVerificationToken, siteUrl } from '@/lib/seo';
import { getSiteSettings } from '@/lib/supabase/public-data';

const jakarta = Plus_Jakarta_Sans({ subsets: ['latin'], variable: '--font-jakarta', display: 'swap' });

// Runs before first paint: marks JS (for scroll reveals) and applies the saved language to <html lang>.
const bootScript = `(function(){var d=document.documentElement;d.classList.add('js');try{if(localStorage.getItem('digijockeys-lang')==='en')d.lang='en'}catch(e){}})()`;

const siteName = 'DigiJockeys';
const siteDescription = 'DigiJockeys membantu bisnis, individu, dan mahasiswa melalui layanan website, desain kreatif, dan pendampingan akademik.';

const defaultMetadata: Metadata = {
  title: { default: `${siteName} | Jasa Website & Solusi Digital Kreatif`, template: `%s | ${siteName}` },
  description: siteDescription,
  keywords: ['jasa pembuatan website', 'desain grafis', 'studio digital kreatif', siteName],
  applicationName: siteName,
  creator: siteName,
  publisher: siteName,
  verification: { google: googleVerificationToken },
  openGraph: {
    type: 'website',
    locale: 'id_ID',
    alternateLocale: ['en_US'],
    siteName,
    title: `${siteName} | Jasa Website & Solusi Digital Kreatif`,
    description: siteDescription,
    url: siteUrl,
    images: [{ url: new URL('/logo.png', siteUrl).toString(), width: 512, height: 512, alt: siteName }],
  },
  twitter: { card: 'summary_large_image', title: `${siteName} | Jasa Website & Solusi Digital Kreatif`, description: siteDescription, images: [new URL('/logo.png', siteUrl).toString()] },
  icons: { icon: '/logo.png', shortcut: '/logo.png', apple: '/logo.png' },
};

export async function generateMetadata(): Promise<Metadata> {
  'use cache';
  cacheLife('minutes');
  const settings = await getSiteSettings();
  const title = settings.meta_title?.trim() || `${settings.business_name} | Jasa Website & Solusi Digital Kreatif`;
  const description = settings.meta_description?.trim() || settings.description?.trim() || "Solusi digital kreatif & pendampingan akademik terintegrasi.";
  const logoUrl = settings.logo_path?.startsWith('http')
    ? settings.logo_path
    : new URL(settings.logo_path || '/logo.png', siteUrl).toString();

  return {
    ...defaultMetadata,
    title: { default: title, template: `%s | ${settings.business_name}` },
    description,
    keywords: settings.keywords.length ? settings.keywords : defaultMetadata.keywords,
    applicationName: settings.business_name,
    creator: settings.business_name,
    publisher: settings.business_name,
    openGraph: {
      ...defaultMetadata.openGraph,
      siteName: settings.business_name,
      title,
      description,
      url: siteUrl,
      images: [{ url: logoUrl, width: 512, height: 512, alt: settings.business_name }],
    },
    twitter: { card: 'summary_large_image', title, description, images: [logoUrl] },
    icons: { icon: settings.favicon_path || '/logo.png', shortcut: settings.favicon_path || '/logo.png', apple: settings.favicon_path || '/logo.png' },
  };
}

interface RootLayoutProps {
  children: ReactNode;
}

export default function RootLayout({ children }: Readonly<RootLayoutProps>) {
  return (
    <html lang="id" className={jakarta.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: bootScript }} />
      </head>
      <body className="min-h-screen font-sans antialiased">
        <ThemeProvider>
          <SiteLanguageProvider>{children}</SiteLanguageProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
