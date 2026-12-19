'use client';

import { Fragment, useCallback, useEffect, useState, type ReactNode } from 'react';
import { ExternalLink, LoaderCircle, Save } from 'lucide-react';
import PageHeader from '@/components/shared/PageHeader';
import { notify } from '@/components/shared/ActionToast';
import { Button } from '@/components/ui/button';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { createClient } from '@/lib/supabase/client';

type EditablePage<Value> = {
  /** Row in site_content. */
  key: string;
  label: string;
  /** Where it shows on the website. */
  href: string;
  description: string;
  /** Used until the row exists. */
  defaults: Value;
};

interface SiteContentEditorProps<Value, Page extends EditablePage<Value>> {
  title: string;
  description: string;
  /** Defined outside the component: a new array on every render would reload the content. */
  pages: Page[];
  /** Cleans a saved or typed value. Null when there is nothing to show, then the defaults are used. */
  parse: (value: unknown, defaults: Value) => Value | null;
  /** Why a value cannot be saved, shown in the save bar: the website would show the defaults again. Null when it can. */
  problem: (value: Value) => string | null;
  children: (editor: {
    page: Page;
    value: Value;
    /** Keeps a change on this screen until the admin saves. */
    change: (value: Value) => void;
    /** Saves right away. False when that failed; the admin is told with `message` when it worked. */
    save: (value: Value, message?: string) => Promise<boolean>;
    saving: boolean;
  }) => ReactNode;
}

/** Loads and saves rows of site_content: one button per page, then its content, and a save bar while something is not saved. A page that was never saved starts from its defaults. */
export default function SiteContentEditor<Value, Page extends EditablePage<Value>>({ title, description, pages, parse, problem, children }: SiteContentEditorProps<Value, Page>) {
  const [content, setContent] = useState<Record<string, Value>>(() => Object.fromEntries(pages.map((item) => [item.key, item.defaults])));
  // Changes that are not saved yet, per page.
  const [drafts, setDrafts] = useState<Record<string, Value>>({});
  const [status, setStatus] = useState<'loading' | 'ready' | 'missing' | 'error'>('loading');
  const [activeKey, setActiveKey] = useState(pages[0].key);
  const [saving, setSaving] = useState(false);
  const page = pages.find((item) => item.key === activeKey) ?? pages[0];

  const load = useCallback(async () => {
    const { data, error } = await createClient().from('site_content').select('key,items').in('key', pages.map((item) => item.key));
    if (error) {
      setStatus(['42P01', 'PGRST205'].includes(error.code) ? 'missing' : 'error');
      return;
    }
    const saved = new Map(data.map((row) => [row.key, row.items]));
    setContent(Object.fromEntries(pages.map((item) => [item.key, parse(saved.get(item.key), item.defaults) ?? item.defaults])));
    setStatus('ready');
  }, [pages, parse]);

  useEffect(() => {
    // Initial fetch from Supabase; state is set once the request resolves.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  // Closing or reloading the tab with unsaved text asks first.
  const unsaved = Object.keys(drafts).length > 0;
  useEffect(() => {
    if (!unsaved) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [unsaved]);

  const draft = drafts[activeKey];
  const discard = () => setDrafts((current) => Object.fromEntries(Object.entries(current).filter(([key]) => key !== activeKey)));

  const save = async (value: Value, message?: string) => {
    const items = parse(value, page.defaults);
    if (!items) return false;
    setSaving(true);
    const { error } = await createClient().from('site_content').upsert({ key: activeKey, items });
    setSaving(false);
    if (error) {
      // 23514: the database does not know this page yet.
      notify(error.code === '23514' ? 'Belum bisa disimpan. Jalankan supabase/site-content.sql sekali di Supabase, lalu coba lagi.' : 'Could not save the page.', 'error');
      return false;
    }
    setContent((current) => ({ ...current, [activeKey]: items }));
    discard();
    if (message) notify(message);
    return true;
  };

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (draft !== undefined) void save(draft, 'Tersimpan. Perubahannya tampil di website dalam beberapa detik.');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={title}
        description={description}
        action={
          <Button variant="outline" render={<a href={page.href} target="_blank" rel="noopener noreferrer" />}>
            <ExternalLink className="size-4" />
            Lihat di website
          </Button>
        }
      />

      {status === 'missing' && (
        <Card className="border-amber-500/50">
          <CardHeader>
            <CardTitle>Tabel halaman belum disiapkan</CardTitle>
            <CardDescription>Jalankan supabase/site-content.sql sekali di Supabase SQL Editor, lalu muat ulang halaman ini.</CardDescription>
          </CardHeader>
        </Card>
      )}
      {status === 'error' && (
        <Card className="border-destructive/50">
          <CardHeader>
            <CardTitle>Halaman gagal dimuat</CardTitle>
            <CardDescription>Periksa koneksi dan akses admin, lalu muat ulang.</CardDescription>
          </CardHeader>
        </Card>
      )}

      {status === 'ready' && (
        <>
          {pages.length > 1 && <div role="group" aria-label="Pilih halaman" className="flex flex-wrap gap-2">
            {pages.map((item) => (
              <Button key={item.key} variant={item.key === activeKey ? 'default' : 'outline'} aria-pressed={item.key === activeKey} disabled={saving} onClick={() => setActiveKey(item.key)}>
                {item.label}
                {drafts[item.key] !== undefined && <span className="size-2 rounded-full bg-amber-500"><span className="sr-only">belum disimpan</span></span>}
              </Button>
            ))}
          </div>}
          <form onSubmit={submit} className="space-y-4">
            {page.description && <p className="text-sm text-muted-foreground">{page.description}</p>}
            <Fragment key={activeKey}>{children({ page, value: draft ?? content[activeKey], change: (value) => setDrafts((current) => ({ ...current, [activeKey]: value })), save, saving })}</Fragment>
            {draft !== undefined && (
              <div className="sticky bottom-4 z-20 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-popover px-4 py-3 shadow-lg">
                <p role="status" className="text-sm font-medium">{problem(draft) ?? 'Ada perubahan yang belum disimpan.'}</p>
                <div className="flex gap-2">
                  <Button type="button" variant="outline" disabled={saving} onClick={discard}>Batalkan</Button>
                  <Button type="submit" disabled={saving || problem(draft) !== null}>
                    {saving ? <LoaderCircle className="size-4 animate-spin" /> : <Save className="size-4" />}
                    Simpan
                  </Button>
                </div>
              </div>
            )}
          </form>
        </>
      )}
    </div>
  );
}
