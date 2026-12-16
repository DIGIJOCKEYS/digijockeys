'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import Choice from '@/components/admin/Choice';
import Figure from '@/components/admin/Figure';
import { ColumnChart, SERIES, formatNumber } from '@/components/admin/analytics/Charts';
import { LoadState } from '@/components/admin/invoices/fields';
import PageHeader from '@/components/shared/PageHeader';
import { Button } from '@/components/ui/button';
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { clickColumns, clicksSince, clickSummary, clickViews, type ClickView } from '@/lib/clicks';
import { ENTRY_COLUMNS, FINANCE_INVOICE_COLUMNS, inPeriod, monthPeriod, movementsOf, totalsOf, unpaidOf, type CashEntry, type FinanceData, type FinanceInvoice } from '@/lib/finance';
import { formatRupiah, nowInput } from '@/lib/invoices';
import { createClient } from '@/lib/supabase/client';
import { readAll } from '@/lib/supabase/read-all';

export default function AdminDashboard() {
  return (
    <div className="space-y-6">
      <PageHeader title="Ringkasan" description="Uang, pekerjaan, dan klik link Anda saat ini." />
      <Money />
      <LinkClicks />
      <Content />
    </div>
  );
}

function Money() {
  const [data, setData] = useState<FinanceData | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    void (async () => {
      try {
        const [invoices, entries] = await Promise.all([readAll<FinanceInvoice>('invoices', FINANCE_INVOICE_COLUMNS), readAll<CashEntry>('cash_entries', ENTRY_COLUMNS)]);
        setData({ invoices, entries });
        setFailed(false);
      } catch {
        setFailed(true);
      }
    })();
  }, []);

  if (failed || !data) return <LoadState loading={!data} failed={failed} />;
  const rows = movementsOf(data);
  const [year, month] = nowInput().split('-').map(Number);
  const thisMonth = totalsOf(inPeriod(rows, monthPeriod(year, month)));
  const unpaid = unpaidOf(data.invoices);
  const count = (status: FinanceInvoice['work_status']) => data.invoices.filter((invoice) => invoice.work_status === status).length;
  const waiting = count('waiting');

  return (
    <section aria-label="Uang dan pekerjaan" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <Figure label="Total uang" value={formatRupiah(totalsOf(rows).balance)} note="Semua uang masuk dikurangi semua uang keluar." />
      <Figure label="Uang masuk bulan ini" value={formatRupiah(thisMonth.income)} note={`Uang keluar bulan ini ${formatRupiah(thisMonth.expense)}.`} />
      <Figure label="Invoice sedang dikerjakan" value={formatNumber(count('in_progress'))} note={waiting ? `${waiting} lagi menunggu dikerjakan.` : 'Tidak ada yang menunggu.'} />
      <Figure label="Belum dibayar klien" value={formatRupiah(unpaid.amount)} note={unpaid.count ? `Dari ${unpaid.count} invoice. Belum masuk total uang.` : 'Tidak ada tagihan yang terbuka.'} />
    </section>
  );
}

function LinkClicks() {
  const [view, setView] = useState<ClickView>('days');
  const [loaded, setLoaded] = useState<{ view: ClickView; now: number; times: string[] } | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    void (async () => {
      const now = Date.now();
      try {
        // shortcut: counts in the browser, 1000 clicks per request. Count in the database when "Per tahun" gets slow.
        const clicks = await readAll<{ created_at: string }>('link_events', 'created_at', { match: { event_type: 'click' }, since: clicksSince(view, now) });
        if (!active) return;
        setLoaded({ view, now, times: clicks.map((click) => click.created_at) });
        setFailed(false);
      } catch {
        if (active) setFailed(true);
      }
    })();
    return () => {
      active = false;
    };
  }, [view]);

  // The old columns stay, dimmed, until the new ones are there.
  const columns = loaded && clickColumns(loaded.view, loaded.times, loaded.now);
  const label = clickViews.find(({ key }) => key === view)?.label;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Klik link</CardTitle>
        <CardDescription aria-live="polite">{failed ? '' : loaded?.view === view && columns ? clickSummary(view, columns) : 'Memuat…'}</CardDescription>
        <CardAction>
          <Button variant="outline" size="sm" render={<Link href="/admin/links" />}>Detail<ArrowUpRight /></Button>
        </CardAction>
      </CardHeader>
      <CardContent className="space-y-4">
        <Choice label="Waktu" choices={clickViews} value={view} onChange={(next) => { setView(next); setFailed(false); }} />
        {failed ? (
          <LoadState loading={false} failed />
        ) : (
          columns && (
            <div className={loaded.view === view ? undefined : 'opacity-50'}>
              <ColumnChart label={`Klik link, ${label}`} color={SERIES.clicks.color} columns={columns.map((column) => ({ ...column, rows: [['Klik', column.value]] }))} />
            </div>
          )
        )}
      </CardContent>
    </Card>
  );
}

const contents = [
  { table: 'services', label: 'Layanan' },
  { table: 'portfolio_projects', label: 'Proyek portofolio' },
  { table: 'testimonials', label: 'Testimoni' },
];

function Content() {
  const [counts, setCounts] = useState<(number | null)[]>([]);

  useEffect(() => {
    void Promise.all(contents.map(({ table }) => createClient().from(table).select('id', { count: 'exact', head: true }))).then((results) => setCounts(results.map((result) => result.count)));
  }, []);

  return (
    <section aria-label="Isi website" className="grid gap-4 sm:grid-cols-3">
      {contents.map(({ table, label }, index) => <Figure key={table} label={label} value={counts[index] == null ? '–' : formatNumber(counts[index])} />)}
    </section>
  );
}
