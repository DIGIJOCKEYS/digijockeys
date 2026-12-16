'use client';

import { Fragment, useCallback, useEffect, useState, type ReactNode } from 'react';
import { ExternalLink, LoaderCircle, Save } from 'lucide-react';
import PageHeader from '@/components/shared/PageHeader';
import { notify } from '@/components/shared/ActionToast';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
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
  /** True blocks saving: the website would show the defaults again. */
  isEmpty: (value: Value) => boolean;
  children: (page: Page, value: Value, onChange: (value: Value) => void) => ReactNode;
}

/** Loads and saves rows of site_content: one button per page, then its fields. A page that was never saved starts from its defaults. */
export default function SiteContentEditor<Value, Page extends EditablePage<Value>>({ title, description, pages, parse, isEmpty, children }: SiteContentEditorProps<Value, Page>) {
  const [content, setContent] = useState<Record<string, Value>>(() => Object.fromEntries(pages.map((item) => [item.key, item.defaults])));
  const [dirty, setDirty] = useState<Record<string, boolean>>({});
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
  const unsaved = Object.values(dirty).some(Boolean);
  useEffect(() => {
    if (!unsaved) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [unsaved]);

  const change = (value: Value) => {
    setContent((current) => ({ ...current, [activeKey]: value }));
    setDirty((current) => ({ ...current, [activeKey]: true }));
  };

  const save = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    const { error } = await createClient().from('site_content').upsert({ key: activeKey, items: parse(content[activeKey], page.defaults) });
    setSaving(false);
    if (error) return notify('Could not save the page.', 'error');
    setDirty((current) => ({ ...current, [activeKey]: false }));
    notify('Page saved.');
  };

  return (
    <div className="space-y-8">
      <PageHeader
        title={title}
        description={description}
        action={
          <Button variant="outline" render={<a href={page.href} target="_blank" rel="noopener noreferrer" />}>
            <ExternalLink className="size-4" />
            Lihat halaman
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
          <div role="group" aria-label="Pilih halaman" className="flex flex-wrap gap-2">
            {pages.map((item) => (
              <Button key={item.key} variant={item.key === activeKey ? 'default' : 'outline'} aria-pressed={item.key === activeKey} disabled={saving} onClick={() => setActiveKey(item.key)}>
                {item.label}
              </Button>
            ))}
          </div>
          <Card>
            <CardHeader>
              <CardTitle>{page.label}</CardTitle>
              <CardDescription>{page.description}</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={save} className="space-y-4">
                <Fragment key={activeKey}>{children(page, content[activeKey], change)}</Fragment>
                <div className="flex items-center justify-end gap-3">
                  {dirty[activeKey] && <p className="text-sm text-muted-foreground">Belum disimpan</p>}
                  <Button type="submit" disabled={saving || isEmpty(content[activeKey])}>
                    {saving ? <LoaderCircle className="size-4 animate-spin" /> : <Save className="size-4" />}
                    Simpan halaman
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
