'use client';

import { useLang } from '@/components/website/i18n';
import { useState } from 'react';
import Image from 'next/image';
import { ArrowUpRight, Copy, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Reveal } from '@/components/website/Motion';
import type { SiteSettings } from '@/lib/supabase/public-data';
import { getWhatsAppUrl } from '@/lib/whatsapp';

export default function ContactSection({ settings }: { settings: SiteSettings }) {
  const { t } = useLang();
  const [copiedEmail, setCopiedEmail] = useState(false);

  const handleCopyEmail = (email: string) => {
    navigator.clipboard
      .writeText(email)
      .then(() => {
        setCopiedEmail(true);
        setTimeout(() => setCopiedEmail(false), 2000);
      })
      .catch(() => window.open(`mailto:${email}`));
  };

  const whatsappNumber = settings.whatsapp || settings.phone_number;
  const whatsappUrl = getWhatsAppUrl(whatsappNumber);

  const instagramHref = settings.instagram
    ? settings.instagram.startsWith('http')
      ? settings.instagram
      : `https://instagram.com/${settings.instagram.replace(/^@/, '')}`
    : null;
  const instagramHandle = settings.instagram ? `@${settings.instagram.replace(/\/+$/, '').split('/').pop()?.replace(/^@/, '')}` : null;

  return (
    <div className="flex flex-col gap-4">
      {/* WhatsApp Card */}
      {whatsappNumber && (
        <Reveal delay={0.05}>
          <div className="group relative overflow-hidden card-hover-border rounded-3xl border border-emerald-500/25 bg-emerald-500/[0.05] p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-4 min-w-0">
                <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 shadow-sm transition-transform group-hover:scale-105">
                  <Image src="/icon/whatsapp.svg" alt="" width={26} height={26} />
                </span>
                <div className="min-w-0">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                    {t('WhatsApp resmi', 'Official WhatsApp')}
                  </span>
                  <p className="truncate text-base font-bold text-foreground sm:text-lg">
                    {whatsappNumber}
                  </p>
                  <p className="text-xs text-muted-foreground">{t('Mulai percakapan di WhatsApp', 'Start a WhatsApp chat')}</p>
                </div>
              </div>
              <Button
                render={<a href={whatsappUrl ?? undefined} target="_blank" rel="noreferrer" />}
                size="lg"
                className="shrink-0 h-11 rounded-full px-5 bg-emerald-600 text-white hover:bg-emerald-700 shadow-sm transition-all text-sm font-semibold"
              >
                <span>{t('Chat Sekarang', 'Chat now')}</span>
                <ArrowUpRight className="size-3.5" />
              </Button>
            </div>
          </div>
        </Reveal>
      )}

      {/* Email Card */}
      {settings.email && (
        <Reveal delay={0.1}>
          <div className="group relative overflow-hidden card-hover-border rounded-3xl border border-border bg-card p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-4 min-w-0">
                <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary shadow-sm transition-transform group-hover:scale-105">
                  <Image src="/icon/email.svg" alt="" width={26} height={26} />
                </span>
                <div className="min-w-0">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-brand-accent">
                    {t('Email kontak', 'Contact email')}
                  </span>
                  <p className="truncate text-base font-bold text-foreground sm:text-lg">
                    {settings.email}
                  </p>
                  <p className="text-xs text-muted-foreground">{t('Kirim pertanyaan atau brief', 'Send a question or brief')}</p>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <Button
                  variant="outline"
                  size="lg"
                  onClick={() => handleCopyEmail(settings.email!)}
                  className="h-11 rounded-full px-5 border-border/80 text-sm font-semibold hover:border-primary hover:text-primary transition-all"
                  aria-label={t('Salin email', 'Copy email')}
                >
                  {copiedEmail ? (
                    <>
                      <Check className="size-3.5 text-emerald-500" />
                      <span className="hidden sm:inline text-emerald-500">{t('Tersalin', 'Copied')}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="size-3.5" />
                      <span className="hidden sm:inline">{t('Salin', 'Copy')}</span>
                    </>
                  )}
                </Button>
                <Button
                  render={<a href={`mailto:${settings.email}`} />}
                  size="lg"
                  className="h-11 rounded-full px-5 bg-primary text-sm font-semibold text-primary-foreground hover:bg-primary/95 transition-all"
                >
                  <span>{t('Kirim Email', 'Send email')}</span>
                  <ArrowUpRight className="size-3.5" />
                </Button>
              </div>
            </div>
          </div>
        </Reveal>
      )}

      {/* Instagram Card */}
      {settings.instagram && (
        <Reveal delay={0.15}>
          <div className="group relative overflow-hidden card-hover-border rounded-3xl border border-border bg-card p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-4 min-w-0">
                <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-tr from-amber-500/15 via-rose-500/15 to-purple-500/15 text-rose-500 shadow-sm transition-transform group-hover:scale-105">
                  <Image src="/icon/instagram.svg" alt="" width={26} height={26} />
                </span>
                <div className="min-w-0">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-rose-700 dark:text-rose-400">
                    {t('Instagram resmi', 'Official Instagram')}
                  </span>
                  <p className="truncate text-base font-bold text-foreground sm:text-lg">
                    {instagramHandle}
                  </p>
                  <p className="text-xs text-muted-foreground">{t('Kunjungi profil DigiJockeys', 'Visit the DigiJockeys profile')}</p>
                </div>
              </div>
              {instagramHref && (
                <Button
                  render={<a href={instagramHref} target="_blank" rel="noreferrer" />}
                  variant="outline"
                  size="lg"
                  className="shrink-0 h-11 rounded-full px-5 border-border/80 text-sm font-semibold hover:border-primary hover:text-primary transition-all"
                >
                  <span>{t('Ikuti Kami', 'Follow us')}</span>
                  <ArrowUpRight className="size-3.5" />
                </Button>
              )}
            </div>
          </div>
        </Reveal>
      )}
    </div>
  );
}
