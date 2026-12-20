'use client';

import { useLang } from '@/components/website/i18n';
import { useState, type ReactNode } from 'react';
import Image from 'next/image';
import { ArrowUpRight, Copy, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Reveal } from '@/components/website/Motion';
import type { SiteSettings } from '@/lib/supabase/public-data';
import { formatLocalNumber, getInstagramHandle, getInstagramUrl, getWhatsAppUrl, pageMessage } from '@/lib/social';

const buttonClass = 'h-12 flex-1 rounded-full px-6 text-[15px] font-semibold sm:flex-none';

function Channel({ icon, label, value, note, children }: { icon: string; label: string; value: string; note: string; children: ReactNode }) {
  return (
    <Reveal className="card-hover-border flex flex-col gap-5 rounded-3xl border border-border bg-card p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
      <div className="flex min-w-0 items-center gap-4">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-muted">
          <Image src={icon} alt="" width={26} height={26} />
        </span>
        <div className="min-w-0">
          <h2 className="text-sm text-muted-foreground">{label}</h2>
          <p className="break-words text-lg font-bold tracking-tight text-foreground">{value}</p>
          <p className="mt-0.5 text-sm text-muted-foreground">{note}</p>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-2">{children}</div>
    </Reveal>
  );
}

export default function ContactSection({ settings }: { settings: SiteSettings }) {
  const { t } = useLang();
  const [copiedEmail, setCopiedEmail] = useState(false);

  const handleCopyEmail = (email: string) => {
    navigator.clipboard
      .writeText(email)
      .then(() => {
        setCopiedEmail(true);
        setTimeout(() => setCopiedEmail(false), 3000);
      })
      .catch(() => window.open(`mailto:${email}`));
  };

  const whatsappNumber = settings.whatsapp || settings.phone_number;
  const whatsappUrl = getWhatsAppUrl(whatsappNumber, pageMessage('/contact'));
  const instagramHref = getInstagramUrl(settings.instagram);

  return (
    <div className="grid grid-cols-1 gap-4">
      {whatsappUrl && (
        <Channel icon="/icon/whatsapp.svg" label="WhatsApp" value={formatLocalNumber(whatsappNumber) ?? ''} note={t('Dibalas di bawah 24 jam, setiap hari.', 'We reply within 24 hours, every day.')}>
          <Button render={<a href={whatsappUrl} target="_blank" rel="noreferrer" />} className={buttonClass}>
            {t('Konsultasi via WhatsApp', 'Chat on WhatsApp')}
            <ArrowUpRight className="size-4" />
          </Button>
        </Channel>
      )}
      {settings.email && (
        <Channel icon="/icon/email.svg" label="Email" value={settings.email} note={t('Untuk penjelasan panjang atau kiriman file.', 'For longer briefs or files.')}>
          <Button render={<a href={`mailto:${settings.email}`} />} variant="outline" className={`${buttonClass} bg-transparent`}>
            {t('Kirim email', 'Send email')}
          </Button>
          <Button
            variant="outline"
            size="icon"
            onClick={() => handleCopyEmail(settings.email!)}
            className="size-12 rounded-full bg-transparent"
            aria-label={t('Salin email', 'Copy email')}
            title={t('Salin email', 'Copy email')}
          >
            {copiedEmail ? <Check className="size-4 text-brand-accent" /> : <Copy className="size-4" />}
          </Button>
        </Channel>
      )}
      {instagramHref && (
        <Channel icon="/icon/instagram.svg" label="Instagram" value={getInstagramHandle(settings.instagram) ?? ''} note={t('Lihat karya dan kabar terbaru.', 'See our work and latest news.')}>
          <Button render={<a href={instagramHref} target="_blank" rel="noreferrer" />} variant="outline" className={`${buttonClass} bg-transparent`}>
            {t('Buka Instagram', 'Open Instagram')}
            <ArrowUpRight className="size-4" />
          </Button>
        </Channel>
      )}
      {/* Always in the page, so screen readers announce the text once it appears. */}
      <p role="status" className={copiedEmail ? 'fixed inset-x-0 bottom-6 z-50 mx-auto flex w-fit items-center gap-2 rounded-full bg-foreground px-5 py-3 text-[15px] font-semibold text-background shadow-xl' : 'sr-only'}>
        {copiedEmail && <><Check className="size-4" aria-hidden="true" />{t('Email berhasil disalin.', 'Email copied.')}</>}
      </p>
    </div>
  );
}
