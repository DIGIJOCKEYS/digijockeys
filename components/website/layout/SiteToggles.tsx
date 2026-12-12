'use client';

import Image from 'next/image';
import { useSyncExternalStore } from 'react';
import { useTheme } from 'next-themes';
import { ChevronDown, Moon, Sun } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { useLang, type SiteLanguage } from '@/components/website/i18n';
import { switchTheme } from '@/lib/switch-theme';

const languages: { value: SiteLanguage; label: string; short: string; flag: string }[] = [
  { value: 'id', label: 'Bahasa Indonesia', short: 'ID', flag: '/icon/id.svg' },
  { value: 'en', label: 'English', short: 'EN', flag: '/icon/eng.svg' },
];

const noop = () => () => {};

export function LanguageMenu() {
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

export function ThemeSwitch() {
  const { resolvedTheme, setTheme } = useTheme();
  const { t } = useLang();
  const mounted = useSyncExternalStore(noop, () => true, () => false);
  const dark = mounted && resolvedTheme === 'dark';
  const label = dark ? t('Ganti ke tema terang', 'Switch to light theme') : t('Ganti ke tema gelap', 'Switch to dark theme');
  return (
    <Button variant="ghost" size="icon" className="relative size-11 rounded-full" onClick={() => switchTheme(setTheme, dark ? 'light' : 'dark')} aria-label={label} title={label}>
      <Sun className={`size-[18px] transition-transform duration-500 ${dark ? 'rotate-0 scale-100' : 'absolute -rotate-90 scale-0'}`} />
      <Moon className={`size-[18px] transition-transform duration-500 ${dark ? 'absolute rotate-90 scale-0' : 'rotate-0 scale-100'}`} />
    </Button>
  );
}
