'use client';

import { useState, type FormEvent } from 'react';
import { LoaderCircle, Save } from 'lucide-react';
import { Field, MoneyInput, TimeInput, prepareProof, saveErrorText, selectClass } from '@/components/admin/invoices/fields';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { matchCategory, type CashEntry, type EntryKind } from '@/lib/finance';
import { MAX_AMOUNT, formatRupiah, fromInput, nowInput, toInput } from '@/lib/invoices';
import { createClient } from '@/lib/supabase/client';

const OTHER = 'other'; // a category that is not in the list yet

interface EntryDialogProps {
  kind: EntryKind;
  /** Null records a new one. */
  entry: CashEntry | null;
  categories: string[];
  onClose: () => void;
  onSaved: (message: string) => void;
}

/** Records or changes money out, or money in that has no invoice. Mount it only while open. */
export default function EntryDialog({ kind, entry, categories, onClose, onSaved }: EntryDialogProps) {
  const expense = kind === 'expense';
  const [amount, setAmount] = useState(entry?.amount ?? 0);
  const [description, setDescription] = useState(entry?.description ?? '');
  const [choice, setChoice] = useState(entry?.category ?? '');
  const [ownCategory, setOwnCategory] = useState('');
  const [time, setTime] = useState(() => (entry ? toInput(entry.occurred_on) : nowInput()));
  const [proof, setProof] = useState<File | null>(null);
  const [tried, setTried] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const category = choice === OTHER ? matchCategory(ownCategory, categories) : choice;
  const errors = {
    amount: !amount ? 'Isi nominalnya.' : amount > MAX_AMOUNT ? `Maksimal ${formatRupiah(MAX_AMOUNT)}.` : '',
    description: description.trim() ? '' : expense ? 'Tulis uangnya untuk apa.' : 'Tulis uangnya dari mana.',
    category: !expense || category ? '' : 'Pilih atau tulis kategorinya.',
    time: !time ? 'Isi tanggal dan jamnya.' : time > nowInput() ? 'Waktunya belum terjadi.' : '',
  };
  const shown = (key: keyof typeof errors) => (tried ? errors[key] : '');

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setTried(true);
    if (Object.values(errors).some(Boolean)) return;
    setSaving(true);
    setError('');
    const db = createClient();
    const bucket = db.storage.from('payment-proofs');
    let proofPath = entry?.proof_path ?? null;
    if (proof) {
      const file = await prepareProof(proof);
      if (!file) {
        setSaving(false);
        return setError('Nota harus berupa foto atau PDF maksimal 5 MB.');
      }
      proofPath = `cash/${crypto.randomUUID()}.${file.extension}`;
      const { error: failure } = await bucket.upload(proofPath, file.body, { contentType: file.body.type });
      if (failure) {
        setSaving(false);
        return setError('Nota gagal diunggah. Coba lagi, atau simpan tanpa nota.');
      }
    }
    const row = { kind, amount, description: description.trim(), category: expense ? category : null, occurred_on: fromInput(time), proof_path: proofPath };
    const { error: failure } = entry ? await db.from('cash_entries').update(row).eq('id', entry.id) : await db.from('cash_entries').insert(row);
    // Keep one file: drop the old one once it is replaced, or the new one when saving failed.
    const unused = proof && (failure ? proofPath : entry?.proof_path);
    if (unused) await bucket.remove([unused]);
    if (failure) {
      setSaving(false);
      return setError(saveErrorText(failure));
    }
    onSaved(expense ? 'Uang keluar tersimpan.' : 'Pemasukan tersimpan.');
  };

  return (
    <Dialog open onOpenChange={(open) => !open && !saving && onClose()}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{entry ? 'Ubah' : 'Catat'} {expense ? 'uang keluar' : 'pemasukan lain'}</DialogTitle>
          <DialogDescription>{expense ? 'Uang yang dipindah ke tabungan sendiri tidak perlu dicatat.' : 'Untuk uang di luar invoice. Pembayaran klien sudah masuk otomatis.'}</DialogDescription>
        </DialogHeader>
        <form id="entry-form" onSubmit={submit} className="space-y-4" noValidate>
          <Field id="entry-amount" label="Nominal" error={shown('amount')}>
            <MoneyInput id="entry-amount" value={amount} invalid={Boolean(shown('amount'))} onChange={setAmount} />
          </Field>
          <Field id="entry-description" label={expense ? 'Untuk apa' : 'Dari mana'} error={shown('description')}>
            <Input id="entry-description" value={description} maxLength={200} placeholder={expense ? 'Contoh: perpanjang domain klien' : 'Contoh: komisi referral'} aria-invalid={Boolean(shown('description'))} aria-describedby="entry-description-note" onChange={(event) => setDescription(event.target.value)} />
          </Field>
          {expense && (
            <Field id="entry-category" label="Kategori" error={shown('category')}>
              <select id="entry-category" className={selectClass} value={choice} aria-invalid={Boolean(shown('category'))} aria-describedby="entry-category-note" onChange={(event) => setChoice(event.target.value)}>
                <option value="" disabled>Pilih kategori</option>
                {categories.map((name) => <option key={name} value={name}>{name}</option>)}
                <option value={OTHER}>Kategori baru (tulis sendiri)</option>
              </select>
              {choice === OTHER && <Input aria-label="Nama kategori baru" placeholder="Nama kategori baru" value={ownCategory} maxLength={60} onChange={(event) => setOwnCategory(event.target.value)} />}
            </Field>
          )}
          <Field id="entry-time" label="Waktu (WIB)" error={shown('time')}>
            <TimeInput id="entry-time" max={nowInput()} value={time} invalid={Boolean(shown('time'))} onChange={setTime} />
          </Field>
          <Field id="entry-proof" label={expense ? 'Foto nota (opsional)' : 'Bukti (opsional)'} hint={entry?.proof_path ? 'Sudah ada. Pilih file baru hanya untuk menggantinya.' : 'Foto atau PDF. Hanya Anda yang bisa melihatnya.'}>
            <Input id="entry-proof" type="file" accept="image/*,application/pdf" aria-describedby="entry-proof-note" onChange={(event) => setProof(event.target.files?.[0] ?? null)} />
          </Field>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        </form>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose} disabled={saving}>Batal</Button>
          <Button type="submit" form="entry-form" disabled={saving}>{saving ? <LoaderCircle className="animate-spin" /> : <Save />}Simpan</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
