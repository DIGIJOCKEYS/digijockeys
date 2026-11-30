import Link from 'next/link';
import Image from 'next/image';
import { getSiteSettings } from '@/lib/supabase/public-data';

const footerLinks = [
  { label: 'Layanan', href: '/services' },
  { label: 'Portofolio', href: '/portfolio' },
  { label: 'Testimoni', href: '/testimonials' },
  { label: 'Tentang', href: '/about' },
  { label: 'Kontak', href: '/contact' },
];

export default async function Footer() {
  const settings = await getSiteSettings();
  const year = new Date().getFullYear();
  const instagram = settings.instagram
    ? settings.instagram.startsWith('http')
      ? settings.instagram
      : `https://instagram.com/${settings.instagram.replace(/^@/, '')}`
    : null;

  return (
    <footer className="border-t border-border px-4 py-10 sm:px-6 sm:py-14">
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-col gap-8 sm:flex-row sm:items-start sm:justify-between">
          {/* Brand */}
          <div className="max-w-xs">
            <Link href="/" className="flex items-center gap-2.5">
              <Image src="/logo.png" alt="DigiJockeys" width={24} height={24} className="rounded-md" />
              <span className="text-sm font-bold tracking-tight text-foreground">DigiJockeys</span>
            </Link>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              {settings.description || 'Solusi digital, kreatif, dan akademik.'}
            </p>
          </div>

          {/* Nav links */}
          <div className="flex flex-wrap gap-x-8 gap-y-2">
            {footerLinks.map(({ label, href }) => (
              <Link
                key={href}
                href={href}
                className="text-sm text-muted-foreground transition-colors hover:text-foreground"
              >
                {label}
              </Link>
            ))}
          </div>
        </div>

        {/* Bottom bar */}
        <div className="mt-8 flex flex-col gap-3 border-t border-border pt-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>&copy; {year} DigiJockeys. All rights reserved.</p>
          <div className="flex gap-4">
            {settings.email && (
              <a href={`mailto:${settings.email}`} className="hover:text-foreground">{settings.email}</a>
            )}
            {instagram && (
              <a href={instagram} target="_blank" rel="noreferrer" className="hover:text-foreground">Instagram</a>
            )}
          </div>
        </div>
      </div>
    </footer>
  );
}
