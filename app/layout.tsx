import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { cacheLife } from 'next/cache';

import { Plus_Jakarta_Sans } from 'next/font/google';

import './globals.css';

import ThemeProvider from '@/components/providers/ThemeProvider';
import { SiteLanguageProvider } from '@/components/website/i18n';
import { googleVerificationTokens, shareImage, siteUrl } from '@/lib/seo';
import { getSiteSettings } from '@/lib/supabase/public-data';

const jakarta = Plus_Jakarta_Sans({ subsets: ['latin'], variable: '--font-jakarta', display: 'swap' });

// Runs before first paint: marks JS (for scroll reveals) and applies the saved language to <html lang>.
const bootScript = `(function(){var d=document.documentElement;d.classList.add('js');try{if(localStorage.getItem('digijockeys-lang')==='en')d.lang='en'}catch(e){}})()`;

const siteName = 'DigiJockeys';
const siteTitle = 'Jasa Pembuatan Website, Desain & Olah Data | DigiJockeys';
const siteDescription = 'Jasa pembuatan website UMKM dan sekolah, desain grafis, PPT, CV ATS, serta bimbingan skripsi dan olah data. Konsultasi lewat WhatsApp.';

const defaultMetadata: Metadata = {
  title: { default: siteTitle, template: `%s | ${siteName}` },
  description: siteDescription,
  keywords: ['jasa pembuatan website', 'jasa desain grafis', 'bimbingan skripsi', 'jasa olah data', 'jasa pembuatan CV ATS', 'jasa pembuatan PPT', siteName],
  applicationName: siteName,
  creator: siteName,
  publisher: siteName,
  verification: { google: googleVerificationTokens },
  openGraph: {
    type: 'website',
    locale: 'id_ID',
    alternateLocale: ['en_US'],
    siteName,
    title: siteTitle,
    description: siteDescription,
    url: siteUrl,
    images: [shareImage],
  },
  twitter: { card: 'summary_large_image', title: siteTitle, description: siteDescription, images: [shareImage.url] },
  icons: { icon: '/logo.png', shortcut: '/logo.png', apple: '/logo.png' },
};

export async function generateMetadata(): Promise<Metadata> {
  'use cache';
  cacheLife('minutes');
  const settings = await getSiteSettings();
  const title = settings.meta_title?.trim() || siteTitle;
  const description = settings.meta_description?.trim() || siteDescription;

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
      images: [shareImage],
    },
    twitter: { card: 'summary_large_image', title, description, images: [shareImage.url] },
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
