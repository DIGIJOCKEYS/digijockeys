'use client';

import { useState, type FormEvent } from 'react';
import { ArrowDown, ArrowUp, LoaderCircle, Pencil, Plus, Save, Trash2 } from 'lucide-react';
import SiteContentEditor from '@/components/admin/SiteContentEditor';
import ConfirmDialog from '@/components/shared/ConfirmDialog';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { defaultContent, emptyItem, parseItems, type ContentItem } from '@/lib/site-content';

type Words = { item: string; title: string; text: string; hint?: string };
const legal: Words = { item: 'bagian', title: 'Judul bagian', text: 'Isi bagian', hint: 'Kosongkan satu baris untuk memulai paragraf baru.' };
const pages = [
  { key: 'faq', label: 'Tanya jawab (FAQ)', href: '/#faq', description: 'Tampil di beranda dan halaman Layanan.', words: { item: 'pertanyaan', title: 'Pertanyaan', text: 'Jawaban' } as Words, defaults: defaultContent.faq },
  { key: 'privacy', label: 'Kebijakan privasi', href: '/kebijakan-privasi', description: 'Kontak Anda ditambahkan otomatis di bagian akhir.', words: legal, defaults: defaultContent.privacy },
  { key: 'terms', label: 'Syarat layanan', href: '/syarat-layanan', description: 'Kontak Anda ditambahkan otomatis di bagian akhir.', words: legal, defaults: defaultContent.terms },
];

const parse = (value: unknown) => {
  const items = parseItems(value);
  return items.length ? items : null;
};
const problem = (items: ContentItem[]) => (items.length ? null : 'Minimal harus ada satu.');

/** The FAQ, privacy policy and terms as lists. Each change is saved right away. */
export default function PageEditor() {
  return (
    <SiteContentEditor title="FAQ dan kebijakan" description="Pilih halamannya, lalu klik satu baris untuk mengubah isinya." pages={pages} parse={parse} problem={problem}>
      {({ page, value, save, saving }) => <ItemList items={value} words={page.words} save={save} saving={saving} />}
    </SiteContentEditor>
  );
}

function ItemList({ items, words, save, saving }: { items: ContentItem[]; words: Words; save: (items: ContentItem[], message?: string) => Promise<boolean>; saving: boolean }) {
  const [editing, setEditing] = useState<number | null>(null); // items.length adds a new one
  const [deleting, setDeleting] = useState<number | null>(null);

  const move = (index: number, target: number) => save(items.map((item, position) => (position === index ? items[target] : position === target ? items[index] : item)));
  const remove = async () => {
    if (await save(items.filter((_, position) => position !== deleting), `Satu ${words.item} berhasil dihapus.`)) setDeleting(null);
  };
  const submit = async (item: ContentItem) => {
    const next = editing === items.length ? [...items, item] : items.map((current, position) => (position === editing ? item : current));
    const saved = await save(next, 'Tersimpan. Perubahannya tampil di website dalam beberapa detik.');
    if (saved) setEditing(null);
    return saved;
  };

  return (
    <div className="space-y-4">
      <Card className="py-0">
        <CardContent className="p-0">
          <ol className="divide-y divide-border">
            {items.map((item, index) => (
              <li key={index} className="flex flex-col gap-x-2 sm:flex-row sm:items-center sm:pr-4">
                <button type="button" onClick={() => setEditing(index)} className="group flex min-w-0 flex-1 gap-4 px-4 pt-4 pb-2 text-left outline-none transition-colors hover:bg-muted/50 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset sm:px-6 sm:pb-4">
                  <span className="w-5 shrink-0 text-right text-muted-foreground tabular-nums">{index + 1}</span>
                  <span className="min-w-0">
                    <span className="block font-semibold">{item.title}</span>
                    <span className="line-clamp-2 text-sm text-muted-foreground">{item.text}</span>
                  </span>
                </button>
                <div className="flex justify-end px-2 pb-2 sm:p-0">
                  <Button variant="ghost" size="icon" title="Ubah" aria-label={`Ubah ${item.title}`} onClick={() => setEditing(index)}><Pencil /></Button>
                  <Button variant="ghost" size="icon" title="Naikkan" aria-label={`Naikkan ${item.title}`} disabled={saving || index === 0} onClick={() => move(index, index - 1)}><ArrowUp /></Button>
                  <Button variant="ghost" size="icon" title="Turunkan" aria-label={`Turunkan ${item.title}`} disabled={saving || index === items.length - 1} onClick={() => move(index, index + 1)}><ArrowDown /></Button>
                  {/* Without any item the website would show its built-in text again. */}
                  <Button variant="ghost" size="icon" title={items.length === 1 ? 'Minimal harus ada satu' : 'Hapus'} aria-label={`Hapus ${item.title}`} className="text-destructive hover:text-destructive" disabled={saving || items.length === 1} onClick={() => setDeleting(index)}><Trash2 /></Button>
                </div>
              </li>
            ))}
          </ol>
        </CardContent>
      </Card>
      <Button variant="outline" onClick={() => setEditing(items.length)}><Plus />Tambah {words.item}</Button>

      {editing !== null && <ItemDialog item={items[editing] ?? null} words={words} saving={saving} onSubmit={submit} onClose={() => setEditing(null)} />}
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        title={`Hapus ${words.item} ini?`}
        description={`"${deleting === null ? '' : items[deleting]?.title}" dihapus permanen dari website.`}
        confirmText="Hapus"
        loading={saving}
        onConfirm={remove}
      />
    </div>
  );
}

function ItemDialog({ item, words, saving, onSubmit, onClose }: { item: ContentItem | null; words: Words; saving: boolean; onSubmit: (item: ContentItem) => Promise<boolean>; onClose: () => void }) {
  const [form, setForm] = useState(item ?? emptyItem);
  const [error, setError] = useState('');
  const set = (change: Partial<ContentItem>) => setForm({ ...form, ...change });

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    event.stopPropagation(); // the editor around this dialog is a form too
    if (!form.title.trim() || !form.text.trim()) return setError(`${words.title} dan ${words.text.toLowerCase()} wajib diisi.`);
    setError('');
    if (!(await onSubmit(form))) setError('Belum tersimpan. Periksa koneksi internet, lalu coba lagi.');
  };

  return (
    <Dialog open onOpenChange={(open) => !open && !saving && onClose()}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="text-lg">{item ? `Ubah ${words.item}` : `Tambah ${words.item}`}</DialogTitle>
          <DialogDescription>Setelah disimpan, langsung tampil di website.</DialogDescription>
        </DialogHeader>
        <form id="item-form" onSubmit={submit} className="space-y-4" noValidate>
          <div className="space-y-1.5">
            <Label htmlFor="item-title">{words.title}</Label>
            <Input id="item-title" value={form.title} maxLength={150} onChange={(event) => set({ title: event.target.value })} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="item-text">{words.text}</Label>
            <Textarea id="item-text" value={form.text} maxLength={3000} rows={5} aria-describedby={words.hint && 'item-hint'} onChange={(event) => set({ text: event.target.value })} />
            {words.hint && <p id="item-hint" className="text-xs text-muted-foreground">{words.hint}</p>}
          </div>
          <details>
            <summary className="cursor-pointer text-sm text-muted-foreground hover:text-foreground">Versi Inggris (opsional)</summary>
            <div className="mt-3 space-y-4">
              <p className="text-xs text-muted-foreground">Yang dikosongkan memakai teks Indonesia. Kalau teks Indonesianya diubah, ubah juga di sini.</p>
              <div className="space-y-1.5">
                <Label htmlFor="item-title-en">{words.title} (Inggris)</Label>
                <Input id="item-title-en" value={form.title_en} maxLength={150} onChange={(event) => set({ title_en: event.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="item-text-en">{words.text} (Inggris)</Label>
                <Textarea id="item-text-en" value={form.text_en} maxLength={3000} rows={5} onChange={(event) => set({ text_en: event.target.value })} />
              </div>
            </div>
          </details>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        </form>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose} disabled={saving}>Batal</Button>
          <Button type="submit" form="item-form" disabled={saving}>{saving ? <LoaderCircle className="animate-spin" /> : <Save />}Simpan</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
