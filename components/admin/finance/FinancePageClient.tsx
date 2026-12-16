'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, FileDown, Minus, Paperclip, Pencil, Plus, Trash2 } from 'lucide-react';
import { BarList, Legend } from '@/components/admin/analytics/Charts';
import { LoadState, openProof, saveErrorText } from '@/components/admin/invoices/fields';
import { useSheetPrint } from '@/components/invoice/useSheetPrint';
import { notify } from '@/components/shared/ActionToast';
import ConfirmDialog from '@/components/shared/ConfirmDialog';
import PageHeader from '@/components/shared/PageHeader';
import Pagination from '@/components/shared/Pagination';
import { Button } from '@/components/ui/button';
import { Card, CardAction, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  ENTRY_COLUMNS, FINANCE_INVOICE_COLUMNS, categoriesOf, expensesByCategory, inPeriod, monthLabel, monthPeriod, monthsOf, movementsOf, rangeLabel, shortMonth, totalsOf, unpaidOf, yearPeriod,
  type CashEntry, type EntryKind, type FinanceData, type FinanceInvoice, type Period,
} from '@/lib/finance';
import { formatDate, formatRupiah, nowInput, toContact, type InvoiceContact } from '@/lib/invoices';
import { createClient } from '@/lib/supabase/client';
import EntryDialog from './EntryDialog';
import FinanceDocument from './FinanceDocument';

const INCOME = { label: 'Uang masuk', color: 'var(--chart-visits)' };
const EXPENSE = { label: 'Uang keluar', color: 'var(--chart-clicks)' };
const PAGE_SIZE = 10;

/** Every row of a table. The API gives at most 1000 at a time, and a missing row would make the totals wrong. */
async function readAll<Row>(table: string, columns: string): Promise<Row[]> {
  const db = createClient();
  const rows: Row[] = [];
  for (;;) {
    const { data, count, error } = await db.from(table).select(columns, { count: 'exact' }).order('created_at').order('id').range(rows.length, rows.length + 999);
    if (error) throw error;
    rows.push(...(data as Row[]));
    if (!data.length || rows.length >= (count ?? 0)) return rows;
  }
}

/** Loads the money in and out, then shows the report. */
export default function FinancePageClient() {
  const [data, setData] = useState<FinanceData | null>(null);
  const [contact, setContact] = useState(() => toContact(null));
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    try {
      // shortcut: the whole history is added up in the browser, move it to a database function when loading gets slow.
      const [invoices, entries, settings] = await Promise.all([
        readAll<FinanceInvoice>('invoices', FINANCE_INVOICE_COLUMNS),
        readAll<CashEntry>('cash_entries', ENTRY_COLUMNS),
        createClient().from('site_settings').select('whatsapp,email').eq('id', 1).maybeSingle(),
      ]);
      if (settings.data) setContact(toContact(settings.data));
      setData({ invoices, entries });
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }, []);

  useEffect(() => {
    // Initial fetch from Supabase; state is set once the request resolves.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  return (
    <div className="space-y-6">
      <LoadState loading={!data} failed={failed} />
      {data && <FinanceReport data={data} contact={contact} reload={load} />}
    </div>
  );
}

function Figure({ label, value, note, color }: { label: string; value: string; note?: string; color?: string }) {
  return (
    <Card size="sm">
      <CardContent className="space-y-1">
        <p className="flex items-center gap-2 text-muted-foreground">{color && <span aria-hidden="true" className="size-2.5 rounded-sm" style={{ background: color }} />}{label}</p>
        <p className="text-2xl font-semibold tracking-tight wrap-anywhere">{value}</p>
        {note && <p className="text-xs text-muted-foreground">{note}</p>}
      </CardContent>
    </Card>
  );
}

const modes = [
  { key: 'month', label: 'Bulan' },
  { key: 'year', label: 'Tahun' },
  { key: 'range', label: 'Rentang tanggal' },
] as const;
const kinds = [
  { key: 'all', label: 'Semua' },
  { key: 'income', label: 'Masuk' },
  { key: 'expense', label: 'Keluar' },
] as const;

interface ChoiceProps<Key extends string> {
  label: string;
  choices: ReadonlyArray<{ key: Key; label: string }>;
  value: Key;
  onChange: (key: Key) => void;
}

function Choice<Key extends string>({ label, choices, value, onChange }: ChoiceProps<Key>) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-1.5">
      {choices.map((choice) => <Button key={choice.key} size="sm" variant={value === choice.key ? 'default' : 'outline'} aria-pressed={value === choice.key} onClick={() => onChange(choice.key)}>{choice.label}</Button>)}
    </div>
  );
}

function FinanceReport({ data, contact, reload }: { data: FinanceData; contact: InvoiceContact; reload: () => Promise<void> }) {
  const [mode, setMode] = useState<(typeof modes)[number]['key']>('month');
  const [month, setMonth] = useState(() => nowInput().slice(0, 7)); // the month shown; its year is the year shown
  const [range, setRange] = useState<Period>(() => ({ from: `${nowInput().slice(0, 7)}-01`, to: nowInput().slice(0, 10) }));
  const [kind, setKind] = useState<(typeof kinds)[number]['key']>('all');
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<{ kind: EntryKind; entry: CashEntry | null } | null>(null);
  const [deleting, setDeleting] = useState<CashEntry | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const { print, sheet } = useSheetPrint();

  const [year, monthNumber] = month.split('-').map(Number);
  const rangeOk = Boolean(range.from && range.to && range.from <= range.to);
  const period = mode === 'month' ? monthPeriod(year, monthNumber) : mode === 'year' ? yearPeriod(year) : range;
  // Empty while the range is not filled in correctly.
  const label = mode === 'month' ? monthLabel(year, monthNumber) : mode === 'year' ? `Tahun ${year}` : rangeOk ? rangeLabel(range) : '';

  const all = movementsOf(data);
  const rows = label ? inPeriod(all, period) : [];
  const { income, expense, balance } = totalsOf(rows);
  const chartYear = mode === 'range' && rangeOk ? Number(range.to.slice(0, 4)) : year;
  const months = monthsOf(all, chartYear);
  const highest = Math.max(1, ...months.flatMap((row) => [row.income, row.expense]));
  const unpaid = unpaidOf(data.invoices);
  const listed = rows.filter((row) => kind === 'all' || row.kind === kind);
  const shownPage = Math.min(page, Math.max(1, Math.ceil(listed.length / PAGE_SIZE))); // the last row of a page can be deleted

  /** One month or one year back or ahead. */
  const step = (by: number) => {
    setMonth(mode === 'year' ? `${year + by}-${month.slice(5)}` : monthPeriod(year, monthNumber + by).from.slice(0, 7));
    setPage(1);
  };
  const setDay = (patch: Partial<Period>) => {
    setRange({ ...range, ...patch });
    setPage(1);
  };

  const showProof = async (path: string) => {
    setError('');
    if (!(await openProof(path))) setError('Nota gagal dibuka. Coba lagi.');
  };

  const remove = async () => {
    if (!deleting) return;
    setBusy(true);
    setError('');
    const db = createClient();
    const { error: failure } = await db.from('cash_entries').delete().eq('id', deleting.id);
    if (!failure && deleting.proof_path) await db.storage.from('payment-proofs').remove([deleting.proof_path]);
    setBusy(false);
    setDeleting(null);
    if (failure) return setError(saveErrorText(failure));
    notify('Catatan berhasil dihapus.');
    void reload();
  };

  const bar = (value: number, color: string) => <div className="h-2 rounded-r-sm" style={{ width: `${(value / highest) * 100}%`, background: color }} />;

  return (
    <>
      <PageHeader
        title="Keuangan"
        description="Uang masuk dari invoice tercatat otomatis. Uang keluar Anda catat di sini."
        action={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" disabled={!label} onClick={() => print(`Laporan Keuangan ${label}`, <FinanceDocument label={label} rows={rows} year={mode === 'year' ? year : null} contact={contact} />)}><FileDown />Simpan PDF</Button>
            <Button variant="outline" onClick={() => setEditing({ kind: 'income', entry: null })}><Plus />Pemasukan lain</Button>
            <Button onClick={() => setEditing({ kind: 'expense', entry: null })}><Minus />Catat uang keluar</Button>
          </div>
        }
      />
      {error && <p role="alert" className="rounded-lg border border-destructive/40 bg-destructive/5 px-4 py-3 text-sm text-destructive">{error}</p>}

      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        <Choice label="Jenis periode" choices={modes} value={mode} onChange={(next) => { setMode(next); setPage(1); }} />
        {mode === 'range' ? (
          <div className="flex flex-wrap items-center gap-2">
            <Label htmlFor="finance-from">Dari</Label>
            <Input id="finance-from" type="date" className="w-auto" value={range.from} aria-invalid={!rangeOk} onChange={(event) => setDay({ from: event.target.value })} />
            <Label htmlFor="finance-to">sampai</Label>
            <Input id="finance-to" type="date" className="w-auto" value={range.to} aria-invalid={!rangeOk} onChange={(event) => setDay({ to: event.target.value })} />
          </div>
        ) : (
          <div className="flex items-center gap-1">
            <Button variant="outline" size="icon-sm" aria-label={mode === 'month' ? 'Bulan sebelumnya' : 'Tahun sebelumnya'} onClick={() => step(-1)}><ChevronLeft /></Button>
            <span aria-live="polite" className="min-w-36 text-center font-medium">{label}</span>
            <Button variant="outline" size="icon-sm" aria-label={mode === 'month' ? 'Bulan berikutnya' : 'Tahun berikutnya'} onClick={() => step(1)}><ChevronRight /></Button>
          </div>
        )}
      </div>
      {!label && <p role="alert" className="text-sm text-destructive">Isi kedua tanggal. Tanggal awal tidak boleh setelah tanggal akhir.</p>}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Figure {...INCOME} value={formatRupiah(income)} />
        <Figure {...EXPENSE} value={formatRupiah(expense)} />
        <Figure label="Sisa uang" value={formatRupiah(balance)} note="Uang masuk dikurangi uang keluar." />
        <Figure label="Belum dibayar klien" value={formatRupiah(unpaid.amount)} note={unpaid.count ? `Dari ${unpaid.count} invoice, semua periode. Belum dihitung sebagai uang masuk.` : 'Tidak ada tagihan yang terbuka.'} />
      </div>

      <div className="grid items-start gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Uang keluar untuk apa</CardTitle></CardHeader>
          <CardContent>
            <BarList rows={expensesByCategory(rows).map(({ category, amount }) => ({ id: category, label: category, value: amount }))} total={expense} color={EXPENSE.color} format={formatRupiah} empty="Belum ada uang keluar pada periode ini." />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Per bulan, {chartYear}</CardTitle>
            <CardAction className="hidden sm:block"><Legend items={[{ ...INCOME, shape: 'box' }, { ...EXPENSE, shape: 'box' }]} /></CardAction>
          </CardHeader>
          <CardContent>
            {/* The bars show the shape, the numbers beside them are the data. Phones only have room for the numbers. */}
            <table className="w-full text-xs tabular-nums sm:text-sm">
              <thead>
                <tr className="text-right text-muted-foreground">
                  <th scope="col" className="py-1.5 text-left font-normal">Bulan</th>
                  <td aria-hidden="true" className="hidden w-1/4 sm:table-cell" />
                  <th scope="col" className="font-normal">Masuk</th>
                  <th scope="col" className="font-normal">Keluar</th>
                  <th scope="col" className="font-normal">Sisa</th>
                </tr>
              </thead>
              <tbody>
                {months.map((row) => (
                  <tr key={row.month} className="border-t border-border text-right">
                    <th scope="row" className="py-2 text-left font-medium">{shortMonth(row.month)}</th>
                    <td aria-hidden="true" className="hidden px-3 sm:table-cell"><div className="space-y-0.5">{bar(row.income, INCOME.color)}{bar(row.expense, EXPENSE.color)}</div></td>
                    <td className="pl-2">{formatRupiah(row.income)}</td>
                    <td className="pl-2">{formatRupiah(row.expense)}</td>
                    <td className="pl-2 font-medium">{formatRupiah(row.balance)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      </div>

      <Card className="pb-0">
        <CardHeader className="flex flex-wrap items-center justify-between gap-3">
          <CardTitle>Rincian {label}</CardTitle>
          <Choice label="Saring rincian" choices={kinds} value={kind} onChange={(next) => { setKind(next); setPage(1); }} />
        </CardHeader>
        <CardContent className="p-0">
          {listed.length === 0 ? (
            <p className="border-t border-border px-6 py-12 text-center text-muted-foreground">Belum ada catatan pada periode ini.</p>
          ) : (
            <ul className="divide-y divide-border border-t border-border">
              {listed.slice((shownPage - 1) * PAGE_SIZE, shownPage * PAGE_SIZE).map(({ id, kind: rowKind, amount, time, title, note, invoiceId, entry }) => (
                <li key={id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 sm:px-6">
                  <div className="min-w-0 flex-1 basis-48">
                    <p className="font-medium wrap-anywhere">{title}</p>
                    <p className="text-xs text-muted-foreground">{invoiceId ? <Link href={`/admin/invoices/${invoiceId}`} className="underline underline-offset-2 hover:text-foreground">{note}</Link> : note}, {formatDate(time)}</p>
                  </div>
                  <p className="font-semibold tabular-nums">{rowKind === 'income' ? '+' : '−'}{formatRupiah(amount)}</p>
                  <div className="flex gap-1 max-sm:empty:hidden sm:w-28 sm:justify-end">
                    {entry?.proof_path && <Button variant="ghost" size="icon-sm" aria-label={`Lihat nota ${title}`} title="Lihat nota" onClick={() => showProof(entry.proof_path!)}><Paperclip /></Button>}
                    {entry && (
                      <>
                        <Button variant="ghost" size="icon-sm" aria-label={`Ubah ${title}`} title="Ubah" onClick={() => setEditing({ kind: entry.kind, entry })}><Pencil /></Button>
                        <Button variant="ghost" size="icon-sm" aria-label={`Hapus ${title}`} title="Hapus" className="text-destructive hover:text-destructive" onClick={() => setDeleting(entry)}><Trash2 /></Button>
                      </>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
          <Pagination page={shownPage} pageSize={PAGE_SIZE} total={listed.length} onPageChange={setPage} label="Halaman rincian" />
        </CardContent>
      </Card>

      {sheet}
      {editing && (
        <EntryDialog
          {...editing}
          categories={categoriesOf(data.entries)}
          onClose={() => setEditing(null)}
          onSaved={(message) => {
            setEditing(null);
            notify(message);
            void reload();
          }}
        />
      )}
      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(open) => !open && setDeleting(null)}
        title="Hapus catatan ini?"
        description={deleting ? `"${deleting.description}" sebesar ${formatRupiah(deleting.amount)} dihapus permanen dan laporannya dihitung ulang.` : ''}
        confirmText="Hapus"
        cancelText="Batal"
        onConfirm={remove}
        loading={busy}
      />
    </>
  );
}
