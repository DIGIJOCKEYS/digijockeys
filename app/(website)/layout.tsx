import { Suspense } from 'react';

import Navbar from '@/components/website/layout/Navbar';
import Footer from '@/components/website/layout/Footer';
import WhatsAppButton from '@/components/website/layout/WhatsAppButton';
import SmoothScroll from '@/components/website/SmoothScroll';
import SkipLink from '@/components/website/layout/SkipLink';
import { getInstagramUrl } from '@/lib/social';
import { getSiteSettings } from '@/lib/supabase/public-data';
import { siteUrl } from '@/lib/seo';

async function WebsiteChrome({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const settings = await getSiteSettings();
  const instagram = getInstagramUrl(settings.instagram);
  const organization = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: settings.business_name,
    url: siteUrl,
    logo: settings.logo_path?.startsWith('http')
      ? settings.logo_path
      : new URL(settings.logo_path || '/logo.png', siteUrl).toString(),
    ...(settings.description ? { description: settings.description } : {}),
    ...(instagram ? { sameAs: [instagram] } : {}),
    ...(settings.email || settings.phone_number
      ? {
          contactPoint: {
            '@type': 'ContactPoint',
            ...(settings.phone_number ? { telephone: settings.phone_number } : {}),
            ...(settings.email ? { email: settings.email } : {}),
            contactType: 'customer support',
          },
        }
      : {}),
  };
  return (
    <>
      <SmoothScroll />
      <SkipLink />
      <Navbar />
      <main id="main-content" tabIndex={-1} className="min-h-screen outline-none">{children}</main>

      <Footer />
      <WhatsAppButton number={settings.whatsapp || settings.phone_number} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(organization).replace(/</g, '\\u003c') }} />
    </>
  );
}

export default function WebsiteLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <Suspense fallback={<main id="main-content" className="min-h-screen" aria-busy="true" />}><WebsiteChrome>{children}</WebsiteChrome></Suspense>;
}
