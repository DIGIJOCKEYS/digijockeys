'use client';

import { useEffect, useRef, useState, type ClipboardEvent, type FormEvent, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { LoaderCircle, Plus, Save, Trash2 } from 'lucide-react';
import ConfirmDialog from '@/components/shared/ConfirmDialog';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { createClient } from '@/lib/supabase/client';
import { internationalNumber } from '@/lib/social';
import { BANK_COLUMNS, MAX_AMOUNT, clientLabel, formatRupiah, formatWhatsApp, fromInput, nowInput, toInput, type BankAccount, type Client, type Invoice } from '@/lib/invoices';
import BankAccountDialog from './BankAccountDialog';
import { BankLogo, Field, LoadState, MoneyInput, RevisionField, TimeInput, saveErrorText, selectClass } from './fields';

type Options = { services: Array<{ id: string; name: string }>; clients: Client[]; banks: BankAccount[] };

const OTHER = 'other'; // a service that is not in the list
const MAX_POINTS = 40; // also a check in supabase/invoices.sql
const defaultNote = 'DP tidak dikembalikan jika pesanan dibatalkan. Pekerjaan di luar daftar di atas dihitung terpisah.';

/** One piece of work per line; bullets pasted from a chat are dropped. */
const toPoints = (text: string) => text.split('\n').map((line) => line.replace(/^\s*(?:[-*•–]|\d+[.)])\s+/, '').trim()).filter(Boolean);

function toForm(invoice: Invoice | null) {
  return {
    client_id: invoice?.clients.id ?? '',
    name: invoice?.clients.name ?? '',
    whatsapp: invoice?.clients.whatsapp ? formatWhatsApp(invoice.clients.whatsapp) : '',
    // An order has one service. It is stored as the invoice's only item.
    service_id: invoice ? (invoice.invoice_items[0]?.service_id ?? OTHER) : '',
    service_name: invoice?.invoice_items[0]?.service_name ?? '',
    points: invoice?.invoice_items[0]?.points ?? [''],
    revision: invoice?.revision ?? '',
    price: invoice?.price ?? 0,
    invoice_date: invoice ? toInput(invoice.invoice_date) : nowInput(),
    target_date: invoice?.target_date ? toInput(invoice.target_date) : '',
    due_date: invoice ? toInput(invoice.due_date) : '',
    banks: invoice ? [...invoice.invoice_bank_accounts].sort((a, b) => a.sort_order - b.sort_order).map((row) => row.bank_accounts.id) : [],
    client_note: invoice ? (invoice.client_note ?? '') : defaultNote,
    private_note: invoice?.private_note ?? '',
  };
}

type FormState = ReturnType<typeof toForm>;

function validate(form: FormState) {
  const errors: Record<string, string> = {};
  const whatsapp = internationalNumber(form.whatsapp);
  if (!form.name.trim() && !whatsapp) errors.client = 'Isi nama atau nomor WA, minimal salah satu.';
  else if (form.whatsapp.trim() && !/^\d{8,15}$/.test(whatsapp ?? '')) errors.client = 'Nomor WA tidak lengkap. Contoh: 0812-3456-7890.';
  if (!form.service_name.trim()) errors.service = 'Pilih atau tulis layanannya.';
  const points = form.points.flatMap(toPoints).length;
  if (!points) errors.points = 'Tulis minimal satu pekerjaan.';
  else if (points > MAX_POINTS) errors.points = `Maksimal ${MAX_POINTS} pekerjaan.`;
  if (!form.price) errors.price = 'Isi total harga yang disepakati.';
  else if (form.price > MAX_AMOUNT) errors.price = `Maksimal ${formatRupiah(MAX_AMOUNT)}.`;
  if (!form.invoice_date) errors.invoice_date = 'Isi tanggal dan jamnya.';
  if (!form.due_date) errors.due_date = 'Isi tanggal dan jamnya.';
  else if (form.due_date < form.invoice_date) errors.due_date = 'Tidak boleh sebelum tanggal invoice.';
  if (!form.banks.length) errors.banks = 'Pilih minimal satu rekening.';
  return errors;
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-4 border-b border-border py-6 first:pt-0 last:border-0 last:pb-0">
      <h3 className="text-base font-semibold">{title}</h3>
      {children}
    </section>
  );
}

interface InvoiceFormDialogProps {
  /** Null creates a new invoice. */
  invoice: Invoice | null;
  onClose: () => void;
  onSaved: (id: string) => void;
}

/** Creates or edits an invoice. Mount it only while open, so it always starts fresh. */
export default function InvoiceFormDialog({ invoice, onClose, onSaved }: InvoiceFormDialogProps) {
  const formRef = useRef<HTMLFormElement>(null);
  const [options, setOptions] = useState<Options | null>(null);
  const [form, setForm] = useState<FormState>(() => toForm(invoice));
  const [initial, setInitial] = useState(form);
  const [failed, setFailed] = useState(false);
  const [tried, setTried] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [addingBank, setAddingBank] = useState(false);
  const [discarding, setDiscarding] = useState(false);

  const errors: Record<string, string> = tried ? validate(form) : {};
  const set = (patch: Partial<FormState>) => setForm((current) => ({ ...current, ...patch }));

  useEffect(() => {
    let active = true;
    void (async () => {
      const db = createClient();
      const [services, clients, banks] = await Promise.all([
        db.from('services').select('id,name').order('name'),
        db.from('clients').select('id,name,whatsapp').order('created_at', { ascending: false }),
        db.from('bank_accounts').select(BANK_COLUMNS).order('created_at'),
      ]);
      if (!active) return;
      if (services.error || clients.error || banks.error) return setFailed(true);
      const accounts = banks.data as BankAccount[];
      const usable = accounts.filter((bank) => bank.is_active);
      if (!invoice && usable.length === 1) {
        const start = { ...toForm(null), banks: [usable[0].id] };
        setForm(start);
        setInitial(start);
      }
      setOptions({ services: services.data, clients: clients.data as Client[], banks: accounts });
    })();
    return () => {
      active = false;
    };
  }, [invoice]);

  /** Adds an empty row below `index` and puts the cursor in it. */
  const addPoint = (index: number) => {
    flushSync(() => set({ points: form.points.toSpliced(index + 1, 0, '') }));
    document.getElementById(`point-${index + 1}`)?.focus();
  };

  /** A list pasted from a chat becomes one row per line. */
  const pastePoints = (event: ClipboardEvent<HTMLInputElement>, index: number) => {
    const lines = toPoints(event.clipboardData.getData('text'));
    if (lines.length < 2) return;
    event.preventDefault();
    set({ points: form.points.toSpliced(index, 1, ...(form.points[index].trim() ? [form.points[index]] : []), ...lines) });
  };

  /** Asks first when something was typed, so a stray click never loses it. */
  const close = () => {
    if (saving) return;
    if (JSON.stringify(form) === JSON.stringify(initial)) onClose();
    else setDiscarding(true);
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setTried(true);
    setSaveError('');
    if (Object.keys(validate(form)).length) {
      // Once the messages are on screen, go to the first one.
      requestAnimationFrame(() => formRef.current?.querySelector('p.text-destructive')?.scrollIntoView({ block: 'center' }));
      return;
    }
    setSaving(true);
    const { data, error } = await createClient().rpc('save_invoice', {
      p_id: invoice?.id ?? null,
      p_client_id: form.client_id || null,
      p_client_name: form.name,
      p_client_whatsapp: internationalNumber(form.whatsapp) ?? '',
      p_price: form.price,
      p_invoice_date: fromInput(form.invoice_date),
      p_target_date: form.target_date ? fromInput(form.target_date) : null,
      p_due_date: fromInput(form.due_date),
      p_revision: form.revision,
      p_client_note: form.client_note,
      p_private_note: form.private_note,
      p_items: [{ service_id: form.service_id === OTHER ? null : form.service_id, service_name: form.service_name.trim(), points: form.points.flatMap(toPoints) }],
      p_bank_account_ids: form.banks,
    });
    setSaving(false);
    if (error) return setSaveError(saveErrorText(error));
    onSaved(data as string);
  };

  const shownBanks = options?.banks.filter((bank) => bank.is_active || form.banks.includes(bank.id)) ?? [];
  const hasHistory = Boolean(invoice && (invoice.payments.length || invoice.invoice_adjustments.length));

  return (
    <Dialog open disablePointerDismissal onOpenChange={(open) => !open && close()}>
      <DialogContent className="flex max-h-[92dvh] flex-col gap-0 p-0 sm:max-w-3xl">
        <DialogHeader className="border-b border-border p-6">
          <DialogTitle className="text-lg">{invoice ? `Ubah ${invoice.number}` : 'Buat invoice'}</DialogTitle>
          <DialogDescription>Semua jam memakai WIB.</DialogDescription>
        </DialogHeader>

        <div className="min-h-0 flex-1 overflow-y-auto p-6">
          <LoadState loading={!options} failed={failed} />
          {options && (
            <form ref={formRef} id="invoice-form" onSubmit={submit} noValidate>
              <Section title="Klien">
                {options.clients.length > 0 && (
                  <Field id="client" label="Pilih klien" hint={form.client_id ? 'Mengubah nama atau nomor di bawah juga berlaku untuk invoice lain milik klien ini.' : undefined}>
                    <select
                      id="client"
                      className={selectClass}
                      value={form.client_id}
                      onChange={(event) => {
                        const client = options.clients.find((item) => item.id === event.target.value);
                        set({ client_id: client?.id ?? '', name: client?.name ?? '', whatsapp: client?.whatsapp ? formatWhatsApp(client.whatsapp) : '' });
                      }}
                    >
                      <option value="">Klien baru</option>
                      {options.clients.map((client) => <option key={client.id} value={client.id}>{client.name && client.whatsapp ? `${client.name} (${formatWhatsApp(client.whatsapp)})` : clientLabel(client)}</option>)}
                    </select>
                  </Field>
                )}
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field id="client-name" label="Nama">
                    <Input id="client-name" value={form.name} maxLength={120} aria-invalid={Boolean(errors.client)} aria-describedby="client-either-note" onChange={(event) => set({ name: event.target.value })} />
                  </Field>
                  <Field id="client-whatsapp" label="Nomor WA">
                    <Input id="client-whatsapp" type="tel" value={form.whatsapp} maxLength={24} placeholder="0812-3456-7890" aria-invalid={Boolean(errors.client)} aria-describedby="client-either-note" onChange={(event) => set({ whatsapp: event.target.value })} />
                  </Field>
                </div>
                <p id="client-either-note" className={errors.client ? 'text-sm text-destructive' : 'text-xs text-muted-foreground'}>{errors.client ?? 'Cukup isi salah satu. Yang Anda isi akan tampil di invoice.'}</p>
              </Section>

              <Section title="Pesanan">
                <Field id="service" label="Layanan" error={errors.service}>
                  <select
                    id="service"
                    className={selectClass}
                    value={form.service_id}
                    aria-invalid={Boolean(errors.service)}
                    aria-describedby="service-note"
                    onChange={(event) => {
                      const value = event.target.value;
                      set({ service_id: value, service_name: options.services.find((service) => service.id === value)?.name ?? '' });
                    }}
                  >
                    <option value="" disabled>Pilih layanan</option>
                    {options.services.map((service) => <option key={service.id} value={service.id}>{service.name}</option>)}
                    <option value={OTHER}>Layanan lain (tulis sendiri)</option>
                  </select>
                </Field>
                {form.service_id === OTHER && <Input aria-label="Nama layanan" placeholder="Nama layanan" value={form.service_name} maxLength={160} onChange={(event) => set({ service_name: event.target.value })} />}
                <fieldset className="space-y-2">
                  <legend className="mb-2 text-sm font-medium">Yang dikerjakan</legend>
                  {form.points.map((point, index) => (
                    <div key={index} className="flex items-center gap-2">
                      <Input
                        id={`point-${index}`}
                        aria-label={`Pekerjaan ${index + 1}`}
                        value={point}
                        maxLength={300}
                        placeholder={index === 0 ? 'Contoh: Landing page satu halaman' : undefined}
                        aria-invalid={Boolean(errors.points)}
                        aria-describedby={errors.points ? 'points-note' : undefined}
                        onChange={(event) => set({ points: form.points.with(index, event.target.value) })}
                        onPaste={(event) => pastePoints(event, index)}
                        onKeyDown={(event) => {
                          // Enter goes to the next row instead of saving the invoice.
                          if (event.key !== 'Enter' || event.nativeEvent.isComposing) return;
                          event.preventDefault();
                          if (point.trim()) addPoint(index);
                        }}
                      />
                      <Button type="button" variant="ghost" size="icon" className="shrink-0 text-destructive hover:text-destructive" aria-label={`Hapus pekerjaan ${index + 1}`} disabled={form.points.length === 1} onClick={() => set({ points: form.points.toSpliced(index, 1) })}>
                        <Trash2 />
                      </Button>
                    </div>
                  ))}
                  {errors.points && <p id="points-note" className="text-sm text-destructive">{errors.points}</p>}
                  <Button type="button" variant="outline" className="w-full" onClick={() => addPoint(form.points.length - 1)}><Plus />Tambah pekerjaan</Button>
                </fieldset>
                <RevisionField id="revision" value={form.revision} onChange={(revision) => set({ revision })} />
              </Section>

              <Section title="Harga dan tanggal">
                <Field id="price" label={hasHistory ? 'Harga awal' : 'Total harga'} error={errors.price} hint={hasHistory ? 'Ubah hanya jika salah ketik. Untuk harga tambahan atau diskon, pakai tombol Tambah biaya di halaman invoice.' : 'Harga yang sudah disepakati dengan klien.'}>
                  <MoneyInput id="price" value={form.price} invalid={Boolean(errors.price)} onChange={(price) => set({ price })} />
                </Field>
                <div className="grid gap-4 sm:grid-cols-3">
                  <Field id="invoice-date" label="Tanggal invoice" error={errors.invoice_date}>
                    <TimeInput id="invoice-date" value={form.invoice_date} invalid={Boolean(errors.invoice_date)} onChange={(invoice_date) => set({ invoice_date })} />
                  </Field>
                  <Field id="target-date" label="Target selesai (opsional)">
                    <TimeInput id="target-date" value={form.target_date} onChange={(target_date) => set({ target_date })} />
                  </Field>
                  <Field id="due-date" label="Jatuh tempo" error={errors.due_date}>
                    <TimeInput id="due-date" min={form.invoice_date} value={form.due_date} invalid={Boolean(errors.due_date)} onChange={(due_date) => set({ due_date })} />
                  </Field>
                </div>
              </Section>

              <Section title="Rekening yang ditampilkan">
                <fieldset className="space-y-2">
                  <legend className="sr-only">Rekening yang ditampilkan di invoice</legend>
                  {shownBanks.map((bank) => (
                    <label key={bank.id} className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border border-border px-3 py-2 text-sm has-checked:border-primary has-checked:bg-muted/50">
                      <input type="checkbox" className="size-4 shrink-0 accent-primary" checked={form.banks.includes(bank.id)} onChange={(event) => set({ banks: event.target.checked ? [...form.banks, bank.id] : form.banks.filter((value) => value !== bank.id) })} />
                      {bank.logo_path && <BankLogo path={bank.logo_path} />}
                      <span><span className="font-medium">{bank.bank_name}</span> <span className="tabular-nums">{bank.account_number}</span> <span className="text-muted-foreground">a.n. {bank.account_holder}</span></span>
                    </label>
                  ))}
                </fieldset>
                {errors.banks && <p className="text-sm text-destructive">{errors.banks}</p>}
                <Button type="button" variant="outline" onClick={() => setAddingBank(true)}><Plus />Tambah rekening</Button>
              </Section>

              <Section title="Catatan">
                <Field id="client-note" label="Catatan untuk klien (opsional)" hint="Tampil di invoice.">
                  <Textarea id="client-note" value={form.client_note} maxLength={1000} aria-describedby="client-note-note" onChange={(event) => set({ client_note: event.target.value })} />
                </Field>
                <Field id="private-note" label="Catatan pribadi (opsional)" hint="Hanya terlihat oleh Anda, tidak pernah tampil di invoice.">
                  <Textarea id="private-note" value={form.private_note} maxLength={2000} aria-describedby="private-note-note" onChange={(event) => set({ private_note: event.target.value })} />
                </Field>
              </Section>
            </form>
          )}
        </div>

        <div className="space-y-3 border-t border-border p-4 sm:px-6">
          {saveError && <p role="alert" className="text-sm text-destructive">{saveError}</p>}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={close} disabled={saving}>Batal</Button>
            <Button type="submit" form="invoice-form" disabled={saving || !options}>
              {saving ? <LoaderCircle className="animate-spin" /> : <Save />}
              {invoice ? 'Simpan perubahan' : 'Simpan invoice'}
            </Button>
          </DialogFooter>
        </div>

        {addingBank && options && (
          <BankAccountDialog
            account={null}
            onClose={() => setAddingBank(false)}
            onSaved={(bank) => {
              setOptions({ ...options, banks: [...options.banks, bank] });
              set({ banks: [...form.banks, bank.id] });
              setAddingBank(false);
            }}
          />
        )}
        <ConfirmDialog open={discarding} onOpenChange={setDiscarding} title="Tutup tanpa menyimpan?" description="Yang sudah Anda isi akan hilang." confirmText="Tutup" cancelText="Lanjut mengisi" onConfirm={onClose} />
      </DialogContent>
    </Dialog>
  );
}
