'use client';

import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { useEffect, useState, useSyncExternalStore, type CSSProperties } from 'react';
import { useTheme } from 'next-themes';
import { ArrowRight, ChevronDown, Menu, Moon, Sun, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { useLang, type SiteLanguage } from '@/components/website/i18n';

const navLinks = [
  { id: 'Beranda', en: 'Home', href: '/' },
  { id: 'Layanan', en: 'Services', href: '/services' },
  { id: 'Portofolio', en: 'Portfolio', href: '/portfolio' },
  { id: 'Testimoni', en: 'Testimonials', href: '/testimonials' },
  { id: 'Tentang', en: 'About', href: '/about' },
];

const languages: { value: SiteLanguage; label: string; short: string; flag: string }[] = [
  { value: 'id', label: 'Bahasa Indonesia', short: 'ID', flag: '/icon/id.svg' },
  { value: 'en', label: 'English', short: 'EN', flag: '/icon/eng.svg' },
];

const noop = () => () => {};

function LanguageMenu() {
  const { lang, setLang, t } = useLang();
  const current = languages.find((item) => item.value === lang) ?? languages[0];
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            className="h-11 gap-1.5 rounded-full px-2.5 text-sm font-semibold sm:px-3"
            aria-label={t(`Bahasa: ${current.label}. Ganti bahasa`, `Language: ${current.label}. Change language`)}
          />
        }
      >
        <Image src={current.flag} alt="" width={18} height={18} className="size-[18px] rounded-full object-cover" />
        <span className="max-[379px]:sr-only">{current.short}</span>
        <ChevronDown className="size-3.5 opacity-60" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={8} className="w-52 rounded-xl p-1.5">
        <DropdownMenuRadioGroup value={lang} onValueChange={(value) => setLang(value as SiteLanguage)}>
          {languages.map((item) => (
            <DropdownMenuRadioItem key={item.value} value={item.value} className="min-h-11 gap-3 rounded-lg px-3 text-sm">
              <Image src={item.flag} alt="" width={18} height={18} className="size-[18px] rounded-full object-cover" />
              <span lang={item.value}>{item.label}</span>
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function ThemeSwitch() {
  const { resolvedTheme, setTheme } = useTheme();
  const { t } = useLang();
  const mounted = useSyncExternalStore(noop, () => true, () => false);
  const dark = mounted && resolvedTheme === 'dark';
  const label = dark ? t('Ganti ke tema terang', 'Switch to light theme') : t('Ganti ke tema gelap', 'Switch to dark theme');
  return (
    <Button variant="ghost" size="icon" className="relative size-11 rounded-full" onClick={() => setTheme(dark ? 'light' : 'dark')} aria-label={label} title={label}>
      <Sun className={`size-[18px] transition-transform duration-500 ${dark ? 'rotate-0 scale-100' : 'absolute -rotate-90 scale-0'}`} />
      <Moon className={`size-[18px] transition-transform duration-500 ${dark ? 'absolute rotate-90 scale-0' : 'rotate-0 scale-100'}`} />
    </Button>
  );
}

export default function Navbar() {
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
        // No backdrop-filter while open: it would make the fixed menu panel position against the header.
        open ? 'border-border bg-background' : scrolled ? 'border-border bg-background/85 backdrop-blur-md' : 'border-transparent'
      }`}
    >
      <nav aria-label={t('Navigasi utama', 'Main navigation')} className="container-site flex h-16 items-center justify-between gap-3">
        <Link href="/" className="group flex min-h-11 items-center gap-2.5" onClick={close}>
          <Image src="/logo.png" alt="" width={32} height={32} className="rounded-lg transition-transform duration-300 group-hover:-rotate-6" priority />
          <span className="text-[15px] font-bold tracking-tight text-foreground">DigiJockeys</span>
        </Link>

        <ul className="hidden items-center gap-1 lg:flex">
          {navLinks.map((link) => {
            const active = isActive(link.href);
            return (
              <li key={link.href}>
                <Link
                  href={link.href}
                  aria-current={active ? 'page' : undefined}
                  className={`group relative inline-flex min-h-11 items-center px-3 text-sm transition-colors ${
                    active ? 'font-semibold text-foreground' : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {t(link.id, link.en)}
                  <span
                    aria-hidden="true"
                    className={`absolute inset-x-3 bottom-2 h-px origin-left bg-current transition-transform duration-300 ${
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
          <Button render={<Link href="/contact" />} className="ml-2 hidden h-11 rounded-full px-5 text-sm font-semibold lg:inline-flex">
            {t('Hubungi kami', 'Contact us')}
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
            <Button render={<Link href="/contact" onClick={close} />} className="h-12 w-full rounded-full text-base font-semibold">
              {t('Hubungi kami', 'Contact us')}
              <ArrowRight className="size-4" />
            </Button>
          </li>
        </ul>
      </div>
    </header>
  );
}
