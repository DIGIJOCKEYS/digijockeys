'use client';

import Link from 'next/link';
import { useEffect, useState, type ComponentType } from 'react';
import { ArrowDownRight, ArrowUpRight, Download, Minus, MousePointerClick, Percent, RefreshCw, Settings2, Target, UserRound, Users } from 'lucide-react';
import PageHeader from '@/components/shared/PageHeader';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { BarList, HourChart, Legend, SERIES, TrendChart, formatNumber, shortDay, type DayPoint } from '@/components/admin/analytics/Charts';
import PlatformClicks from '@/components/admin/analytics/PlatformClicks';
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
  recent: { at: string; type: 'visit' | 'click'; key: string | null; device: string | null; referrer: string | null }[];
};

const RANGES = [7, 30, 90, 365] as const;
const empty: Totals = { visits: 0, clicks: 0, visitors: 0, converted: 0 };
const deviceLabels: Record<string, string> = { mobile: 'Mobile', tablet: 'Tablet', desktop: 'Desktop', unknown: 'Unknown' };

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
  if (!points && before === 0) return <span className="text-xs text-muted-foreground">{now ? 'New this period' : 'No data before'}</span>;
  const change = points ? now - before : ((now - before) / before) * 100;
  const rounded = Math.round(change * 10) / 10;
  const Icon = rounded > 0 ? ArrowUpRight : rounded < 0 ? ArrowDownRight : Minus;
  const tone = rounded > 0 ? 'text-emerald-700 dark:text-emerald-400' : rounded < 0 ? 'text-red-600 dark:text-red-400' : 'text-muted-foreground';
  return (
    <span className="flex flex-wrap items-center gap-x-1.5 text-xs">
      <span className={`inline-flex items-center gap-0.5 whitespace-nowrap font-medium ${tone}`}>
        <Icon className="size-3.5" aria-hidden="true" />
        {`${rounded > 0 ? '+' : ''}${rounded}${points ? ' pts' : suffix}`}
      </span>
      <span className="text-muted-foreground">vs previous period</span>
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
        title="Link Analytics"
        description="How many people open your /links page, which links they click, and when."
        action={
          <Button variant="outline" render={<Link href="/admin/links/manage" />}>
            <Settings2 className="size-4" />
            Manage links
          </Button>
        }
      />

      {/* One filter row above everything it scopes. */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="inline-flex rounded-lg border border-border p-0.5" role="group" aria-label="Period">
          {RANGES.map((days) => (
            <Button key={days} variant={range === days ? 'default' : 'ghost'} size="sm" aria-pressed={range === days} onClick={() => {
                setStatus('loading');
                setRange(days);
              }} className="rounded-md">
              {days === 365 ? '1 year' : `${days} days`}
            </Button>
          ))}
        </div>
        <Button variant="ghost" size="sm" onClick={() => {
            setStatus('loading');
            setReload((value) => value + 1);
          }}>
          <RefreshCw className="size-4" />
          Refresh
        </Button>
        <Button variant="ghost" size="sm" onClick={downloadCsv} disabled={status !== 'ready'}>
          <Download className="size-4" />
          Export CSV
        </Button>
      </div>

      {status === 'missing' && (
        <Card className="border-amber-500/50">
          <CardHeader>
            <CardTitle>Analytics update not installed yet</CardTitle>
            <CardDescription>Run supabase/link-hub.sql once in the Supabase SQL Editor, then refresh this page.</CardDescription>
          </CardHeader>
        </Card>
      )}
      {status === 'error' && (
        <Card className="border-destructive/50">
          <CardHeader>
            <CardTitle>Could not load analytics</CardTitle>
            <CardDescription>Check your connection and admin access, then refresh.</CardDescription>
          </CardHeader>
        </Card>
      )}

      {/* Older data stays on screen, dimmed, while a new period loads. */}
      <div className={`space-y-6 transition-opacity ${loading && data ? 'opacity-50' : ''}`}>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5">
          <StatTile title="Page visits" value={show(formatNumber(totals.visits))} hint="Times /links was opened" icon={Users} delta={<Delta now={totals.visits} before={previous.visits} />} />
          <StatTile title="Unique visitors" value={show(formatNumber(totals.visitors))} hint="Different browser sessions" icon={UserRound} delta={<Delta now={totals.visitors} before={previous.visitors} />} />
          <StatTile title="Link clicks" value={show(formatNumber(totals.clicks))} hint={topLink ? `Most clicked: ${topLink}` : 'Clicks on all links'} icon={MousePointerClick} delta={<Delta now={totals.clicks} before={previous.clicks} />} />
          <StatTile title="Clicks per visit" value={show(`${Math.round(clickRate)}%`)} hint="Link clicks ÷ page visits" icon={Percent} delta={<Delta now={clickRate} before={rate(previous.clicks, previous.visits)} points />} />
          <StatTile title="Visitors who clicked" value={show(`${Math.round(conversion)}%`)} hint="Visitors who clicked at least one link" icon={Target} delta={<Delta now={conversion} before={rate(previous.converted, previous.visitors)} points />} />
        </div>

        <Card>
          <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-3">
            <div>
              <CardTitle>Visits and clicks per day</CardTitle>
              <CardDescription>Hover or use the arrow keys to read a day (Jakarta time).</CardDescription>
            </div>
            <Legend items={[{ label: 'Visits', color: SERIES.visits.color }, { label: 'Clicks', color: SERIES.clicks.color }]} />
          </CardHeader>
          <CardContent className="space-y-3">
            <TrendChart data={days} />
            <button type="button" className="text-sm font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline" aria-expanded={showTable} onClick={() => setShowTable((value) => !value)}>
              {showTable ? 'Hide table' : 'Show as table'}
            </button>
            {showTable && (
              <div className="max-h-80 overflow-y-auto rounded-lg border border-border" data-lenis-prevent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead className="text-right">Visits</TableHead>
                      <TableHead className="text-right">Clicks</TableHead>
                      <TableHead className="text-right">Clicks per visit</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {[...days].reverse().map((d) => (
                      <TableRow key={d.day}>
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
              <CardTitle>Busy hours</CardTitle>
              <CardDescription>Visits and clicks by hour of the day</CardDescription>
            </CardHeader>
            <CardContent>
              <HourChart hours={data?.hours ?? []} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Devices</CardTitle>
              <CardDescription>Page visits by screen size</CardDescription>
            </CardHeader>
            <CardContent>
              <BarList
                total={totals.visits}
                empty="No visits in this period."
                rows={(data?.devices ?? [])
                  .filter((d) => d.visits > 0)
                  .sort((a, b) => b.visits - a.visits)
                  .map((d) => ({ id: d.device, label: deviceLabels[d.device] ?? d.device, value: d.visits, note: `${formatNumber(d.clicks)} clicks · ${Math.round(rate(d.clicks, d.visits))}% clicks per visit` }))}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Where visitors come from</CardTitle>
              <CardDescription>The site that sent them; “direct” means typed, bookmarked or opened from an app</CardDescription>
            </CardHeader>
            <CardContent>
              <BarList
                total={totals.visits}
                empty="No visits in this period."
                rows={(data?.referrers ?? []).map((r) => ({ id: r.source, label: r.source === 'direct' ? 'Direct / app' : r.source, value: r.visits }))}
              />
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Recent activity</CardTitle>
            <CardDescription>The latest 25 visits and clicks</CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            {data?.recent.length ? (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="pl-6">Time</TableHead>
                      <TableHead>Event</TableHead>
                      <TableHead>Link</TableHead>
                      <TableHead>Device</TableHead>
                      <TableHead className="pr-6">Source</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data.recent.map((event, index) => (
                      <TableRow key={`${event.at}-${index}`}>
                        <TableCell className="whitespace-nowrap pl-6 tabular-nums">
                          {new Date(event.at).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                        </TableCell>
                        <TableCell>
                          <Badge variant={event.type === 'click' ? 'default' : 'outline'}>{event.type === 'click' ? 'Click' : 'Visit'}</Badge>
                        </TableCell>
                        <TableCell>{event.key ? linkByKey.get(event.key)?.label ?? event.key : '–'}</TableCell>
                        <TableCell>{deviceLabels[event.device ?? 'unknown'] ?? event.device}</TableCell>
                        <TableCell className="pr-6">{event.referrer ?? 'Direct / app'}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            ) : (
              <p className="px-6 py-10 text-center text-sm text-muted-foreground">{loading ? 'Loading…' : 'No activity in this period.'}</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
