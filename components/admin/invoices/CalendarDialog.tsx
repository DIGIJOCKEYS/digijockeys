'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { Copy, LoaderCircle, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { CALENDAR_SCRIPT, SCRIPT_URL } from '@/lib/calendar';
import { clearDueDates, readCalendarUrl, sendDueDates } from '@/lib/calendar-sync';
import { createClient } from '@/lib/supabase/client';
import { Field, LoadState } from './fields';

const saveUrl = (calendar_url: string | null) => createClient().from('admin_settings').upsert({ id: 1, calendar_url });
const sentText = (count: number) => (count ? `${count} jatuh tempo sudah ada di Google Calendar.` : 'Google Calendar sudah tersambung. Belum ada tagihan yang terbuka.');

/** Connects the due dates to the admin's Google Calendar. Mount it only while open. */
export default function CalendarDialog({ onClose }: { onClose: () => void }) {
  const [url, setUrl] = useState<string | null | undefined>(undefined); // undefined while loading, null when not connected
  const [failed, setFailed] = useState(false);
  const [typed, setTyped] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    readCalendarUrl().then(setUrl, () => setFailed(true));
  }, []);

  /** Runs one action at a time; its result or `failure` is shown. */
  const run = async (action: () => Promise<string>, failure: string) => {
    setBusy(true);
    setError('');
    setMessage('');
    try {
      setMessage(await action());
    } catch (cause) {
      console.error('Google Calendar:', cause);
      setError(failure);
    }
    setBusy(false);
  };

  const connect = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const next = typed.trim();
    if (!SCRIPT_URL.test(next)) return setError('URL-nya harus diawali https://script.google.com/macros/s/ dan berakhiran /exec.');
    void run(async () => {
      const count = await sendDueDates(next);
      const { error: failure } = await saveUrl(next);
      if (failure) throw failure;
      setUrl(next);
      return sentText(count);
    }, 'Belum tersambung. Periksa langkah 4 (akses harus "Siapa saja") dan langkah 5 (izin), lalu coba lagi.');
  };

  const resend = () => run(async () => sentText(await sendDueDates(url!)), 'Google belum menjawab. Periksa koneksi, lalu coba lagi. Kalau skripnya sudah Anda hapus, putuskan lalu sambungkan ulang.');

  const disconnect = () =>
    run(async () => {
      // The address goes away even when Google does not answer, for example because the script was deleted.
      const cleared = await clearDueDates(url!).then(() => true, () => false);
      const { error: failure } = await saveUrl(null);
      if (failure) throw failure;
      setUrl(null);
      setTyped('');
      return cleared ? 'Sambungan diputus dan jadwalnya dihapus dari kalender.' : 'Sambungan diputus. Jadwal lama masih ada di kalender, hapus kalender "Jatuh tempo DigiJockeys" dari Google Calendar.';
    }, 'Belum terputus. Periksa koneksi internet, lalu coba lagi.');

  const copy = async () => {
    setError('');
    try {
      await navigator.clipboard.writeText(CALENDAR_SCRIPT);
      setCopied(true);
    } catch {
      setError('Skrip tidak bisa disalin otomatis. Klik kotak skrip, lalu tekan Ctrl+A dan Ctrl+C.');
    }
  };

  return (
    <Dialog open onOpenChange={(open) => !open && !busy && onClose()}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="text-lg">Google Calendar</DialogTitle>
          <DialogDescription>Jatuh tempo invoice masuk sendiri ke kalender Anda, dengan pengingat 1 hari sebelumnya.</DialogDescription>
        </DialogHeader>
        <LoadState loading={url === undefined} failed={failed} />

        {url && (
          <div className="space-y-4">
            <p>Sudah tersambung. Jadwalnya ada di kalender <strong>Jatuh tempo DigiJockeys</strong>, ikut berubah saat invoice diubah, dan hilang saat invoice lunas atau batal.</p>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" onClick={resend} disabled={busy}>{busy ? <LoaderCircle className="animate-spin" /> : <RefreshCw />}Kirim ulang</Button>
              <Button variant="ghost" className="text-destructive hover:text-destructive" onClick={disconnect} disabled={busy}>Putuskan</Button>
            </div>
          </div>
        )}

        {url === null && (
          <form onSubmit={connect} className="space-y-4" noValidate>
            <p>Cukup sekali, sekitar 5 menit. Lebih mudah dari laptop.</p>
            <ol className="list-decimal space-y-3 pl-5">
              <li>Buka <a href="https://script.google.com/home/projects/create" target="_blank" rel="noopener noreferrer" className="font-medium underline underline-offset-2">proyek skrip baru</a>. Masuk dengan akun Google yang kalendernya Anda pakai.</li>
              <li className="space-y-2">
                <p>Hapus isi yang ada di sana, tempel skrip ini, lalu simpan dengan Ctrl+S.</p>
                <Textarea readOnly aria-label="Skrip kalender" rows={3} value={CALENDAR_SCRIPT} className="field-sizing-fixed font-mono text-xs" />
                <Button type="button" variant="outline" size="sm" onClick={copy}><Copy />{copied ? 'Skrip tersalin' : 'Salin skrip'}</Button>
              </li>
              <li>Klik <strong>Terapkan</strong> (Deploy), lalu <strong>Deployment baru</strong> (New deployment). Klik ikon roda gigi dan pilih <strong>Aplikasi web</strong> (Web app).</li>
              <li>Isi &quot;Jalankan sebagai&quot; (Execute as) dengan <strong>Saya</strong> (Me), dan &quot;Yang memiliki akses&quot; (Who has access) dengan <strong>Siapa saja</strong> (Anyone). Klik <strong>Terapkan</strong>.</li>
              <li>Klik <strong>Izinkan akses</strong> (Authorize access) dan pilih akun Anda. Kalau Google menulis aplikasinya belum diverifikasi, itu karena skripnya buatan sendiri. Klik <strong>Lanjutan</strong> (Advanced), lalu <strong>Buka</strong> (Go to), lalu izinkan.</li>
              <li>Salin <strong>URL Aplikasi web</strong> (Web app URL) dan tempel di bawah.</li>
            </ol>
            <Field id="calendar-url" label="URL Aplikasi web" hint="Jangan dibagikan. Yang memegang URL ini bisa mengubah kalender jatuh tempo Anda.">
              <Input id="calendar-url" type="url" autoComplete="off" value={typed} placeholder="https://script.google.com/macros/s/…/exec" aria-describedby="calendar-url-note" onChange={(event) => setTyped(event.target.value)} />
            </Field>
            <Button type="submit" className="w-full" disabled={busy || !typed.trim()}>{busy && <LoaderCircle className="animate-spin" />}Sambungkan</Button>
          </form>
        )}

        {message && <p role="status" className="text-sm font-medium">{message}</p>}
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      </DialogContent>
    </Dialog>
  );
}
