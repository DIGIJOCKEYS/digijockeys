'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { CalendarClock, Landmark, Plus, ReceiptText, Search } from 'lucide-react';
import EmptyState from '@/components/shared/EmptyState';
import PageHeader from '@/components/shared/PageHeader';
import Pagination from '@/components/shared/Pagination';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { syncCalendar } from '@/lib/calendar-sync';
import { createClient } from '@/lib/supabase/client';
import { INVOICE_ROW_COLUMNS, clientLabel, formatDate, formatRupiah, summarize, workStatusLabel, type InvoiceRow } from '@/lib/invoices';
import BankAccountsDialog from './BankAccountsDialog';
import CalendarDialog from './CalendarDialog';
import InvoiceFormDialog from './InvoiceFormDialog';
import PaymentBadge from './PaymentBadge';
import { LoadState } from './fields';

const PAGE_SIZE = 10;

const filters = [
  { key: 'all', label: 'Semua' },
  { key: 'open', label: 'Belum lunas' },
  { key: 'settled', label: 'Lunas' },
  { key: 'cancelled', label: 'Batal' },
] as const;
type FilterKey = (typeof filters)[number]['key'];

function matches(invoice: InvoiceRow, filter: FilterKey, search: string) {
  const cancelled = invoice.work_status === 'cancelled';
  if (filter === 'cancelled' && !cancelled) return false;
  if ((filter === 'open' || filter === 'settled') && (cancelled || summarize(invoice).settled !== (filter === 'settled'))) return false;
  const text = [invoice.number, invoice.clients.name, invoice.clients.whatsapp, clientLabel(invoice.clients), ...invoice.invoice_items.map((item) => item.service_name)].join(' ').toLowerCase();
  return text.includes(search.trim().toLowerCase());
}

/** All invoices, newest first, with search and a payment filter. */
export default function InvoicesPageClient() {
  const router = useRouter();
  const [dialog, setDialog] = useState<'new' | 'banks' | 'calendar' | null>(null);
  const [invoices, setInvoices] = useState<InvoiceRow[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [filter, setFilter] = useState<FilterKey>('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  useEffect(() => {
    void (async () => {
      // shortcut: loads every invoice (the API stops at 1000 rows), move search and paging to the database before that.
      const { data, error } = await createClient().from('invoices').select(INVOICE_ROW_COLUMNS).order('created_at', { ascending: false });
      if (error) setFailed(true);
      else setInvoices(data as unknown as InvoiceRow[]);
    })();
  }, []);

  const shown = invoices?.filter((invoice) => matches(invoice, filter, search)) ?? [];
  const newButton = <Button onClick={() => setDialog('new')}><Plus />Buat invoice</Button>;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Invoice"
        description="Tagihan, pembayaran, dan kwitansi untuk klien."
        action={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => setDialog('calendar')}><CalendarClock />Google Calendar</Button>
            <Button variant="outline" onClick={() => setDialog('banks')}><Landmark />Daftar rekening</Button>
            {Boolean(invoices?.length) && newButton}
          </div>
        }
      />
      <LoadState loading={!invoices} failed={failed} />
      {invoices?.length === 0 && <EmptyState icon={<ReceiptText className="size-6" />} title="Belum ada invoice" description="Buat invoice setelah harga disepakati dengan klien. Pembayarannya dicatat dari sini juga." action={newButton} />}
      {Boolean(invoices?.length) && (
        <>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div role="group" aria-label="Saring invoice" className="flex flex-wrap gap-1.5">
              {filters.map(({ key, label }) => (
                <Button key={key} size="sm" variant={filter === key ? 'default' : 'outline'} aria-pressed={filter === key} onClick={() => { setFilter(key); setPage(1); }}>{label}</Button>
              ))}
            </div>
            <div className="relative sm:w-72">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input type="search" aria-label="Cari invoice" placeholder="Cari nomor, klien, atau layanan" className="pl-8" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} />
            </div>
          </div>
          <Card className="py-0">
            <CardContent className="p-0">
              {shown.length === 0 ? (
                <p className="px-6 py-12 text-center text-muted-foreground">Tidak ada invoice yang cocok.</p>
              ) : (
                <ul className="divide-y divide-border">
                  {shown.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map((invoice, index) => {
                    const { total, remaining, settled } = summarize(invoice);
                    return (
                      <li key={invoice.id}>
                        <Link href={`/admin/invoices/${invoice.id}`} className="grid grid-cols-[1.5rem_minmax(0,1fr)] gap-x-4 gap-y-2 px-4 py-4 transition-colors hover:bg-muted/50 sm:grid-cols-[1.5rem_minmax(0,1fr)_auto_9rem] sm:items-center sm:px-6">
                          <span className="text-right text-muted-foreground tabular-nums">{(page - 1) * PAGE_SIZE + index + 1}</span>
                          <div className="min-w-0">
                            <p className="truncate font-semibold">{clientLabel(invoice.clients)}</p>
                            <p className="truncate text-muted-foreground">{invoice.invoice_items.map((item) => item.service_name).join(', ')}</p>
                            <p className="text-xs text-muted-foreground tabular-nums">{invoice.number}, jatuh tempo {formatDate(invoice.due_date)}</p>
                          </div>
                          <div className="col-start-2 flex flex-wrap items-center gap-2 sm:col-start-auto sm:flex-col sm:items-end sm:gap-1">
                            <PaymentBadge invoice={invoice} />
                            {invoice.work_status !== 'cancelled' && <span className="text-xs text-muted-foreground">{workStatusLabel(invoice.work_status)}</span>}
                          </div>
                          <div className="col-start-2 tabular-nums sm:col-start-auto sm:text-right">
                            <p className="font-semibold">{formatRupiah(total)}</p>
                            {!settled && invoice.work_status !== 'cancelled' && remaining !== total && <p className="text-xs text-muted-foreground">Sisa {formatRupiah(remaining)}</p>}
                          </div>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
              <Pagination page={page} pageSize={PAGE_SIZE} total={shown.length} onPageChange={setPage} label="Halaman invoice" />
            </CardContent>
          </Card>
        </>
      )}
      {dialog === 'banks' && <BankAccountsDialog onClose={() => setDialog(null)} />}
      {dialog === 'calendar' && <CalendarDialog onClose={() => setDialog(null)} />}
      {dialog === 'new' && (
        <InvoiceFormDialog
          invoice={null}
          onClose={() => setDialog(null)}
          onSaved={(id) => {
            setDialog(null);
            syncCalendar();
            router.push(`/admin/invoices/${id}`);
          }}
        />
      )}
    </div>
  );
}
