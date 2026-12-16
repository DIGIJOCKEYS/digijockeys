'use client';

import type { ReactNode } from 'react';
import Image from 'next/image';
import { LoaderCircle } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { compressImage } from '@/lib/images/compressImage';
import { formatRupiah, logoUrl, parseRupiah } from '@/lib/invoices';
import { createClient } from '@/lib/supabase/client';

export const selectClass =
  'h-9 w-full rounded-md border border-input bg-transparent px-2.5 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30 [&>option]:bg-popover';

interface FieldProps {
  id: string;
  label: string;
  error?: string;
  hint?: ReactNode;
  children: ReactNode;
}

/** A label, its input, then the error or the hint. The input points at that text with aria-describedby={`${id}-note`}. */
export function Field({ id, label, error, hint, children }: FieldProps) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {error ? (
        <p id={`${id}-note`} className="text-sm text-destructive">{error}</p>
      ) : (
        hint && <p id={`${id}-note`} className="text-xs text-muted-foreground">{hint}</p>
      )}
    </div>
  );
}

interface MoneyInputProps {
  id: string;
  value: number;
  onChange: (value: number) => void;
  invalid?: boolean;
}

/** Rupiah with dots while typing. 0 shows as empty. */
export function MoneyInput({ id, value, onChange, invalid }: MoneyInputProps) {
  return (
    <Input
      id={id}
      inputMode="numeric"
      autoComplete="off"
      placeholder="Rp0"
      className="tabular-nums"
      value={value ? formatRupiah(value) : ''}
      aria-invalid={invalid}
      aria-describedby={`${id}-note`}
      onChange={(event) => onChange(parseRupiah(event.target.value))}
    />
  );
}

interface TimeInputProps {
  id: string;
  value: string;
  onChange: (value: string) => void;
  invalid?: boolean;
  min?: string;
  max?: string;
}

/** Date and time together, in WIB. */
export function TimeInput({ id, value, onChange, invalid, min, max }: TimeInputProps) {
  return <Input id={id} type="datetime-local" value={value} min={min || undefined} max={max} aria-invalid={invalid} aria-describedby={`${id}-note`} onChange={(event) => onChange(event.target.value)} />;
}

/** A bank's logo on white, so dark logos stay readable in dark mode. */
export function BankLogo({ path }: { path: string }) {
  return <Image src={logoUrl(path)} alt="" width={160} height={64} unoptimized className="h-8 w-14 shrink-0 rounded-md bg-white object-contain p-1 ring-1 ring-black/10" />;
}

/** An image ready to upload: smaller, as WebP (or PNG in browsers that cannot write WebP). Null when it is not an image. */
export async function prepareImage(file: File, maxDimension?: number) {
  const body = await compressImage(file, maxDimension).catch(() => null);
  return body && { body, extension: body.type === 'image/webp' ? 'webp' : 'png' };
}

const MAX_PDF = 5 * 1024 * 1024; // the bucket's limit

/** A proof as it is stored in payment-proofs: photos become a small WebP, a PDF stays as it is. */
export async function prepareProof(file: File) {
  if (file.type === 'application/pdf') return file.size <= MAX_PDF ? { body: file as Blob, extension: 'pdf' } : null;
  return prepareImage(file);
}

/** Opens a private proof in a new tab. False when that failed. */
export async function openProof(path: string) {
  const tab = window.open('', '_blank'); // opened now, because browsers block it after waiting
  if (tab) tab.opener = null; // the file gets no hold on the admin
  const { data } = await createClient().storage.from('payment-proofs').createSignedUrl(path, 60);
  if (data && tab) tab.location.href = data.signedUrl;
  else tab?.close();
  return Boolean(data && tab);
}

const revisionChoices = ['Gratis sampai ACC', 'Gratis 3 kali', 'Gratis selama 1 minggu', 'Tanpa revisi'];

/** Free text, with quick choices that can still be changed. */
export function RevisionField({ id, value, onChange }: { id: string; value: string; onChange: (value: string) => void }) {
  return (
    <Field id={id} label="Revisi (opsional)">
      <Input id={id} value={value} maxLength={120} placeholder="Pilih di bawah atau tulis sendiri" onChange={(event) => onChange(event.target.value)} />
      <div className="flex flex-wrap gap-1.5 pt-0.5">
        {revisionChoices.map((choice) => (
          <button
            key={choice}
            type="button"
            aria-pressed={value === choice}
            onClick={() => onChange(value === choice ? '' : choice)}
            className="rounded-full border border-border px-2.5 py-1 text-xs text-muted-foreground transition-colors hover:bg-muted hover:text-foreground aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground"
          >
            {choice}
          </button>
        ))}
      </div>
    </Field>
  );
}

/** The loading or failed message of an invoice page; nothing once the data is there. */
export function LoadState({ loading, failed }: { loading: boolean; failed: boolean }) {
  if (failed) return <p role="alert" className="rounded-lg border border-destructive/40 bg-destructive/5 px-4 py-3 text-sm text-destructive">Data gagal dimuat. Periksa koneksi internet, lalu muat ulang halaman.</p>;
  if (loading) return <p role="status" className="flex items-center gap-2 py-12 text-sm text-muted-foreground"><LoaderCircle className="size-4 animate-spin" />Memuat…</p>;
  return null;
}

/** What went wrong, in words the admin can act on. */
export function saveErrorText(error: { code?: string; message: string }) {
  if (error.message.includes('PAID_OVER_TOTAL')) return 'Total harga tidak boleh lebih kecil dari uang yang sudah dibayar klien.';
  if (error.message.includes('INVOICE_NOT_FOUND')) return 'Invoice ini sudah tidak ada. Muat ulang halaman.';
  if (error.code === '23505' && error.message.includes('clients')) return 'Nomor WA ini sudah dipakai klien lain. Pilih klien itu dari daftar.';
  if (error.code === '23503') return 'Data ini masih dipakai, jadi tidak bisa dihapus.';
  console.error('Invoice data was not saved:', error.message);
  return 'Belum tersimpan. Periksa koneksi internet, lalu coba lagi.';
}
