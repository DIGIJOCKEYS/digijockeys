'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, BarChart3, ExternalLink, Eye, EyeOff, Pencil, Plus, Trash2 } from 'lucide-react';
import PageHeader from '@/components/shared/PageHeader';
import ConfirmDialog from '@/components/shared/ConfirmDialog';
import Pagination from '@/components/shared/Pagination';
import { notify } from '@/components/shared/ActionToast';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import LinkFormDialog, { type LinkFormData } from '@/components/admin/LinkFormDialog';
import LinkIcon from '@/components/links/LinkIcon';
import { createClient } from '@/lib/supabase/client';
import type { HubLink } from '@/lib/links';

const COLUMNS = 'id,key,label,detail_id,detail_en,url,icon,sort_order,is_active';
const PAGE_SIZE = 5;

/** Add, edit, hide, reorder and delete the links on /links. */
export default function LinkManager() {
  const [links, setLinks] = useState<HubLink[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'missing' | 'error'>('loading');
  const [editing, setEditing] = useState<HubLink | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [formKey, setFormKey] = useState(0);
  const [deleting, setDeleting] = useState<HubLink | null>(null);
  const [busy, setBusy] = useState(false);
  const [requestedPage, setPage] = useState(1);
  // Deleting the last link of the last page must not leave an empty page on screen.
  const page = Math.min(requestedPage, Math.max(1, Math.ceil(links.length / PAGE_SIZE)));
  const pageStart = (page - 1) * PAGE_SIZE;

  const load = useCallback(async () => {
    const { data, error } = await createClient().from('hub_links').select(COLUMNS).order('sort_order').order('created_at');
    if (error) {
      setStatus(['42P01', 'PGRST205'].includes(error.code) ? 'missing' : 'error');
      return;
    }
    setLinks(data as HubLink[]);
    setStatus('ready');
  }, []);

  useEffect(() => {
    // Initial fetch from Supabase; state is set once the request resolves.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  const openForm = (link: HubLink | null) => {
    setEditing(link);
    setFormKey((value) => value + 1); // fresh form state every time it opens
    setFormOpen(true);
  };

  const save = async (data: LinkFormData) => {
    setBusy(true);
    const db = createClient();
    const { error } = editing
      ? await db.from('hub_links').update({ label: data.label, detail_id: data.detail_id, detail_en: data.detail_en, url: data.url, icon: data.icon, is_active: data.is_active }).eq('id', editing.id)
      : await db.from('hub_links').insert({ ...data, sort_order: (links.at(-1)?.sort_order ?? 0) + 10 });
    setBusy(false);
    if (error) {
      notify(error.code === '23505' ? 'Another link already uses this key.' : 'Could not save the link.', 'error');
      return;
    }
    notify(editing ? 'Link updated.' : 'Link added.');
    setFormOpen(false);
    if (!editing) setPage(Math.ceil((links.length + 1) / PAGE_SIZE)); // a new link goes last
    void load();
  };

  const toggle = async (link: HubLink) => {
    const { error } = await createClient().from('hub_links').update({ is_active: !link.is_active }).eq('id', link.id);
    if (error) return notify('Could not save the link.', 'error');
    notify(link.is_active ? 'Link hidden.' : 'Link shown.');
    void load();
  };

  /** Swap with the neighbour, then renumber everything 10, 20, 30… so the order stays unambiguous. */
  const move = async (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= links.length) return;
    const next = [...links];
    [next[index], next[target]] = [next[target], next[index]];
    setLinks(next.map((link, position) => ({ ...link, sort_order: (position + 1) * 10 })));
    setPage(Math.floor(target / PAGE_SIZE) + 1); // follow the link when it crosses to another page
    const db = createClient();
    const changed = next.map((link, position) => ({ link, order: (position + 1) * 10 })).filter(({ link, order }) => link.sort_order !== order);
    const results = await Promise.all(changed.map(({ link, order }) => db.from('hub_links').update({ sort_order: order }).eq('id', link.id)));
    if (results.some((result) => result.error)) notify('Could not save the new order.', 'error');
    void load();
  };

  const remove = async () => {
    if (!deleting) return;
    setBusy(true);
    const { error } = await createClient().from('hub_links').delete().eq('id', deleting.id);
    setBusy(false);
    if (error) return notify('Could not delete the link.', 'error');
    notify('Link deleted.');
    setDeleting(null);
    void load();
  };

  return (
    <div className="space-y-8">
      <PageHeader
        title="Kelola Link"
        description="Link di halaman publik /links. Perubahan tampil di sana dalam beberapa detik."
        action={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" render={<a href="/links" target="_blank" rel="noopener noreferrer" />}>
              <ExternalLink className="size-4" />
              Lihat halaman
            </Button>
            <Button variant="outline" render={<Link href="/admin/links" />}>
              <BarChart3 className="size-4" />
              Analitik
            </Button>
            <Button onClick={() => openForm(null)} disabled={status !== 'ready'}>
              <Plus className="size-4" />
              Tambah link
            </Button>
          </div>
        }
      />

      {status === 'missing' && (
        <Card className="border-amber-500/50">
          <CardHeader>
            <CardTitle>Tabel link belum dibuat</CardTitle>
            <CardDescription>Jalankan supabase/link-hub.sql sekali di Supabase SQL Editor, lalu muat ulang halaman ini.</CardDescription>
          </CardHeader>
        </Card>
      )}
      {status === 'error' && (
        <Card className="border-destructive/50">
          <CardHeader>
            <CardTitle>Link gagal dimuat</CardTitle>
            <CardDescription>Periksa koneksi dan akses admin, lalu muat ulang.</CardDescription>
          </CardHeader>
        </Card>
      )}

      {status === 'ready' && (
        <Card>
          <CardContent className="p-0">
            {links.length === 0 ? (
              <p className="px-6 py-12 text-center text-sm text-muted-foreground">Belum ada link. Halaman memakai daftar bawaan sampai Anda menambahkan link.</p>
            ) : (
              <ul className="divide-y divide-border">
                {links.slice(pageStart, pageStart + PAGE_SIZE).map((link, offset) => {
                  const index = pageStart + offset;
                  return (
                  <li key={link.id} className={`flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:px-6 ${link.is_active ? '' : 'opacity-60'}`}>
                    <div className="flex min-w-0 flex-1 items-center gap-4">
                      <span className="w-6 shrink-0 text-right text-muted-foreground tabular-nums">{index + 1}</span>
                      <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-muted">
                        <LinkIcon icon={link.icon} />
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold">{link.label}</span>
                          {!link.is_active && <Badge variant="secondary">Disembunyikan</Badge>}
                        </div>
                        <a href={link.url} target="_blank" rel="noopener noreferrer" className="block truncate text-sm text-muted-foreground hover:text-foreground hover:underline">
                          {link.url}
                        </a>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-1 self-end sm:self-auto">
                      <Button variant="ghost" size="icon" aria-label={`Pindahkan ${link.label} ke atas`} title="Naikkan" disabled={index === 0} onClick={() => move(index, -1)}>
                        <ArrowUp className="size-4" />
                      </Button>
                      <Button variant="ghost" size="icon" aria-label={`Pindahkan ${link.label} ke bawah`} title="Turunkan" disabled={index === links.length - 1} onClick={() => move(index, 1)}>
                        <ArrowDown className="size-4" />
                      </Button>
                      <Button variant="ghost" size="icon" aria-label={link.is_active ? `Sembunyikan ${link.label}` : `Tampilkan ${link.label}`} title={link.is_active ? 'Sembunyikan' : 'Tampilkan'} onClick={() => toggle(link)}>
                        {link.is_active ? <Eye className="size-4" /> : <EyeOff className="size-4" />}
                      </Button>
                      <Button variant="ghost" size="icon" aria-label={`Ubah ${link.label}`} title="Ubah" onClick={() => openForm(link)}>
                        <Pencil className="size-4" />
                      </Button>
                      <Button variant="ghost" size="icon" aria-label={`Hapus ${link.label}`} title="Hapus" className="text-destructive hover:text-destructive" onClick={() => setDeleting(link)}>
                        <Trash2 className="size-4" />
                      </Button>
                    </div>
                  </li>
                  );
                })}
              </ul>
            )}
            <Pagination page={page} pageSize={PAGE_SIZE} total={links.length} onPageChange={setPage} label="Halaman link" />
          </CardContent>
        </Card>
      )}

      {formOpen && (
        <LinkFormDialog
          key={formKey}
          open={formOpen}
          onOpenChange={setFormOpen}
          initialData={editing}
          takenKeys={links.map((link) => link.key)}
          saving={busy}
          onSubmit={save}
        />
      )}

      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(open) => !open && setDeleting(null)}
        title="Hapus link ini?"
        description={deleting ? `"${deleting.label}" dihapus dari halaman /links. Klik lamanya tetap ada di analitik.` : ''}
        confirmText="Hapus"
        onConfirm={remove}
        loading={busy}
      />
    </div>
  );
}
