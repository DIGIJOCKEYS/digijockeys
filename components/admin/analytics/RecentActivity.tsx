'use client';

import { useEffect, useState } from 'react';
import Pagination from '@/components/shared/Pagination';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { createClient } from '@/lib/supabase/client';
import type { HubLink } from '@/lib/links';

type LinkEventRow = { id: number; created_at: string; event_type: 'visit' | 'click'; link_key: string | null; device: string | null; referrer: string | null };

const PAGE_SIZE = 10;

export const deviceLabels: Record<string, string> = { mobile: 'HP', tablet: 'Tablet', desktop: 'Laptop / PC', unknown: 'Tidak diketahui' };

/** Every visit and click of the period, newest first, fetched one page at a time. Give it a `key` per period so it starts at page 1. */
export default function RecentActivity({ range, links }: { range: number; links: Map<string, HubLink> }) {
  const [page, setPage] = useState(1);
  const [events, setEvents] = useState<LinkEventRow[]>([]);
  const [total, setTotal] = useState(0);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');

  useEffect(() => {
    let active = true;
    const since = new Date(Date.now() - range * 86_400_000).toISOString();
    createClient()
      .from('link_events')
      .select('id,created_at,event_type,link_key,device,referrer', { count: 'exact' })
      .gte('created_at', since)
      .order('created_at', { ascending: false })
      .order('id', { ascending: false })
      .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1)
      .then(({ data, count, error }) => {
        if (!active) return;
        if (error) {
          setStatus('error');
          return;
        }
        setEvents(data as LinkEventRow[]);
        setTotal(count ?? 0);
        setStatus('ready');
      });
    return () => {
      active = false;
    };
  }, [page, range]);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Aktivitas terbaru</CardTitle>
        <CardDescription>Semua kunjungan dan klik di periode ini, terbaru di atas</CardDescription>
      </CardHeader>
      <CardContent className="p-0">
        {status === 'error' && (
          <p role="alert" className="px-6 py-3 text-sm text-destructive">
            Aktivitas terbaru gagal dimuat. Muat ulang untuk mencoba lagi.
          </p>
        )}
        {events.length > 0 && (
          <div className={`overflow-x-auto transition-opacity ${status === 'loading' ? 'opacity-50' : ''}`} aria-busy={status === 'loading'}>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-14 pl-6 text-right">No</TableHead>
                  <TableHead>Waktu</TableHead>
                  <TableHead>Kejadian</TableHead>
                  <TableHead>Link</TableHead>
                  <TableHead>Perangkat</TableHead>
                  <TableHead className="pr-6">Sumber</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {events.map((event, index) => (
                  <TableRow key={event.id}>
                    <TableCell className="pl-6 text-right text-muted-foreground tabular-nums">{(page - 1) * PAGE_SIZE + index + 1}</TableCell>
                    <TableCell className="whitespace-nowrap tabular-nums">
                      {new Date(event.created_at).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                    </TableCell>
                    <TableCell>
                      <Badge variant={event.event_type === 'click' ? 'default' : 'outline'}>{event.event_type === 'click' ? 'Klik' : 'Kunjungan'}</Badge>
                    </TableCell>
                    <TableCell>{event.link_key ? links.get(event.link_key)?.label ?? event.link_key : '–'}</TableCell>
                    <TableCell>{deviceLabels[event.device ?? 'unknown'] ?? event.device}</TableCell>
                    <TableCell className="pr-6">{event.referrer ?? 'Langsung / aplikasi'}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
        {events.length === 0 && status !== 'error' && (
          <p className="px-6 py-10 text-center text-sm text-muted-foreground">{status === 'loading' ? 'Memuat…' : 'Belum ada aktivitas di periode ini.'}</p>
        )}
        <Pagination
          page={page}
          pageSize={PAGE_SIZE}
          total={total}
          disabled={status === 'loading'}
          label="Halaman aktivitas terbaru"
          onPageChange={(next) => {
            setStatus('loading');
            setPage(next);
          }}
        />
      </CardContent>
    </Card>
  );
}
