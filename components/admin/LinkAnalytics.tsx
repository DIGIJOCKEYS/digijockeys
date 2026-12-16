'use client';

import Link from 'next/link';
import { useEffect, useState, type ComponentType } from 'react';
import { ArrowDownRight, ArrowUpRight, Download, Minus, MousePointerClick, Percent, RefreshCw, Settings2, Target, UserRound, Users } from 'lucide-react';
import PageHeader from '@/components/shared/PageHeader';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { BarList, HourChart, Legend, SERIES, TrendChart, formatNumber, shortDay, type DayPoint } from '@/components/admin/analytics/Charts';
import PlatformClicks from '@/components/admin/analytics/PlatformClicks';
import RecentActivity, { deviceLabels } from '@/components/admin/analytics/RecentActivity';
import { createClient } from '@/lib/supabase/client';
import { fallbackLinks, type HubLink } from '@/lib/links';

type Totals = { visits: number; clicks: number; visitors: number; converted: number };
type Analytics = {
  totals: Totals;
  previous: Totals;
  daily: DayPoint[];
  links: { key: string; clicks: number; previous: number }[];
  link_daily?: { day: string; key: string; clicks: number }[];
  link_devices?: { key: string; device: string; clicks: number }[];
  devices: { device: string; visits: number; clicks: number }[];
  referrers: { source: string; visits: number }[];
  hours: { hour: number; visits: number; clicks: number }[];
};

const RANGES = [7, 30, 90, 365] as const;
const empty: Totals = { visits: 0, clicks: 0, visitors: 0, converted: 0 };

/** Every day of the range, oldest first, in Jakarta time, so days without events still show as zero. */
function fillDays(daily: DayPoint[], range: number): DayPoint[] {
  const format = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' });
  const byDay = new Map(daily.map((d) => [d.day, d]));
  return Array.from({ length: range }, (_, index) => {
    const day = format.format(new Date(Date.now() - (range - 1 - index) * 86_400_000));
    return byDay.get(day) ?? { day, visits: 0, clicks: 0 };
  });
}

const rate = (part: number, whole: number) => (whole ? (part / whole) * 100 : 0);

/** Change against the previous period of the same length, as an icon, a sign and a word: never colour alone. */
function Delta({ now, before, suffix = '%', points = false }: { now: number; before: number; suffix?: string; points?: boolean }) {
  if (!points && before === 0) return <span className="text-xs text-muted-foreground">{now ? 'Baru di periode ini' : 'Belum ada data sebelumnya'}</span>;
  const change = points ? now - before : ((now - before) / before) * 100;
  const rounded = Math.round(change * 10) / 10;
  const Icon = rounded > 0 ? ArrowUpRight : rounded < 0 ? ArrowDownRight : Minus;
  const tone = rounded > 0 ? 'text-emerald-700 dark:text-emerald-400' : rounded < 0 ? 'text-red-600 dark:text-red-400' : 'text-muted-foreground';
  return (
    <span className="flex flex-wrap items-center gap-x-1.5 text-xs">
      <span className={`inline-flex items-center gap-0.5 whitespace-nowrap font-medium ${tone}`}>
        <Icon className="size-3.5" aria-hidden="true" />
        {`${rounded > 0 ? '+' : ''}${rounded}${points ? ' poin' : suffix}`}
      </span>
      <span className="text-muted-foreground">dibanding periode sebelumnya</span>
    </span>
  );
}

function StatTile({ title, value, hint, icon: Icon, delta }: { title: string; value: string; hint: string; icon: ComponentType<{ className?: string }>; delta: React.ReactNode }) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-3 pb-2">
        <div className="min-w-0">
          <CardDescription>{title}</CardDescription>
          <CardTitle className="mt-1 text-3xl font-bold tabular-nums">{value}</CardTitle>
        </div>
        <Icon className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
      </CardHeader>
      <CardContent className="space-y-1">
        {delta}
        <p className="text-xs text-muted-foreground">{hint}</p>
      </CardContent>
    </Card>
  );
}

function toCsv(days: DayPoint[]) {
  const rows = [['date', 'visits', 'clicks', 'click_rate_percent'], ...days.map((d) => [d.day, d.visits, d.clicks, rate(d.clicks, d.visits).toFixed(1)])];
  return rows.map((row) => row.join(',')).join('\n');
}

export default function LinkAnalytics() {
  const [range, setRange] = useState<number>(30);
  const [reload, setReload] = useState(0);
  const [data, setData] = useState<Analytics | null>(null);
  const [links, setLinks] = useState<HubLink[]>(fallbackLinks);
  const [status, setStatus] = useState<'loading' | 'ready' | 'missing' | 'error'>('loading');
  const [showTable, setShowTable] = useState(false);

  useEffect(() => {
    let active = true;
    const db = createClient();
    Promise.all([db.rpc('link_analytics', { p_days: range }), db.from('hub_links').select('id,key,label,detail_id,detail_en,url,icon,sort_order,is_active')]).then(([stats, hub]) => {
      if (!active) return;
      if (hub.data?.length) setLinks(hub.data as HubLink[]);
      if (stats.error) {
        // PGRST202 / 42883: the function is not there yet (supabase/link-hub.sql has not been run).
        setStatus(['PGRST202', '42883', '42P01'].includes(stats.error.code) ? 'missing' : 'error');
        return;
      }
      setData(stats.data as Analytics);
      setStatus('ready');
    });
    return () => {
      active = false;
    };
  }, [range, reload]);

  const totals = data?.totals ?? empty;
  const previous = data?.previous ?? empty;
  const days = fillDays(data?.daily ?? [], range);
  const linkByKey = new Map(links.map((link) => [link.key, link]));

  // Every current link, plus deleted links that still have clicks in this period.
  const linkRows = [
    ...links.map((link) => ({ key: link.key, clicks: 0, previous: 0, ...data?.links.find((row) => row.key === link.key) })),
    ...(data?.links ?? []).filter((row) => !linkByKey.has(row.key)),
  ].sort((a, b) => b.clicks - a.clicks);
  const topLink = linkRows[0]?.clicks ? linkByKey.get(linkRows[0].key)?.label ?? linkRows[0].key : null;

  const clickRate = rate(totals.clicks, totals.visits);
  const conversion = rate(totals.converted, totals.visitors);
  const loading = status === 'loading';
  const show = (value: string) => (loading ? '…' : value);

  const downloadCsv = () => {
    const blob = new Blob([toCsv(days)], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = Object.assign(document.createElement('a'), { href: url, download: `link-analytics-${range}d.csv` });
    anchor.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Analitik Link"
        description="Berapa orang membuka halaman /links, link mana yang diklik, dan kapan."
        action={
          <Button variant="outline" render={<Link href="/admin/links/manage" />}>
            <Settings2 className="size-4" />
            Kelola link
          </Button>
        }
      />

      {/* One filter row above everything it scopes. */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="inline-flex rounded-lg border border-border p-0.5" role="group" aria-label="Periode">
          {RANGES.map((days) => (
            <Button key={days} variant={range === days ? 'default' : 'ghost'} size="sm" aria-pressed={range === days} onClick={() => {
                setStatus('loading');
                setRange(days);
              }} className="rounded-md">
              {days === 365 ? '1 tahun' : `${days} hari`}
            </Button>
          ))}
        </div>
        <Button variant="ghost" size="sm" onClick={() => {
            setStatus('loading');
            setReload((value) => value + 1);
          }}>
          <RefreshCw className="size-4" />
          Muat ulang
        </Button>
        <Button variant="ghost" size="sm" onClick={downloadCsv} disabled={status !== 'ready'}>
          <Download className="size-4" />
          Ekspor CSV
        </Button>
      </div>

      {status === 'missing' && (
        <Card className="border-amber-500/50">
          <CardHeader>
            <CardTitle>Pembaruan analitik belum dipasang</CardTitle>
            <CardDescription>Jalankan supabase/link-hub.sql sekali di Supabase SQL Editor, lalu muat ulang halaman ini.</CardDescription>
          </CardHeader>
        </Card>
      )}
      {status === 'error' && (
        <Card className="border-destructive/50">
          <CardHeader>
            <CardTitle>Analitik gagal dimuat</CardTitle>
            <CardDescription>Periksa koneksi dan akses admin, lalu muat ulang.</CardDescription>
          </CardHeader>
        </Card>
      )}

      {/* Older data stays on screen, dimmed, while a new period loads. */}
      <div className={`space-y-6 transition-opacity ${loading && data ? 'opacity-50' : ''}`}>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5">
          <StatTile title="Kunjungan halaman" value={show(formatNumber(totals.visits))} hint="Jumlah /links dibuka" icon={Users} delta={<Delta now={totals.visits} before={previous.visits} />} />
          <StatTile title="Pengunjung unik" value={show(formatNumber(totals.visitors))} hint="Sesi browser yang berbeda" icon={UserRound} delta={<Delta now={totals.visitors} before={previous.visitors} />} />
          <StatTile title="Klik link" value={show(formatNumber(totals.clicks))} hint={topLink ? `Paling sering diklik: ${topLink}` : 'Klik pada semua link'} icon={MousePointerClick} delta={<Delta now={totals.clicks} before={previous.clicks} />} />
          <StatTile title="Klik per kunjungan" value={show(`${Math.round(clickRate)}%`)} hint="Klik link ÷ kunjungan halaman" icon={Percent} delta={<Delta now={clickRate} before={rate(previous.clicks, previous.visits)} points />} />
          <StatTile title="Pengunjung yang mengklik" value={show(`${Math.round(conversion)}%`)} hint="Pengunjung yang mengklik minimal satu link" icon={Target} delta={<Delta now={conversion} before={rate(previous.converted, previous.visitors)} points />} />
        </div>

        <Card>
          <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-3">
            <div>
              <CardTitle>Kunjungan dan klik per hari</CardTitle>
              <CardDescription>Arahkan kursor atau pakai tombol panah untuk membaca tiap hari (waktu Jakarta).</CardDescription>
            </div>
            <Legend items={[{ label: 'Kunjungan', color: SERIES.visits.color }, { label: 'Klik', color: SERIES.clicks.color }]} />
          </CardHeader>
          <CardContent className="space-y-3">
            <TrendChart data={days} />
            <button type="button" className="text-sm font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline" aria-expanded={showTable} onClick={() => setShowTable((value) => !value)}>
              {showTable ? 'Sembunyikan tabel' : 'Tampilkan sebagai tabel'}
            </button>
            {showTable && (
              <div className="max-h-80 overflow-y-auto rounded-lg border border-border" data-lenis-prevent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-12 text-right">No</TableHead>
                      <TableHead>Tanggal</TableHead>
                      <TableHead className="text-right">Kunjungan</TableHead>
                      <TableHead className="text-right">Klik</TableHead>
                      <TableHead className="text-right">Klik per kunjungan</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {[...days].reverse().map((d, index) => (
                      <TableRow key={d.day}>
                        <TableCell className="text-right text-muted-foreground tabular-nums">{index + 1}</TableCell>
                        <TableCell>{shortDay(d.day)} {d.day.slice(0, 4)}</TableCell>
                        <TableCell className="text-right tabular-nums">{formatNumber(d.visits)}</TableCell>
                        <TableCell className="text-right tabular-nums">{formatNumber(d.clicks)}</TableCell>
                        <TableCell className="text-right tabular-nums">{d.visits ? `${Math.round(rate(d.clicks, d.visits))}%` : '–'}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>

        <PlatformClicks
          rows={linkRows}
          links={linkByKey}
          days={days.map((d) => d.day)}
          daily={data?.link_daily ?? []}
          devices={data?.link_devices ?? []}
          totalClicks={totals.clicks}
          totalVisits={totals.visits}
          delta={(now, before) => <Delta now={now} before={before} />}
        />

        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Jam ramai</CardTitle>
              <CardDescription>Kunjungan dan klik per jam</CardDescription>
            </CardHeader>
            <CardContent>
              <HourChart hours={data?.hours ?? []} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Perangkat</CardTitle>
              <CardDescription>Kunjungan halaman menurut ukuran layar</CardDescription>
            </CardHeader>
            <CardContent>
              <BarList
                total={totals.visits}
                empty="Belum ada kunjungan di periode ini."
                rows={(data?.devices ?? [])
                  .filter((d) => d.visits > 0)
                  .sort((a, b) => b.visits - a.visits)
                  .map((d) => ({ id: d.device, label: deviceLabels[d.device] ?? d.device, value: d.visits, note: `${formatNumber(d.clicks)} klik · ${Math.round(rate(d.clicks, d.visits))}% klik per kunjungan` }))}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Asal pengunjung</CardTitle>
              <CardDescription>Situs yang mengirim mereka; “langsung” berarti diketik, dari bookmark, atau dibuka dari aplikasi</CardDescription>
            </CardHeader>
            <CardContent>
              <BarList
                total={totals.visits}
                empty="Belum ada kunjungan di periode ini."
                rows={(data?.referrers ?? []).map((r) => ({ id: r.source, label: r.source === 'direct' ? 'Langsung / aplikasi' : r.source, value: r.visits }))}
              />
            </CardContent>
          </Card>
        </div>

        <RecentActivity key={`${range}-${reload}`} range={range} links={linkByKey} />
      </div>
    </div>
  );
}
