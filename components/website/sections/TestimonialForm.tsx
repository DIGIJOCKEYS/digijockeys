'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { CheckCircle2, LoaderCircle, Star } from 'lucide-react';
import { useLang } from '@/components/website/i18n';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { reviewErrors, serviceSlug, type ReviewInput } from '@/lib/reviews';
import { createClient } from '@/lib/supabase/client';

type ServiceOption = { id: string; name: string };

const OTHER = 'other'; // a service that is not on the list; saved without one
const ratingLabels = { id: ['Buruk', 'Kurang', 'Cukup', 'Baik', 'Sangat baik'], en: ['Poor', 'Fair', 'Okay', 'Good', 'Excellent'] };
const fieldClass = 'rounded-xl border-border/70 bg-background/55 px-4 text-base shadow-sm placeholder:text-muted-foreground/70 aria-invalid:border-destructive';

/** The review form. A review waits as a draft until an admin shows it. */
export default function TestimonialForm({ services }: { services: ServiceOption[] }) {
  const { t, lang } = useLang();
  const labels = ratingLabels[lang];
  const slug = useSearchParams().get('layanan');
  const [form, setForm] = useState<ReviewInput>(() => ({ name: '', service: services.find(({ name }) => serviceSlug(name) === slug)?.id ?? '', rating: 0, text: '' }));
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [sent, setSent] = useState(false);
  const thanks = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (sent) thanks.current?.focus();
  }, [sent]);

  const errors = tried ? reviewErrors(form) : {};
  const set = (change: Partial<ReviewInput>) => setForm((current) => ({ ...current, ...change }));
  const errorText = (field: keyof ReviewInput) =>
    errors[field] && <p id={`review-${field}-error`} className="text-sm font-medium text-destructive">{t(...errors[field])}</p>;
  const invalid = (field: keyof ReviewInput) => ({ 'aria-invalid': Boolean(errors[field]), 'aria-describedby': errors[field] ? `review-${field}-error` : undefined });

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setTried(true);
    setFailed(false);
    const [first] = Object.keys(reviewErrors(form));
    if (first) return document.getElementById(`review-${first}`)?.focus();

    setBusy(true);
    try {
      const { error } = await createClient().from('testimonials').insert({
        customer_name: form.name.trim(),
        service_id: form.service === OTHER ? null : form.service,
        rating: form.rating,
        description: form.text.trim(),
        status: 'draft',
      });
      if (error) throw error;
      setSent(true);
    } catch {
      setFailed(true); // what was typed stays in the form
    } finally {
      setBusy(false);
    }
  }

  if (sent) {
    return (
      <div className="py-4 text-center">
        <CheckCircle2 className="mx-auto size-12 text-brand-accent" aria-hidden="true" />
        <h2 ref={thanks} tabIndex={-1} style={{ outline: 'none' }} className="mt-4 text-2xl font-bold tracking-tight text-foreground">{t('Terima kasih, ulasan Anda sudah kami terima', 'Thank you, we have your review')}</h2>
        <p className="mx-auto mt-3 max-w-[36ch] text-base leading-relaxed text-muted-foreground">{t('Kami baca dulu sebelum menampilkannya di website.', 'We read it first, then show it on the website.')}</p>
        <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Button render={<Link href="/" />} className="h-12 rounded-full px-6 text-[15px] font-semibold">{t('Ke beranda', 'Go to the home page')}</Button>
          <Button render={<Link href="/testimonials" />} variant="outline" className="h-12 rounded-full px-6 text-[15px] font-semibold">{t('Baca ulasan lain', 'Read other reviews')}</Button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="grid grid-cols-1 gap-5">
      <div className="grid grid-cols-1 gap-2">
        <Label htmlFor="review-name">{t('Nama', 'Name')}</Label>
        <Input id="review-name" autoComplete="name" placeholder={t('Nama yang ingin ditampilkan', 'Name to display')} value={form.name} onChange={(event) => set({ name: event.target.value })} required maxLength={120} className={`h-12 ${fieldClass}`} {...invalid('name')} />
        {errorText('name')}
      </div>

      <div className="grid grid-cols-1 gap-2">
        <Label id="review-service-label">{t('Layanan', 'Service')}</Label>
        <Select value={form.service} onValueChange={(value) => set({ service: value ?? '' })}>
          <SelectTrigger id="review-service" aria-labelledby="review-service-label review-service" className={`w-full data-[size=default]:h-12 ${fieldClass}`} {...invalid('service')}>
            <SelectValue>
              {(value) => (value === OTHER ? t('Lainnya', 'Other') : services.find(({ id }) => id === value)?.name ?? t('Pilih layanan yang Anda pakai', 'Choose the service you used'))}
            </SelectValue>
          </SelectTrigger>
          <SelectContent className="rounded-xl border-border/70 bg-popover/95 shadow-xl">
            {services.map(({ id, name }) => <SelectItem key={id} value={id} className="min-h-11 rounded-lg">{name}</SelectItem>)}
            <SelectItem value={OTHER} className="min-h-11 rounded-lg">{t('Lainnya', 'Other')}</SelectItem>
          </SelectContent>
        </Select>
        {errorText('service')}
      </div>

      <fieldset className="grid min-w-0 grid-cols-1 gap-2" aria-describedby={errors.rating ? 'review-rating-error' : undefined}>
        <legend className="mb-2 text-sm font-medium">{t('Penilaian', 'Rating')}</legend>
        <div className={`flex w-fit items-center rounded-xl border bg-background/45 p-1 shadow-sm ${errors.rating ? 'border-destructive' : 'border-border/70'}`}>
          {labels.map((label, index) => {
            const value = index + 1;
            return (
              <button
                key={value}
                id={index ? undefined : 'review-rating'}
                type="button"
                aria-label={t(`${value} dari 5 bintang: ${label}`, `${value} of 5 stars: ${label}`)}
                aria-pressed={form.rating === value}
                onClick={() => set({ rating: value })}
                className="grid size-11 place-items-center rounded-lg text-muted-foreground/60 outline-none transition duration-300 hover:scale-110 hover:text-amber-400 focus-visible:ring-2 focus-visible:ring-amber-500"
              >
                <Star className={`size-7 transition-colors duration-300 sm:size-8 ${value <= form.rating ? 'fill-amber-400 text-amber-400' : ''}`} aria-hidden="true" />
              </button>
            );
          })}
        </div>
        {errorText('rating') || <p aria-live="polite" className="text-sm text-muted-foreground">{form.rating ? labels[form.rating - 1] : t('Ketuk bintang untuk menilai.', 'Tap a star to rate.')}</p>}
      </fieldset>

      <div className="grid grid-cols-1 gap-2">
        <Label htmlFor="review-text">{t('Ulasan', 'Review')}</Label>
        <Textarea id="review-text" placeholder={t('Misalnya hasil, kecepatan, dan komunikasinya', 'For example the result, speed and communication')} value={form.text} onChange={(event) => set({ text: event.target.value })} required maxLength={2000} rows={4} className={`min-h-28 resize-y py-3 ${fieldClass}`} {...invalid('text')} />
        {errorText('text')}
      </div>

      {failed && <p role="alert" className="rounded-xl border border-destructive/20 bg-destructive/5 px-4 py-3 text-sm leading-6 text-destructive">{t('Ulasan belum terkirim. Tulisan Anda masih ada di sini. Periksa koneksi internet, lalu coba lagi.', 'Your review was not sent. What you wrote is still here. Check your connection and try again.')}</p>}
      <Button type="submit" disabled={busy} className="h-12 rounded-full text-[15px] font-semibold">
        {busy && <LoaderCircle className="size-4 animate-spin" />}
        {busy ? t('Mengirim ulasan…', 'Sending review…') : t('Kirim ulasan', 'Send review')}
      </Button>
      <p className="text-sm leading-relaxed text-muted-foreground">{t('Dengan mengirim, Anda mengizinkan ulasan dan nama Anda ditampilkan di website ini.', 'By sending it, you allow your review and name to be shown on this website.')}</p>
    </form>
  );
}
