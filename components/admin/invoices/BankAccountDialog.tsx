'use client';

import { useState, type FormEvent } from 'react';
import { LoaderCircle, Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { createClient } from '@/lib/supabase/client';
import { BANK_COLUMNS, type BankAccount } from '@/lib/invoices';
import { BankLogo, Field, prepareImage, saveErrorText } from './fields';

interface BankAccountDialogProps {
  account: BankAccount | null;
  onClose: () => void;
  onSaved: (account: BankAccount) => void;
}

/** Add or edit one account. Mount it only while open, so it always starts fresh. */
export default function BankAccountDialog({ account, onClose, onSaved }: BankAccountDialogProps) {
  const [form, setForm] = useState({ bank_name: account?.bank_name ?? '', account_number: account?.account_number ?? '', account_holder: account?.account_holder ?? '' });
  const [logo, setLogo] = useState<File | null>(null);
  const [keepLogo, setKeepLogo] = useState(true);
  const [tried, setTried] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const missing = (key: keyof typeof form) => (tried && !form[key].trim() ? 'Wajib diisi.' : undefined);
  const oldLogo = account?.logo_path ?? null;

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    event.stopPropagation(); // the invoice form opens this dialog too
    setTried(true);
    const values = { bank_name: form.bank_name.trim(), account_number: form.account_number.trim(), account_holder: form.account_holder.trim() };
    if (Object.values(values).some((value) => !value)) return;
    setSaving(true);
    setError('');
    const db = createClient();
    const media = db.storage.from('site-media');
    const fail = (message: string) => {
      setSaving(false);
      setError(message);
    };

    let logo_path = keepLogo ? oldLogo : null;
    if (logo) {
      const image = await prepareImage(logo, 400);
      if (!image) return fail('Logo harus berupa gambar PNG, JPG, atau WebP.');
      logo_path = `bank-logos/${crypto.randomUUID()}.${image.extension}`;
      const { error: failure } = await media.upload(logo_path, image.body, { contentType: image.body.type });
      if (failure) return fail('Logo gagal diunggah. Coba lagi, atau simpan tanpa logo.');
    }
    const table = db.from('bank_accounts');
    const { data, error: failure } = await (account ? table.update({ ...values, logo_path }).eq('id', account.id) : table.insert({ ...values, logo_path })).select(BANK_COLUMNS).single();
    if (failure) {
      if (logo && logo_path) await media.remove([logo_path]);
      return fail(saveErrorText(failure));
    }
    if (oldLogo && oldLogo !== logo_path) await media.remove([oldLogo]);
    onSaved(data as BankAccount);
  };

  const input = (key: keyof typeof form, label: string, placeholder: string, maxLength: number) => (
    <Field id={`bank-${key}`} label={label} error={missing(key)}>
      <Input id={`bank-${key}`} value={form[key]} maxLength={maxLength} placeholder={placeholder} aria-invalid={Boolean(missing(key))} aria-describedby={`bank-${key}-note`} onChange={(event) => setForm({ ...form, [key]: event.target.value })} />
    </Field>
  );

  return (
    <Dialog open onOpenChange={(open) => !open && !saving && onClose()}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{account ? 'Ubah rekening' : 'Tambah rekening'}</DialogTitle>
          <DialogDescription>{account ? 'Perubahan juga berlaku di invoice lama yang memakai rekening ini.' : 'Bisa rekening bank atau e-wallet.'}</DialogDescription>
        </DialogHeader>
        <form id="bank-form" onSubmit={submit} className="space-y-4" noValidate>
          {input('bank_name', 'Bank atau e-wallet', 'BCA, DANA, GoPay…', 60)}
          {input('account_number', 'Nomor', '1234567890', 40)}
          {input('account_holder', 'Atas nama', 'Nama pemilik rekening', 120)}
          <Field id="bank-logo" label="Logo (opsional)" hint="PNG, JPG, atau WebP. Tampil di invoice.">
            {oldLogo && keepLogo && !logo && (
              <div className="flex items-center gap-3">
                <BankLogo path={oldLogo} />
                <Button type="button" variant="outline" size="sm" onClick={() => setKeepLogo(false)}>Hapus logo</Button>
              </div>
            )}
            <Input id="bank-logo" type="file" accept="image/png,image/jpeg,image/webp" aria-describedby="bank-logo-note" onChange={(event) => setLogo(event.target.files?.[0] ?? null)} />
          </Field>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        </form>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose} disabled={saving}>Batal</Button>
          <Button type="submit" form="bank-form" disabled={saving}>
            {saving ? <LoaderCircle className="animate-spin" /> : <Save />}
            Simpan
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
