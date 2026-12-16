'use client';

import { useState, type FormEvent } from 'react';
import { LoaderCircle, Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { createClient } from '@/lib/supabase/client';
import { MAX_AMOUNT, formatRupiah, fromInput, nowInput, summarize, toInput, type Invoice } from '@/lib/invoices';
import { Field, MoneyInput, TimeInput, saveErrorText } from './fields';

interface AdjustmentDialogProps {
  invoice: Invoice;
  onClose: () => void;
  onSaved: (message: string) => void;
}

/** Adds extra cost or a discount. The original price stays, so the client can see what changed. */
export default function AdjustmentDialog({ invoice, onClose, onSaved }: AdjustmentDialogProps) {
  const { total, paid } = summarize(invoice);
  const [kind, setKind] = useState<'extra' | 'discount'>('extra');
  const dates = { target_date: invoice.target_date ? toInput(invoice.target_date) : '', due_date: toInput(invoice.due_date) };
  const [form, setForm] = useState({ description: '', amount: 0, adjusted_on: nowInput(), ...dates });
  const [tried, setTried] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const set = (patch: Partial<typeof form>) => setForm((current) => ({ ...current, ...patch }));

  const extra = kind === 'extra';
  const newTotal = total + (extra ? form.amount : -form.amount);
  const found = {
    description: form.description.trim() ? '' : 'Wajib diisi.',
    amount: !form.amount ? 'Isi nominalnya.' : newTotal <= 0 ? 'Potongan harus lebih kecil dari total harga.' : newTotal < paid ? `Potongan terlalu besar, karena klien sudah membayar ${formatRupiah(paid)}.` : form.amount > MAX_AMOUNT ? `Maksimal ${formatRupiah(MAX_AMOUNT)}.` : '',
    adjusted_on: form.adjusted_on ? '' : 'Isi tanggal dan jamnya.',
    due_date: !form.due_date ? 'Isi tanggal dan jamnya.' : form.due_date < toInput(invoice.invoice_date) ? 'Tidak boleh sebelum tanggal invoice.' : '',
  };
  const shown = (key: keyof typeof found) => (tried ? found[key] : '');

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setTried(true);
    if (Object.values(found).some(Boolean)) return;
    setSaving(true);
    setError('');
    const db = createClient();
    // Dates first: saving them twice is harmless, adding the cost twice is not.
    if (form.due_date !== dates.due_date || form.target_date !== dates.target_date) {
      const { error: failure } = await db.from('invoices').update({ due_date: fromInput(form.due_date), target_date: form.target_date ? fromInput(form.target_date) : null }).eq('id', invoice.id);
      if (failure) {
        setSaving(false);
        return setError(saveErrorText(failure));
      }
    }
    const { error: failure } = await db.from('invoice_adjustments').insert({
      invoice_id: invoice.id,
      description: form.description.trim(),
      amount: extra ? form.amount : -form.amount,
      adjusted_on: fromInput(form.adjusted_on),
    });
    if (failure) {
      setSaving(false);
      return setError(saveErrorText(failure));
    }
    onSaved(`${extra ? 'Tambahan biaya' : 'Potongan'} tersimpan. Total sekarang ${formatRupiah(newTotal)}.`);
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Ubah harga</DialogTitle>
          <DialogDescription>Total sekarang {formatRupiah(total)}. Harga awal tetap terlihat di invoice.</DialogDescription>
        </DialogHeader>
        <form id="adjustment-form" onSubmit={submit} className="space-y-4" noValidate>
          <div role="group" aria-label="Jenis perubahan" className="grid grid-cols-2 gap-2">
            <Button type="button" variant={extra ? 'default' : 'outline'} aria-pressed={extra} onClick={() => setKind('extra')}>Tambah biaya</Button>
            <Button type="button" variant={extra ? 'outline' : 'default'} aria-pressed={!extra} onClick={() => setKind('discount')}>Potongan</Button>
          </div>
          <Field id="adjustment-description" label={extra ? 'Pekerjaan tambahan' : 'Alasan potongan'} error={shown('description')}>
            <Input id="adjustment-description" value={form.description} maxLength={160} placeholder={extra ? 'Halaman galeri' : 'Diskon pelanggan lama'} aria-invalid={Boolean(shown('description'))} aria-describedby="adjustment-description-note" onChange={(event) => set({ description: event.target.value })} />
          </Field>
          <Field id="adjustment-amount" label="Nominal" error={shown('amount')} hint={form.amount > 0 && newTotal > 0 ? `Total menjadi ${formatRupiah(newTotal)}.` : undefined}>
            <MoneyInput id="adjustment-amount" value={form.amount} invalid={Boolean(shown('amount'))} onChange={(amount) => set({ amount })} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="adjustment-date" label="Waktu (WIB)" error={shown('adjusted_on')}>
              <TimeInput id="adjustment-date" value={form.adjusted_on} invalid={Boolean(shown('adjusted_on'))} onChange={(adjusted_on) => set({ adjusted_on })} />
            </Field>
            <Field id="adjustment-target" label="Target selesai">
              <TimeInput id="adjustment-target" value={form.target_date} onChange={(target_date) => set({ target_date })} />
            </Field>
            <Field id="adjustment-due" label="Jatuh tempo" error={shown('due_date')}>
              <TimeInput id="adjustment-due" min={toInput(invoice.invoice_date)} value={form.due_date} invalid={Boolean(shown('due_date'))} onChange={(due_date) => set({ due_date })} />
            </Field>
          </div>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        </form>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose} disabled={saving}>Batal</Button>
          <Button type="submit" form="adjustment-form" disabled={saving}>{saving ? <LoaderCircle className="animate-spin" /> : <Save />}Simpan</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
