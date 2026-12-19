import Link from 'next/link';
import Image from 'next/image';
import { ArrowUpRight } from 'lucide-react';
import { T } from '@/components/website/i18n';
import { getSiteSettings } from '@/lib/supabase/public-data';
import WhatsAppLink from '@/components/website/WhatsAppLink';
import { getInstagramUrl } from '@/lib/social';

const serviceLinks = [
  { id: 'Pembuatan website', en: 'Website development', href: '/services/pembuatan-website' },
  { id: 'Bimbingan skripsi dan olah data', en: 'Thesis guidance and data analysis', href: '/services/bimbingan-skripsi-olah-data' },
  { id: 'Pembuatan CV ATS', en: 'ATS CV', href: '/services/pembuatan-cv-ats' },
  { id: 'Pembuatan PPT', en: 'Presentation slides', href: '/services/pembuatan-ppt' },
  { id: 'Desain grafis dan feed Instagram', en: 'Graphic design and Instagram feed', href: '/services/desain-grafis-feed-instagram' },
];

const footerLinks = [
  { id: 'Layanan', en: 'Services', href: '/services' },
  { id: 'Portofolio', en: 'Portfolio', href: '/portfolio' },
  { id: 'Testimoni', en: 'Testimonials', href: '/testimonials' },
  { id: 'Tentang', en: 'About', href: '/about' },
  { id: 'Kontak', en: 'Contact', href: '/contact' },
  { id: 'Tanya jawab', en: 'FAQ', href: '/services#faq' },
];

export default async function Footer() {
  const settings = await getSiteSettings();
  const instagram = getInstagramUrl(settings.instagram);
  const whatsapp = settings.whatsapp || settings.phone_number;

  return (
    <footer className="border-t border-border pb-20 pt-10 sm:pb-10 sm:pt-20">
      <div className="container-site">
        <div className="grid grid-cols-2 gap-x-6 gap-y-8 sm:gap-12 lg:grid-cols-[1.4fr_1.3fr_0.8fr_1fr]">
          <div className="col-span-2 max-w-sm sm:col-span-1">
            <Link href="/" className="inline-flex min-h-11 items-center gap-2.5">
              <Image src="/logo.png" alt="" width={32} height={32} className="rounded-lg" />
              <span className="text-[15px] font-bold tracking-tight text-foreground">DigiJockeys</span>
            </Link>
            <p className="mt-4 text-[15px] leading-relaxed text-muted-foreground">
              <T en="Websites, creative design and academic support for businesses, individuals and students.">
                {settings.description || 'Website, desain kreatif, dan pendampingan akademik untuk bisnis, individu, dan mahasiswa.'}
              </T>
            </p>
          </div>

          <nav aria-labelledby="footer-services">
            <h2 id="footer-services" className="text-sm font-semibold text-foreground">
              <T en="Services">Layanan</T>
            </h2>
            <ul className="mt-2 grid gap-1 sm:mt-4">
              {serviceLinks.map(({ id, en, href }) => (
                <li key={href}>
                  <Link href={href} className="inline-flex min-h-11 items-center text-[15px] leading-snug text-muted-foreground transition-colors hover:text-foreground">
                    <span className="link-draw">
                      <T en={en}>{id}</T>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label="Footer">
            <h2 className="text-sm font-semibold text-foreground">
              <T en="Pages">Halaman</T>
            </h2>
            <ul className="mt-2 grid gap-1 sm:mt-4">
              {footerLinks.map(({ id, en, href }) => (
                <li key={href}>
                  <Link href={href} className="inline-flex min-h-11 items-center text-[15px] leading-snug text-muted-foreground transition-colors hover:text-foreground">
                    <span className="link-draw">
                      <T en={en}>{id}</T>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="col-span-2 sm:col-span-1">
            <h2 className="text-sm font-semibold text-foreground">
              <T en="Get in touch">Hubungi</T>
            </h2>
            <ul className="mt-2 flex flex-wrap gap-x-6 sm:mt-4 sm:grid sm:gap-1">
              {whatsapp && (
                <li>
                  <WhatsAppLink number={whatsapp} className="group inline-flex min-h-11 items-center gap-1.5 text-[15px] leading-snug text-muted-foreground hover:text-foreground">
                    <span className="link-draw">WhatsApp</span>
                    <ArrowUpRight className="size-3.5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                  </WhatsAppLink>
                </li>
              )}
              {settings.email && (
                <li>
                  <a href={`mailto:${settings.email}`} className="inline-flex min-h-11 items-center text-[15px] leading-snug text-muted-foreground hover:text-foreground">
                    <span className="link-draw">{settings.email}</span>
                  </a>
                </li>
              )}
              {instagram && (
                <li>
                  <a href={instagram} target="_blank" rel="noreferrer" className="group inline-flex min-h-11 items-center gap-1.5 text-[15px] leading-snug text-muted-foreground hover:text-foreground">
                    <span className="link-draw">Instagram</span>
                    <ArrowUpRight className="size-3.5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                  </a>
                </li>
              )}
            </ul>
          </div>
        </div>

        <div className="mt-8 flex flex-col gap-1 sm:mt-14 border-t border-border pt-6 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>
            &copy; <CopyrightYear /> DigiJockeys. <T en="All rights reserved.">Hak cipta dilindungi.</T>
          </p>
          <p className="flex flex-wrap gap-x-6">
            <Link href="/kebijakan-privasi" className="inline-flex min-h-11 items-center hover:text-foreground">
              <T en="Privacy policy">Kebijakan privasi</T>
            </Link>
            <Link href="/syarat-layanan" className="inline-flex min-h-11 items-center hover:text-foreground">
              <T en="Terms of service">Syarat layanan</T>
            </Link>
          </p>
          <p>
            <T en="Your idea, our solution.">Ide Anda, solusi kami.</T>
          </p>
        </div>
      </div>
    </footer>
  );
}

async function CopyrightYear() {
  'use cache';
  return <>{new Date().getFullYear()}</>;
}
