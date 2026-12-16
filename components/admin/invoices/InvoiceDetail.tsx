'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, Copy, ExternalLink, FileDown, MessageCircle, Pencil, Plus, Trash2 } from 'lucide-react';
import { InvoiceDocument, ReceiptDocument } from '@/components/invoice/InvoiceDocument';
import { useSheetPrint } from '@/components/invoice/useSheetPrint';
import ConfirmDialog from '@/components/shared/ConfirmDialog';
import PageHeader from '@/components/shared/PageHeader';
import { notify } from '@/components/shared/ActionToast';
import { Button } from '@/components/ui/button';
import { Card, CardAction, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { siteUrl } from '@/lib/seo';
import { createClient } from '@/lib/supabase/client';
import { getWhatsAppUrl } from '@/lib/social';
import { INVOICE_COLUMNS, clientLabel, formatDate, formatRupiah, invoiceMessage, isPast, linkExpiry, receiptMessage, sortAdjustments, summarize, toContact, workStatuses, type Adjustment, type Invoice, type Payment, type WorkStatus } from '@/lib/invoices';
import AdjustmentDialog from './AdjustmentDialog';
import InvoiceFormDialog from './InvoiceFormDialog';
import PaymentBadge from './PaymentBadge';
import PaymentDialog from './PaymentDialog';
import { LoadState, saveErrorText, selectClass } from './fields';

type Deleting = { kind: 'invoice' } | { kind: 'payment'; row: Payment } | { kind: 'adjustment'; row: Adjustment };

/** One invoice: its document, payments, price changes and everything that can be done with it. */
export default function InvoiceDetail({ id }: { id: string }) {
  const router = useRouter();
  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [contact, setContact] = useState(() => toContact(null));
  const [failed, setFailed] = useState(false);
  const [dialog, setDialog] = useState<'edit' | 'payment' | 'adjustment' | null>(null);
  const [deleting, setDeleting] = useState<Deleting | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const { print, sheet } = useSheetPrint();

  const load = useCallback(async () => {
    const db = createClient();
    const [result, settings] = await Promise.all([db.from('invoices').select(INVOICE_COLUMNS).eq('id', id).single(), db.from('site_settings').select('whatsapp,email').eq('id', 1).maybeSingle()]);
    if (settings.data) setContact(toContact(settings.data));
    setFailed(Boolean(result.error));
    if (!result.error) setInvoice(result.data as unknown as Invoice);
  }, [id]);

  useEffect(() => {
    // Initial fetch from Supabase; state is set once the request resolves.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  if (!invoice) return <LoadState loading failed={failed} />;

  const { total, paid, remaining, settled } = summarize(invoice);
  const payments = [...invoice.payments].sort((a, b) => a.number - b.number);
  const adjustments = sortAdjustments(invoice.invoice_adjustments);
  const cancelled = invoice.work_status === 'cancelled';
  const finished = invoice.work_status === 'done';
  const expiry = linkExpiry(invoice);
  const expired = Boolean(expiry && isPast(expiry));
  // Always the public address: the client cannot open localhost.
  const link = expired || cancelled ? null : `${siteUrl}/invoice/${invoice.share_token}`;
  const whatsappUrl = (message: string) => getWhatsAppUrl(invoice.clients.whatsapp, message) ?? `https://wa.me/?text=${encodeURIComponent(message)}`;

  const saved = (message: string) => {
    setDialog(null);
    notify(message);
    void load();
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(link ?? '');
      notify('Link berhasil disalin.');
    } catch {
      setError(`Link tidak bisa disalin otomatis. Salin dari sini: ${link}`);
    }
  };

  const setWorkStatus = async (work_status: WorkStatus) => {
    setError('');
    const { error: failure } = await createClient().from('invoices').update({ work_status }).eq('id', id);
    if (failure) return setError(saveErrorText(failure));
    setInvoice({ ...invoice, work_status });
  };

  const openProof = async (path: string) => {
    setError('');
    const tab = window.open('', '_blank'); // opened now, because browsers block it after waiting
    const { data } = await createClient().storage.from('payment-proofs').createSignedUrl(path, 60);
    if (data && tab) tab.location.href = data.signedUrl;
    else {
      tab?.close();
      setError('Bukti transfer gagal dibuka. Coba lagi.');
    }
  };

  const remove = async () => {
    if (!deleting) return;
    setBusy(true);
    setError('');
    const db = createClient();
    const { error: failure } = deleting.kind === 'invoice' ? await db.from('invoices').delete().eq('id', id) : await db.from(deleting.kind === 'payment' ? 'payments' : 'invoice_adjustments').delete().eq('id', deleting.row.id);
    if (!failure && deleting.kind === 'payment' && deleting.row.proof_path) await db.storage.from('payment-proofs').remove([deleting.row.proof_path]);
    setBusy(false);
    setDeleting(null);
    if (failure) return setError(saveErrorText(failure));
    if (deleting.kind === 'invoice') {
      notify(`${invoice.number} berhasil dihapus.`);
      return router.push('/admin/invoices');
    }
    notify(deleting.kind === 'payment' ? 'Pembayaran berhasil dihapus.' : 'Perubahan harga berhasil dihapus.');
    void load();
  };

  const deletingText = !deleting ? '' : deleting.kind === 'invoice' ? 'Invoice ini dihapus permanen dan nomornya tidak dipakai lagi.' : deleting.kind === 'payment' ? `Pembayaran ke-${deleting.row.number} sebesar ${formatRupiah(deleting.row.amount)} dan kwitansinya dihapus permanen.` : `"${deleting.row.description}" (${formatRupiah(deleting.row.amount)}) dihapus dan total harga dihitung ulang.`;

  return (
    <div className="space-y-6">
      <PageHeader
        title={invoice.number}
        description={clientLabel(invoice.clients)}
        breadcrumb={<Link href="/admin/invoices" className="inline-flex items-center gap-1 hover:text-foreground"><ArrowLeft className="size-4" />Invoice</Link>}
        action={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => setDialog('edit')}><Pencil />Ubah</Button>
            <Button variant="outline" onClick={() => print(`Invoice ${invoice.number}`, <InvoiceDocument invoice={invoice} contact={contact} />)}><FileDown />Simpan PDF</Button>
            <Button className="text-base" render={<a href={whatsappUrl(invoiceMessage(invoice, link))} target="_blank" rel="noopener noreferrer" />}><MessageCircle />Kirim ke WA</Button>
          </div>
        }
      />
      {error && <p role="alert" className="rounded-lg border border-destructive/40 bg-destructive/5 px-4 py-3 text-sm text-destructive">{error}</p>}

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,24rem)_minmax(0,1fr)]">
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>{cancelled ? 'Sudah dibayar' : settled ? 'Total dibayar' : 'Sisa tagihan'}</CardTitle>
              <CardAction><PaymentBadge invoice={invoice} /></CardAction>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-3xl font-semibold tracking-tight tabular-nums">{formatRupiah(cancelled || settled ? paid : remaining)}</p>
              <dl className="grid grid-cols-[1fr_auto] gap-y-1.5 tabular-nums [&>dd]:text-right">
                <dt className="text-muted-foreground">Total harga</dt><dd>{formatRupiah(total)}</dd>
                <dt className="text-muted-foreground">Sudah dibayar</dt><dd>{formatRupiah(paid)}</dd>
                <dt className="text-muted-foreground">Jatuh tempo</dt><dd>{formatDate(invoice.due_date)}</dd>
              </dl>
              {!settled && !cancelled && <Button className="w-full" size="lg" onClick={() => setDialog('payment')}><Plus />Catat pembayaran</Button>}
              <div className="space-y-1.5 border-t border-border pt-4">
                <label htmlFor="work-status" className="text-sm font-medium">Status pengerjaan</label>
                <select id="work-status" className={selectClass} value={invoice.work_status} onChange={(event) => setWorkStatus(event.target.value as WorkStatus)}>
                  {workStatuses.map((status) => <option key={status.value} value={status.value}>{status.label}</option>)}
                </select>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>Pembayaran</CardTitle></CardHeader>
            <CardContent>
              {payments.length === 0 ? (
                <p className="text-muted-foreground">Belum ada pembayaran. Setiap pembayaran yang dicatat punya kwitansi sendiri.</p>
              ) : (
                <ul className="divide-y divide-border">
                  {payments.map((payment) => (
                    <li key={payment.id} className="space-y-2 py-3 first:pt-0 last:pb-0">
                      <div className="flex items-baseline justify-between gap-3">
                        <span>Pembayaran {payment.number}<span className="block text-xs text-muted-foreground">{formatDate(payment.paid_on)}</span></span>
                        <span className="font-semibold tabular-nums">{formatRupiah(payment.amount)}</span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        <Button variant="outline" size="sm" onClick={() => print(`Kwitansi ${invoice.number}-${payment.number}`, <ReceiptDocument invoice={invoice} number={payment.number} contact={contact} />)}><FileDown />Kwitansi</Button>
                        <Button variant="outline" size="sm" className="text-sm" render={<a href={whatsappUrl(receiptMessage(invoice, payment.number, link))} target="_blank" rel="noopener noreferrer" />}><MessageCircle />Kirim ke WA</Button>
                        {payment.proof_path && <Button variant="outline" size="sm" onClick={() => openProof(payment.proof_path!)}>Lihat bukti</Button>}
                        {/* Only the latest, so the numbers of sent receipts stay in order. */}
                        {payment.number === payments.length && <Button variant="ghost" size="icon-sm" aria-label={`Hapus pembayaran ke-${payment.number}`} title="Hapus" className="text-destructive hover:text-destructive" onClick={() => setDeleting({ kind: 'payment', row: payment })}><Trash2 /></Button>}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>Perubahan harga</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              {adjustments.length > 0 && (
                <ul className="divide-y divide-border">
                  {adjustments.map((row) => (
                    <li key={row.id} className="flex items-center gap-3 py-2 first:pt-0">
                      <span className="min-w-0 flex-1 wrap-anywhere">{row.description}<span className="block text-xs text-muted-foreground">{row.amount > 0 ? 'Tambahan' : 'Potongan'}, {formatDate(row.adjusted_on)}</span></span>
                      <span className="font-medium tabular-nums">{row.amount > 0 ? '+' : ''}{formatRupiah(row.amount)}</span>
                      <Button variant="ghost" size="icon-sm" aria-label={`Hapus ${row.description}`} title="Hapus" className="text-destructive hover:text-destructive" onClick={() => setDeleting({ kind: 'adjustment', row })}><Trash2 /></Button>
                    </li>
                  ))}
                </ul>
              )}
              {finished || cancelled ? (
                <p className="text-muted-foreground">{finished ? 'Pekerjaan sudah selesai. Untuk permintaan baru, buat invoice baru.' : 'Pesanan ini dibatalkan.'}</p>
              ) : (
                <Button variant="outline" className="w-full" onClick={() => setDialog('adjustment')}><Plus />Tambah biaya atau potongan</Button>
              )}
            </CardContent>
          </Card>

          {invoice.private_note && (
            <Card>
              <CardHeader><CardTitle>Catatan pribadi</CardTitle></CardHeader>
              <CardContent><p className="whitespace-pre-line wrap-anywhere">{invoice.private_note}</p></CardContent>
            </Card>
          )}

          {payments.length === 0 && <Button variant="ghost" className="text-destructive hover:text-destructive" onClick={() => setDeleting({ kind: 'invoice' })}><Trash2 />Hapus invoice</Button>}
        </div>

        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-muted-foreground">
              {cancelled ? 'Link klien tidak aktif karena pesanan dibatalkan.' : !expiry ? 'Link klien aktif sampai 1 hari setelah lunas.' : expired ? `Link klien sudah berakhir pada ${formatDate(expiry)}.` : `Link klien aktif sampai ${formatDate(expiry)}.`}
            </p>
            {link && (
              <div className="flex gap-1.5">
                <Button variant="outline" size="sm" onClick={copyLink}><Copy />Salin link</Button>
                <Button variant="outline" size="sm" className="text-base" render={<a href={`/invoice/${invoice.share_token}`} target="_blank" rel="noopener noreferrer" />}><ExternalLink />Lihat</Button>
              </div>
            )}
          </div>
          <div className="inv-preview overflow-hidden rounded-lg shadow-sm ring-1 ring-foreground/10"><InvoiceDocument invoice={invoice} contact={contact} /></div>
        </div>
      </div>

      {sheet}
      {dialog === 'edit' && <InvoiceFormDialog invoice={invoice} onClose={() => setDialog(null)} onSaved={() => saved('Perubahan berhasil disimpan.')} />}
      {dialog === 'payment' && <PaymentDialog invoice={invoice} onClose={() => setDialog(null)} onSaved={saved} />}
      {dialog === 'adjustment' && <AdjustmentDialog invoice={invoice} onClose={() => setDialog(null)} onSaved={saved} />}
      <ConfirmDialog open={Boolean(deleting)} onOpenChange={(open) => !open && setDeleting(null)} title={deleting?.kind === 'invoice' ? `Hapus ${invoice.number}?` : 'Hapus catatan ini?'} description={deletingText} confirmText="Hapus" cancelText="Batal" onConfirm={remove} loading={busy} />
    </div>
  );
}
