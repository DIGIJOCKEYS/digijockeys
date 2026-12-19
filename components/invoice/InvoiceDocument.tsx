import type { ReactNode } from 'react';
import Image from 'next/image';
import { siteUrl } from '@/lib/seo';
import { formatDate, formatRupiah, formatWhatsApp, lastUpdate, logoUrl, receiptOf, sortAdjustments, summarize, terbilang, type InvoiceContact, type SharedInvoice } from '@/lib/invoices';
import './invoice-document.css';

interface SheetProps {
  title: string;
  number: string;
  updated?: string | null;
  note: string | null;
  contact: InvoiceContact;
  /** False for a report that is not addressed to anyone. */
  closing?: boolean;
  children: ReactNode;
}

/** Header, body and footer shared by every printed document. The outer table only repeats the page margins when printing. */
export function Sheet({ title, number, updated, note, contact, closing = true, children }: SheetProps) {
  return (
    <table className="inv-sheet" role="presentation">
      <thead><tr><td className="inv-gap-top" /></tr></thead>
      <tfoot><tr><td className="inv-gap-bottom" /></tr></tfoot>
      <tbody>
        <tr>
          <td>
            <div className="inv-page">
              <div className="inv-head">
                <div className="inv-brand">
                  <div className="inv-logo"><Image src="/logo.png" alt="" width={512} height={512} unoptimized loading="eager" /></div>
                  <div>
                    <strong>DigiJockeys</strong>
                    <p className="inv-small">Website, desain, dan bantuan akademik</p>
                  </div>
                </div>
                <div className="inv-title">
                  <p>{title}</p>
                  <strong>{number}</strong>
                  {updated && <p className="inv-small">Diperbarui {formatDate(updated)}</p>}
                </div>
              </div>
              <div className="inv-body">
                {children}
                <div className="inv-end">
                  {note && (
                    <div>
                      <p className="inv-heading">Catatan</p>
                      <p className="inv-small inv-note">{note}</p>
                    </div>
                  )}
                  {closing && (
                    <div className="inv-closing">
                      <p>Hormat kami,</p>
                      <strong>DigiJockeys</strong>
                    </div>
                  )}
                </div>
              </div>
              <div className="inv-foot">
                <span>WhatsApp {contact.whatsapp}</span>
                <span>{contact.email}</span>
                <span>{siteUrl.replace(/^https?:\/\//, '')}</span>
              </div>
            </div>
          </td>
        </tr>
      </tbody>
    </table>
  );
}

function ClientInfo({ label, client }: { label: string; client: SharedInvoice['clients'] }) {
  return (
    <div>
      <p className="inv-soft">{label}</p>
      <strong>{client.name || (client.whatsapp && formatWhatsApp(client.whatsapp))}</strong>
      {client.name && client.whatsapp && <p>{formatWhatsApp(client.whatsapp)}</p>}
    </div>
  );
}

const inOrder = <Row extends { sort_order: number }>(rows: Row[]) => [...rows].sort((a, b) => a.sort_order - b.sort_order);

export function InvoiceDocument({ invoice, contact }: { invoice: SharedInvoice; contact: InvoiceContact }) {
  const { total, paid, remaining, percent, settled } = summarize(invoice);
  const cancelled = invoice.work_status === 'cancelled';
  const items = inOrder(invoice.invoice_items);
  const adjustments = sortAdjustments(invoice.invoice_adjustments);
  const extras = adjustments.filter((row) => row.amount > 0);
  const payments = [...invoice.payments].sort((a, b) => a.number - b.number);
  const banks = inOrder(invoice.invoice_bank_accounts);

  return (
    <Sheet title="Invoice" number={invoice.number} updated={lastUpdate(invoice)} note={invoice.client_note} contact={contact}>
      {cancelled ? (
        <div className="inv-key">
          <div><p className="inv-big">Dibatalkan</p><p>Pesanan ini tidak dilanjutkan.</p></div>
          <div><p>Sudah dibayar</p><strong>{formatRupiah(paid)}</strong></div>
        </div>
      ) : settled ? (
        <div className="inv-key" data-tone="done">
          <div><p className="inv-big">Lunas</p><p>Terima kasih, pembayaran Anda sudah lengkap.</p></div>
          {payments.length > 0 && <div><p>Dibayar penuh pada</p><strong>{formatDate(payments[payments.length - 1].paid_on)}</strong></div>}
        </div>
      ) : (
        <div className="inv-key">
          <div><p>{paid ? 'Sisa yang perlu dibayar' : 'Total yang perlu dibayar'}</p><p className="inv-big">{formatRupiah(remaining)}</p></div>
          <div>
            <p>Bayar paling lambat</p>
            <strong>{formatDate(invoice.due_date)}</strong>
            <p className="inv-small">{paid ? `Sudah dibayar ${percent}%` : 'Belum dibayar'}</p>
          </div>
        </div>
      )}

      <div className="inv-info">
        <ClientInfo label="Ditagihkan kepada" client={invoice.clients} />
        <dl>
          <dt>Tanggal invoice</dt><dd>{formatDate(invoice.invoice_date)}</dd>
          {invoice.target_date && <><dt>Target selesai</dt><dd>{formatDate(invoice.target_date)}</dd></>}
          {invoice.revision && <><dt>Revisi</dt><dd>{invoice.revision}</dd></>}
        </dl>
      </div>

      <table className="inv-table">
        <thead><tr><th className="inv-no">No</th><th>Pekerjaan</th></tr></thead>
        <tbody>
          {items.map((item, index) => (
            <tr key={index}>
              <td>{index + 1}</td>
              <td><strong>{item.service_name}</strong><ul>{item.points.map((point, position) => <li key={position}>{point}</li>)}</ul></td>
            </tr>
          ))}
          {extras.map((row, index) => (
            <tr key={`extra-${index}`}>
              <td>{items.length + index + 1}</td>
              <td><strong>{row.description}</strong><p className="inv-small inv-soft">Tambahan, {formatDate(row.adjusted_on)}</p></td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="inv-two">
        <div>
          {!settled && !cancelled && (
            <>
              <p className="inv-heading">Cara membayar</p>
              <p className="inv-small inv-soft">{banks.length > 1 ? 'Transfer ke salah satu rekening ini.' : 'Transfer ke rekening ini.'}</p>
              <div className="inv-banks">
                {banks.map(({ bank_accounts: bank }, index) => (
                  <div key={index} className="inv-bank">
                    {bank.logo_path && <Image className="inv-bank-logo" src={logoUrl(bank.logo_path)} alt="" width={160} height={160} unoptimized loading="eager" />}
                    <div>
                      <p className="inv-small inv-soft">{bank.bank_name}</p>
                      <strong>{bank.account_number}</strong>
                      <p className="inv-small">a.n. {bank.account_holder}</p>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
        <dl className="inv-sums">
          {adjustments.length > 0 && <div><dt>Harga awal</dt><dd>{formatRupiah(invoice.price)}</dd></div>}
          {adjustments.map((row, index) => (
            <div key={index}><dt>{row.amount > 0 ? `Tambahan, pekerjaan no. ${items.length + extras.indexOf(row) + 1}` : `Potongan: ${row.description}`}</dt><dd>{row.amount > 0 ? '+ ' : '− '}{formatRupiah(Math.abs(row.amount))}</dd></div>
          ))}
          {(adjustments.length > 0 || payments.length > 0 || cancelled) && <div className="inv-total"><dt>Total harga</dt><dd>{formatRupiah(total)}</dd></div>}
          {payments.map((row) => <div key={row.number}><dt>Pembayaran {row.number}<span className="inv-small inv-soft">{formatDate(row.paid_on)}</span></dt><dd>− {formatRupiah(row.amount)}</dd></div>)}
          {!cancelled && <div className="inv-due"><dt>{paid ? 'Sisa tagihan' : 'Total tagihan'}</dt><dd>{formatRupiah(remaining)}</dd></div>}
        </dl>
      </div>
    </Sheet>
  );
}

/** Proof of one payment. Shows the totals of that moment, whatever happened to the invoice since. */
export function ReceiptDocument({ invoice, number, contact }: { invoice: SharedInvoice; number: number; contact: InvoiceContact }) {
  const receipt = receiptOf(invoice.payments, number);
  if (!receipt) return null;
  const { payment, history, total, paid, remaining, percent } = receipt;

  return (
    <Sheet title="Kwitansi" number={`${invoice.number}/${number}`} note="Simpan kwitansi ini sebagai bukti pembayaran Anda." contact={contact}>
      <div className="inv-key" data-tone={remaining ? undefined : 'done'}>
        <div><p>Jumlah diterima</p><p className="inv-big">{formatRupiah(payment.amount)}</p><p>{terbilang(payment.amount)}</p></div>
        <div><p>Diterima pada</p><strong>{formatDate(payment.paid_on)}</strong><p className="inv-small">Pembayaran ke-{number}{remaining ? '' : ', lunas'}</p></div>
      </div>
      <div className="inv-info">
        <ClientInfo label="Telah terima dari" client={invoice.clients} />
        <div><p className="inv-soft">Untuk pembayaran</p><strong>Invoice {invoice.number}</strong><p className="inv-small">{inOrder(invoice.invoice_items).map((item) => item.service_name).join(', ')}</p></div>
      </div>
      <table className="inv-table">
        <thead><tr><th className="inv-no">No</th><th>Waktu pembayaran</th><th className="inv-amount">Nominal</th></tr></thead>
        <tbody>
          {history.map((row) => (
            <tr key={row.number} style={row.number === number ? { fontWeight: 700 } : undefined}>
              <td>{row.number}</td>
              <td>{formatDate(row.paid_on)}{row.number === number && <span className="inv-tag">Kwitansi ini</span>}</td>
              <td className="inv-amount">{formatRupiah(row.amount)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="inv-two">
        <div />
        <dl className="inv-sums">
          <div><dt>Total harga</dt><dd>{formatRupiah(total)}</dd></div>
          <div><dt>Total dibayar ({percent}%)</dt><dd>− {formatRupiah(paid)}</dd></div>
          <div className="inv-due"><dt>Sisa tagihan</dt><dd>{formatRupiah(remaining)}</dd></div>
        </dl>
      </div>
    </Sheet>
  );
}
