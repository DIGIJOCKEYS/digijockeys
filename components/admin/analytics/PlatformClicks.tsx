'use client';

import { useState, type ReactNode } from 'react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { SERIES, Sparkline, TrendChart, formatNumber } from '@/components/admin/analytics/Charts';
import LinkIcon from '@/components/links/LinkIcon';
import type { HubLink } from '@/lib/links';

type PlatformRow = { key: string; clicks: number; previous: number };

interface PlatformClicksProps {
  rows: PlatformRow[];
  links: Map<string, HubLink>;
  days: string[];
  daily: { day: string; key: string; clicks: number }[];
  devices: { key: string; device: string; clicks: number }[];
  totalClicks: number;
  totalVisits: number;
  delta: (now: number, before: number) => ReactNode;
}

const ALL = '__all__';

/** Clicks for every platform: a table to compare them and a daily line for the one picked. */
export default function PlatformClicks({ rows, links, days, daily, devices, totalClicks, totalVisits, delta }: PlatformClicksProps) {
  const [picked, setPicked] = useState(ALL);
  const nameOf = (key: string) => links.get(key)?.label ?? key;

  const perDay = (key: string) => days.map((day) => daily.filter((d) => d.day === day && (key === ALL || d.key === key)).reduce((sum, d) => sum + d.clicks, 0));
  const byDevice = (key: string, device: string) => devices.find((d) => d.key === key && d.device === device)?.clicks ?? 0;

  const pickedLabel = picked === ALL ? 'Semua platform' : nameOf(picked);
  const chartData = perDay(picked).map((clicks, index) => ({ day: days[index], clicks }));

  return (
    <Card>
      <CardHeader>
        <CardTitle>Klik per platform</CardTitle>
        <CardDescription>Berapa kali tiap link diklik di periode ini. Pilih platform untuk melihat kliknya per hari.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Platform yang tampil di grafik">
          {[{ key: ALL, label: 'Semua platform' }, ...rows.map((row) => ({ key: row.key, label: nameOf(row.key) }))].map((option) => (
            <button
              key={option.key}
              type="button"
              aria-pressed={picked === option.key}
              onClick={() => setPicked(option.key)}
              className={`inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3 text-sm font-medium transition-colors ${
                picked === option.key ? 'border-foreground bg-foreground text-background' : 'border-border text-muted-foreground hover:text-foreground'
              }`}
            >
              {option.key !== ALL && <LinkIcon icon={links.get(option.key)?.icon ?? 'link'} className="size-4" />}
              {option.label}
            </button>
          ))}
        </div>

        <TrendChart data={chartData} series={[{ key: 'clicks', label: `Klik ${pickedLabel}`, color: SERIES.clicks.color }]} height={220} label={`${pickedLabel}: klik per hari`} />

        <div className="overflow-x-auto rounded-lg border border-border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-12 text-right">No</TableHead>
                <TableHead>Platform</TableHead>
                <TableHead className="text-right">Klik</TableHead>
                <TableHead className="text-right">Porsi</TableHead>
                <TableHead className="text-right">Periode sebelumnya</TableHead>
                <TableHead>Perubahan</TableHead>
                <TableHead className="text-right">Per 100 kunjungan</TableHead>
                <TableHead className="text-right">HP</TableHead>
                <TableHead className="text-right">Tablet</TableHead>
                <TableHead className="text-right">Laptop / PC</TableHead>
                <TableHead>Per hari</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row, index) => {
                const link = links.get(row.key);
                return (
                  <TableRow key={row.key} data-state={picked === row.key ? 'selected' : undefined}>
                    <TableCell className="text-right text-muted-foreground tabular-nums">{index + 1}</TableCell>
                    <TableCell>
                      <button type="button" onClick={() => setPicked(row.key)} className="flex items-center gap-2 font-medium hover:underline" title="Tampilkan di grafik">
                        <LinkIcon icon={link?.icon ?? 'link'} className="size-5" />
                        {nameOf(row.key)}
                        {!link && <Badge variant="secondary">Dihapus</Badge>}
                        {link && !link.is_active && <Badge variant="secondary">Disembunyikan</Badge>}
                      </button>
                    </TableCell>
                    <TableCell className="text-right text-base font-semibold tabular-nums">{formatNumber(row.clicks)}</TableCell>
                    <TableCell className="text-right tabular-nums">{totalClicks ? `${Math.round((row.clicks / totalClicks) * 100)}%` : '–'}</TableCell>
                    <TableCell className="text-right tabular-nums text-muted-foreground">{formatNumber(row.previous)}</TableCell>
                    <TableCell className="min-w-40">{delta(row.clicks, row.previous)}</TableCell>
                    <TableCell className="text-right tabular-nums">{totalVisits ? formatNumber(Math.round((row.clicks / totalVisits) * 1000) / 10) : '–'}</TableCell>
                    <TableCell className="text-right tabular-nums">{formatNumber(byDevice(row.key, 'mobile'))}</TableCell>
                    <TableCell className="text-right tabular-nums">{formatNumber(byDevice(row.key, 'tablet'))}</TableCell>
                    <TableCell className="text-right tabular-nums">{formatNumber(byDevice(row.key, 'desktop'))}</TableCell>
                    <TableCell>
                      <Sparkline values={perDay(row.key)} label={`${nameOf(row.key)}: klik per hari`} />
                    </TableCell>
                  </TableRow>
                );
              })}
              <TableRow className="bg-muted/40 font-semibold">
                <TableCell />
                <TableCell>Total</TableCell>
                <TableCell className="text-right tabular-nums">{formatNumber(totalClicks)}</TableCell>
                <TableCell className="text-right tabular-nums">{totalClicks ? '100%' : '–'}</TableCell>
                <TableCell className="text-right tabular-nums text-muted-foreground">{formatNumber(rows.reduce((sum, row) => sum + row.previous, 0))}</TableCell>
                <TableCell>{delta(totalClicks, rows.reduce((sum, row) => sum + row.previous, 0))}</TableCell>
                <TableCell className="text-right tabular-nums">{totalVisits ? formatNumber(Math.round((totalClicks / totalVisits) * 1000) / 10) : '–'}</TableCell>
                {['mobile', 'tablet', 'desktop'].map((device) => (
                  <TableCell key={device} className="text-right tabular-nums">
                    {formatNumber(devices.filter((d) => d.device === device).reduce((sum, d) => sum + d.clicks, 0))}
                  </TableCell>
                ))}
                <TableCell>
                  <Sparkline values={perDay(ALL)} label="Semua platform: klik per hari" />
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}
