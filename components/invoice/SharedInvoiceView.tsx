'use client';

import { FileDown, Star } from 'lucide-react';
import { formatDate, type InvoiceContact, type SharedInvoice } from '@/lib/invoices';
import { reviewPath } from '@/lib/reviews';
import { InvoiceDocument, ReceiptDocument } from './InvoiceDocument';
import { useSheetPrint } from './useSheetPrint';

const buttonClass =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0e1822] [&_svg]:size-4';

interface SharedInvoiceViewProps {
  invoice: SharedInvoice;
  contact: InvoiceContact;
  /** Null while the invoice is not paid in full. */
  expiresAt: string | null;
}

/** What a client sees behind their link: the invoice, and its PDFs. Always light, like the paper. */
export default function SharedInvoiceView({ invoice, contact, expiresAt }: SharedInvoiceViewProps) {
  const { print, sheet } = useSheetPrint();
  const payments = [...invoice.payments].sort((a, b) => a.number - b.number);

  return (
    <main className="min-h-dvh bg-[#e6e9ed] px-3 py-4 text-[#0f1a2a] sm:px-6 sm:py-8">
      <div className="mx-auto max-w-[820px] space-y-4">
        <h1 className="sr-only">Invoice {invoice.number}</h1>
        <div className="rounded-lg bg-white p-4 sm:p-5">
          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
            <button type="button" className={`${buttonClass} bg-[#0e1822] text-white hover:bg-[#1c2a3a]`} onClick={() => print(`Invoice ${invoice.number}`, <InvoiceDocument invoice={invoice} contact={contact} />)}><FileDown />Download invoice</button>
            {payments.map(({ number }) => (
              <button key={number} type="button" className={`${buttonClass} border border-[#c3cad2] hover:bg-[#f1f3f5]`} onClick={() => print(`Kwitansi ${invoice.number}-${number}`, <ReceiptDocument invoice={invoice} number={number} contact={contact} />)}><FileDown />Download kwitansi {payments.length > 1 ? number : ''}</button>
            ))}
            {expiresAt && <a href={reviewPath(invoice.invoice_items[0]?.service_name)} target="_blank" rel="noopener" className={`${buttonClass} border border-[#c3cad2] hover:bg-[#f1f3f5]`}><Star />Tulis ulasan</a>}
          </div>
          <p className="mt-3 text-sm text-[#4f5a6a]">
            Di jendela yang muncul, pilih Simpan sebagai PDF.
            {expiresAt && ` Link ini aktif sampai ${formatDate(expiresAt)}, jadi simpan PDF-nya sebelum itu.`}
          </p>
        </div>
        <div className="inv-preview inv-fluid overflow-hidden rounded-lg bg-white"><InvoiceDocument invoice={invoice} contact={contact} /></div>
      </div>
      {sheet}
    </main>
  );
}
