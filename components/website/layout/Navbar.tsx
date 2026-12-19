'use client';

import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { useEffect, useState, type CSSProperties } from 'react';
import { ArrowRight, Menu, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import WhatsAppLink from '@/components/website/WhatsAppLink';
import { useLang } from '@/components/website/i18n';
import { LanguageMenu, ThemeSwitch } from '@/components/website/layout/SiteToggles';

const navLinks = [
  { id: 'Beranda', en: 'Home', href: '/' },
  { id: 'Layanan', en: 'Services', href: '/services' },
  { id: 'Portofolio', en: 'Portfolio', href: '/portfolio' },
  { id: 'Testimoni', en: 'Testimonials', href: '/testimonials' },
  { id: 'Tentang', en: 'About', href: '/about' },
  { id: 'Link', en: 'Links', href: '/links' },
];

export default function Navbar({ whatsapp }: { whatsapp: string | null }) {
  const pathname = usePathname();
  const { t } = useLang();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    document.documentElement.style.overflow = open ? 'hidden' : '';
    if (!open) return;
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const isActive = (href: string) => pathname === href || (href !== '/' && pathname.startsWith(href));
  const close = () => setOpen(false);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 border-b transition-[background-color,border-color] duration-300 ${
        open || scrolled ? 'border-border bg-background' : 'border-transparent'
      }`}
    >
      <nav aria-label={t('Navigasi utama', 'Main navigation')} className="container-site flex h-16 items-center justify-between gap-3">
        <Link href="/" className="group flex min-h-11 items-center gap-2.5" onClick={close}>
          <Image src="/logo.png" alt="" width={32} height={32} className="rounded-lg transition-transform duration-300 group-hover:-rotate-6" priority />
          <span className="text-[15px] font-bold tracking-tight text-foreground">DigiJockeys</span>
        </Link>

        <ul className="hidden items-center lg:flex xl:gap-1">
          {navLinks.map((link) => {
            const active = isActive(link.href);
            return (
              <li key={link.href}>
                <Link
                  href={link.href}
                  aria-current={active ? 'page' : undefined}
                  className={`group relative inline-flex min-h-11 items-center px-2 text-sm xl:px-3 transition-colors ${
                    active ? 'font-semibold text-foreground' : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {t(link.id, link.en)}
                  <span
                    aria-hidden="true"
                    className={`absolute inset-x-2 bottom-2 xl:inset-x-3 h-px origin-left bg-current transition-transform duration-300 ${
                      active ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100'
                    }`}
                  />
                </Link>
              </li>
            );
          })}
        </ul>

        <div className="flex items-center gap-0.5 sm:gap-1">
          <LanguageMenu />
          <ThemeSwitch />
          <Button render={<WhatsAppLink number={whatsapp} />} className="ml-2 hidden h-11 rounded-full px-5 text-sm font-semibold lg:inline-flex">
            {t('Konsultasi via WhatsApp', 'Chat on WhatsApp')}
            <ArrowRight className="size-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="size-11 rounded-full lg:hidden"
            onClick={() => setOpen((value) => !value)}
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? t('Tutup menu', 'Close menu') : t('Buka menu', 'Open menu')}
          >
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </Button>
        </div>
      </nav>

      <div id="mobile-menu" data-lenis-prevent hidden={!open} className="fixed inset-x-0 bottom-0 top-16 overflow-y-auto bg-background lg:hidden">
        <ul className="container-site flex flex-col py-6">
          {navLinks.map((link, index) => {
            const active = isActive(link.href);
            return (
              <li key={link.href} className="enter" style={{ '--enter-delay': `${index * 0.04}s` } as CSSProperties}>
                <Link
                  href={link.href}
                  onClick={close}
                  aria-current={active ? 'page' : undefined}
                  className={`flex min-h-16 items-center justify-between border-b border-border text-2xl tracking-tight ${
                    active ? 'font-semibold text-foreground' : 'text-muted-foreground'
                  }`}
                >
                  {t(link.id, link.en)}
                  <ArrowRight className="size-5 opacity-50" />
                </Link>
              </li>
            );
          })}
          <li className="pt-8">
            <Button render={<WhatsAppLink number={whatsapp} onClick={close} />} className="h-12 w-full rounded-full text-base font-semibold">
              {t('Konsultasi via WhatsApp', 'Chat on WhatsApp')}
              <ArrowRight className="size-4" />
            </Button>
          </li>
        </ul>
      </div>
    </header>
  );
}
