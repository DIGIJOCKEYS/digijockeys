'use client';

import { useState, type FormEvent } from 'react';
import { LoaderCircle, Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { createClient } from '@/lib/supabase/client';
import { formatRupiah, paidPercent, fromInput, nowInput, summarize, type Invoice } from '@/lib/invoices';
import { Field, MoneyInput, TimeInput, prepareImage, saveErrorText } from './fields';

const MAX_PDF = 5 * 1024 * 1024; // the bucket's limit

/** The file as it is stored: photos become a small WebP, a PDF stays as it is. */
async function prepareProof(file: File) {
  if (file.type === 'application/pdf') return file.size <= MAX_PDF ? { body: file as Blob, extension: 'pdf' } : null;
  return prepareImage(file);
}

interface PaymentDialogProps {
  invoice: Invoice;
  onClose: () => void;
  onSaved: (message: string) => void;
}

/** Records money received. The database numbers it, so each payment has its own receipt. */
export default function PaymentDialog({ invoice, onClose, onSaved }: PaymentDialogProps) {
  const { total, paid, remaining } = summarize(invoice);
  const [amount, setAmount] = useState(0);
  const [paidOn, setPaidOn] = useState(nowInput);
  const [proof, setProof] = useState<File | null>(null);
  const [tried, setTried] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const amountError = !amount ? 'Isi nominal yang dibayar klien.' : amount > remaining ? `Melebihi sisa tagihan ${formatRupiah(remaining)}. Kalau ada pekerjaan tambahan, pakai Tambah biaya dulu.` : '';
  const dateError = !paidOn ? 'Isi tanggal dan jamnya.' : paidOn > nowInput() ? 'Waktunya belum terjadi.' : '';
  const half = Math.ceil(total / 2) - paid;

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setTried(true);
    if (amountError || dateError) return;
    setSaving(true);
    setError('');
    const db = createClient();
    let proofPath: string | null = null;
    if (proof) {
      const file = await prepareProof(proof);
      if (!file) {
        setSaving(false);
        return setError('Bukti transfer harus berupa foto atau PDF maksimal 5 MB.');
      }
      proofPath = `${invoice.id}/${crypto.randomUUID()}.${file.extension}`;
      const { error: failure } = await db.storage.from('payment-proofs').upload(proofPath, file.body, { contentType: file.body.type });
      if (failure) {
        setSaving(false);
        return setError('Bukti transfer gagal diunggah. Coba lagi, atau simpan tanpa bukti.');
      }
    }
    const { error: failure } = await db.from('payments').insert({ invoice_id: invoice.id, amount, paid_on: fromInput(paidOn), proof_path: proofPath });
    if (failure) {
      if (proofPath) await db.storage.from('payment-proofs').remove([proofPath]);
      setSaving(false);
      return setError(failure.message.includes('PAID_OVER_TOTAL') ? 'Nominal melebihi sisa tagihan. Muat ulang halaman untuk melihat sisa terbaru.' : saveErrorText(failure));
    }
    onSaved(amount === remaining ? 'Pembayaran tersimpan. Invoice ini sudah lunas.' : `Pembayaran tersimpan. Sisa tagihan ${formatRupiah(remaining - amount)}.`);
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Catat pembayaran</DialogTitle>
          <DialogDescription>Sisa tagihan {formatRupiah(remaining)} dari total {formatRupiah(total)}.</DialogDescription>
        </DialogHeader>
        <form id="payment-form" onSubmit={submit} className="space-y-4" noValidate>
          <Field
            id="payment-amount"
            label="Nominal"
            error={tried ? amountError : ''}
            hint={amount > 0 && amount <= remaining ? `Setelah ini: ${amount === remaining ? 'lunas' : `dibayar ${paidPercent(paid + amount, total)}%, sisa ${formatRupiah(remaining - amount)}`}.` : 'Persentase dan sisa dihitung otomatis.'}
          >
            <MoneyInput id="payment-amount" value={amount} invalid={tried && Boolean(amountError)} onChange={setAmount} />
            <div className="flex flex-wrap gap-2 pt-0.5">
              {half > 0 && <Button type="button" variant="outline" size="sm" onClick={() => setAmount(half)}>{paid ? 'Genapkan 50%' : 'DP 50%'} ({formatRupiah(half)})</Button>}
              <Button type="button" variant="outline" size="sm" onClick={() => setAmount(remaining)}>Lunas ({formatRupiah(remaining)})</Button>
            </div>
          </Field>
          <Field id="payment-date" label="Waktu bayar (WIB)" error={tried ? dateError : ''}>
            <TimeInput id="payment-date" max={nowInput()} value={paidOn} invalid={tried && Boolean(dateError)} onChange={setPaidOn} />
          </Field>
          <Field id="payment-proof" label="Bukti transfer (opsional)" hint="Foto atau PDF. Hanya Anda yang bisa melihatnya.">
            <Input id="payment-proof" type="file" accept="image/*,application/pdf" aria-describedby="payment-proof-note" onChange={(event) => setProof(event.target.files?.[0] ?? null)} />
          </Field>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        </form>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose} disabled={saving}>Batal</Button>
          <Button type="submit" form="payment-form" disabled={saving}>{saving ? <LoaderCircle className="animate-spin" /> : <Save />}Simpan</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
