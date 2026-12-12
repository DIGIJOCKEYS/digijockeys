'use client';

import { useLang } from '@/components/website/i18n';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle2, LoaderCircle, Star } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { AlertDialog, AlertDialogAction, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { createClient } from '@/lib/supabase/client';

type ServiceOption = { id: string; name: string };

const ratingLabels = { id: ['Buruk', 'Kurang', 'Cukup', 'Baik', 'Sangat baik'], en: ['Poor', 'Fair', 'Okay', 'Good', 'Excellent'] };

export default function TestimonialForm({ services }: { services: ServiceOption[] }) {
  const { t, lang } = useLang();
  const router = useRouter();
  const labels = ratingLabels[lang];
  const [name, setName] = useState('');
  const [serviceId, setServiceId] = useState<string | null>(null);
  const [rating, setRating] = useState(0);
  const [description, setDescription] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [messageIsError, setMessageIsError] = useState(false);
  const [successOpen, setSuccessOpen] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (rating < 1 || rating > 5) {
      setMessageIsError(true);
      setMessage(t('Pilih penilaian bintang terlebih dahulu.', 'Choose a star rating first.'));
      return;
    }

    // Spaces alone pass the browser's own "required" check, and reviews go live without an admin looking first.
    if (!name.trim() || description.trim().length < 5) {
      setMessageIsError(true);
      setMessage(t('Isi nama dan ulasan minimal 5 karakter.', 'Enter your name and a review of at least 5 characters.'));
      return;
    }

    setBusy(true);
    setMessage('');
    try {
      const { error } = await createClient().from('testimonials').insert({
        customer_name: name.trim(),
        service_id: serviceId || null,
        rating,
        description: description.trim(),
        status: 'published',
      });
      if (error) throw error;

      setName('');
      setServiceId(null);
      setRating(0);
      setDescription('');
      setMessageIsError(false);
      setSuccessOpen(true);
      router.refresh(); // bring the new review into the list behind the dialog
    } catch {
      setMessageIsError(true);
      setMessage(t('Ulasan belum terkirim. Silakan periksa koneksi lalu coba lagi.', 'Your review was not sent. Check your connection and try again.'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
    <form onSubmit={submit} className="grid gap-5">
      <div className="grid gap-2">
        <Label htmlFor="review-name">{t('Nama', 'Name')}</Label>
        <Input id="review-name" autoComplete="name" placeholder={t('Nama yang ingin ditampilkan', 'Name to display')} value={name} onChange={(event) => setName(event.target.value)} required maxLength={120} className="h-11 rounded-xl border-border/70 bg-background/55 px-4 shadow-sm backdrop-blur-md placeholder:text-muted-foreground/70" />
      </div>

      <div className="grid gap-2">
        <Label id="review-service-label">{t('Layanan ', 'Service ')}<span className="font-normal text-muted-foreground">{t('(opsional)', '(optional)')}</span></Label>
        <Select value={serviceId ?? ''} onValueChange={(value) => setServiceId(value || null)} disabled={!services.length}>
          <SelectTrigger aria-labelledby="review-service-label" className="h-11 w-full rounded-xl border-border/70 bg-background/55 px-4 shadow-sm backdrop-blur-md">
            <SelectValue placeholder={services.length ? t('Pilih layanan yang Anda gunakan', 'Choose the service you used') : t('Belum ada layanan tersedia', 'No services available yet')}>
              {(value) => services.find((service) => service.id === value)?.name ?? t('Pilih layanan yang Anda gunakan', 'Choose the service you used')}
            </SelectValue>
          </SelectTrigger>
          <SelectContent className="rounded-xl border-border/70 bg-popover/95 shadow-xl backdrop-blur-xl">
            {services.map((service) => <SelectItem key={service.id} value={service.id} className="rounded-lg">{service.name}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      <fieldset className="grid gap-2">
        <legend className="text-sm font-medium">{t('Penilaian', 'Rating')}</legend>
        <div role="group" aria-label={t('Penilaian bintang', 'Star rating')} className="flex w-fit items-center gap-1 rounded-xl border border-border/70 bg-background/45 px-3 py-2 shadow-sm backdrop-blur-md">
          {labels.map((label, index) => {
            const value = index + 1;
            const selected = value <= rating;
            return (
              <button
                key={value}
                type="button"
                aria-label={t(`${value} dari 5 bintang: ${label}`, `${value} of 5 stars: ${label}`)}
                aria-pressed={rating === value}
                title={t(`${value} bintang — ${label}`, `${value} stars — ${label}`)}
                onClick={() => { setRating(value); setMessage(''); }}
                className="rounded-lg p-1.5 text-muted-foreground/45 outline-none transition duration-300 hover:scale-110 hover:text-amber-400 focus-visible:ring-2 focus-visible:ring-amber-400/70 aria-pressed:text-amber-400"
              >
                <Star className={`size-7 transition-colors duration-300 sm:size-8 ${selected ? 'fill-amber-400 text-amber-400' : ''}`} />
              </button>
            );
          })}
        </div>
        <p aria-live="polite" className="min-h-5 text-xs text-muted-foreground">{rating ? t(`${rating} dari 5 bintang · ${labels[rating - 1]}`, `${rating} of 5 stars · ${labels[rating - 1]}`) : t('Pilih 1 sampai 5 bintang untuk memberi penilaian.', 'Choose 1 to 5 stars to rate.')}</p>
      </fieldset>

      <div className="grid gap-2">
        <Label htmlFor="review-description">{t('Ulasan', 'Review')}</Label>
        <Textarea id="review-description" placeholder={t('Ceritakan pengalaman Anda menggunakan layanan kami...', 'Tell us about your experience with our services...')} value={description} onChange={(event) => setDescription(event.target.value)} required minLength={5} maxLength={2000} rows={5} className="min-h-32 resize-y rounded-xl border-border/70 bg-background/55 px-4 py-3 shadow-sm backdrop-blur-md placeholder:text-muted-foreground/70" />
        <p className="text-right text-xs text-muted-foreground">{description.length}/2000</p>
      </div>

      <Button type="submit" disabled={busy} className="h-12 rounded-full text-[15px] font-semibold">
        {busy && <LoaderCircle className="size-4 animate-spin" />}
        {busy ? t('Mengirim ulasan…', 'Sending review…') : t('Kirim ulasan', 'Send review')}
      </Button>
      {message && <p role={messageIsError ? 'alert' : 'status'} className={`rounded-xl border px-4 py-3 text-sm leading-6 ${messageIsError ? 'border-destructive/20 bg-destructive/5 text-destructive' : 'border-primary/15 bg-primary/5 text-foreground'}`}>{message}</p>}
    </form>
    <AlertDialog open={successOpen} onOpenChange={setSuccessOpen}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <div className="mb-2 flex size-12 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600"><CheckCircle2 className="size-6" /></div>
          <AlertDialogTitle>{t('Testimoni Anda sudah tayang', 'Your review is live')}</AlertDialogTitle>
          <AlertDialogDescription>{t('Terima kasih sudah berbagi pengalaman. Testimoni Anda langsung ditampilkan di website. Jika belum terlihat, muat ulang halaman dalam beberapa detik.', 'Thanks for sharing your experience. Your review is now shown on the website. If you do not see it yet, reload the page in a few seconds.')}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogAction onClick={() => setSuccessOpen(false)}>{t('Mengerti', 'Got it')}</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
    </>
  );
}
