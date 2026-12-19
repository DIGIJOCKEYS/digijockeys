'use client';

import { useState, type ReactNode } from 'react';
import { ArrowLeft, ArrowRight, Check, Languages, Plus, Trash2, X } from 'lucide-react';
import SiteContentEditor from '@/components/admin/SiteContentEditor';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { parseRupiah } from '@/lib/invoices';
import { MAX_PRICE, defaultPrices, formatPrice, parsePrices, type ServicePackage, type ServicePrices } from '@/lib/service-packages';
import { emptyItem, type ContentItem } from '@/lib/site-content';
import { cn } from '@/lib/utils';

const description = 'Harga terendah juga tampil di judul atau deskripsi Google.';
const pages = [
  { key: 'packages-website', label: 'Website', href: '/services/pembuatan-website', description, defaults: defaultPrices('packages-website') },
  { key: 'packages-thesis', label: 'Skripsi dan olah data', href: '/services/bimbingan-skripsi-olah-data', description: '', defaults: defaultPrices('packages-thesis') },
  { key: 'packages-cv', label: 'CV ATS', href: '/services/pembuatan-cv-ats', description, defaults: defaultPrices('packages-cv') },
  { key: 'packages-ppt', label: 'PPT', href: '/services/pembuatan-ppt', description, defaults: defaultPrices('packages-ppt') },
  { key: 'packages-design', label: 'Desain', href: '/services/desain-grafis-feed-instagram', description, defaults: defaultPrices('packages-design') },
];

const emptyFact = { label: '', label_en: '', value: '', value_en: '' };
const emptyPackage: ServicePackage = {
  name: '', name_en: '', text: '', text_en: '', price: 0, unit: '', unit_en: '',
  facts: [{ ...emptyFact, label: 'Pengerjaan', label_en: 'Timeline' }, { ...emptyFact, label: 'Revisi', label_en: 'Revisions' }],
  examples: [], examples_en: [],
};

const problem = (prices: ServicePrices) => (prices.packages.length ? null : 'Minimal harus ada satu paket.');

// Looks like the text on the website; the dashed edge says it can be typed in. Sizes need "!": globals.css gives every input `font: inherit`.
const inline = 'h-auto min-h-0 border-dashed border-foreground/25 bg-transparent px-2 py-1 shadow-none dark:bg-transparent';
const notBlank = '.*\\S.*';

/** A copy of `items` with one changed, removed, or swapped with another. */
const patched = <Item,>(items: Item[], index: number, change: Partial<Item>) => items.map((item, position) => (position === index ? { ...item, ...change } : item));
const without = <Item,>(items: Item[], index: number) => items.filter((_, position) => position !== index);
const swapped = <Item,>(items: Item[], index: number, target: number) => items.map((item, position) => (position === index ? items[target] : position === target ? items[index] : item));

/** The price cards of each service page as visitors see them (components/website/sections/ServicePackages.tsx), typed in directly. */
export default function PriceEditor() {
  return (
    <SiteContentEditor title="Harga paket" description="Kartunya seperti di website. Klik tulisan atau harganya, ganti, lalu simpan." pages={pages} parse={parsePrices} problem={problem}>
      {({ value: { packages, notes }, change }) => (
        <div className="space-y-10">
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {packages.map((item, index) => (
              <PackageCard
                key={index}
                item={item}
                number={index + 1}
                patch={(next) => change({ notes, packages: patched(packages, index, next) })}
                onMove={(step) => change({ notes, packages: swapped(packages, index, index + step) })}
                isLast={index === packages.length - 1}
                onDelete={() => change({ notes, packages: without(packages, index) })}
              />
            ))}
            <AddTile onClick={() => change({ notes, packages: [...packages, emptyPackage] })}>Tambah paket</AddTile>
          </div>

          <section aria-labelledby="notes-title" className="space-y-4">
            <div>
              <h2 id="notes-title" className="font-semibold">Catatan di bawah kartu</h2>
              <p className="text-sm text-muted-foreground">Penjelasan singkat, misalnya aturan revisi.</p>
            </div>
            <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
              {notes.map((note, index) => (
                <NoteFields key={index} item={note} number={index + 1} patch={(next) => change({ packages, notes: patched(notes, index, next) })} onDelete={() => change({ packages, notes: without(notes, index) })} />
              ))}
              <AddTile onClick={() => change({ packages, notes: [...notes, emptyItem] })}>Tambah catatan</AddTile>
            </div>
          </section>
        </div>
      )}
    </SiteContentEditor>
  );
}

function AddTile({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" onClick={onClick} className="flex min-h-32 items-center justify-center gap-2 rounded-3xl border-2 border-dashed border-border font-medium text-muted-foreground outline-none transition-colors hover:border-foreground/40 hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50">
      <Plus className="size-4" />
      {children}
    </button>
  );
}

function IconButton({ label, children, className, ...props }: { label: string; children: ReactNode; className?: string; disabled?: boolean; onClick: () => void }) {
  return <Button type="button" variant="ghost" size="icon-sm" aria-label={label} title={label} className={cn('shrink-0 text-muted-foreground', className)} {...props}>{children}</Button>;
}

/** Shows the price as on the website ("Rp350 ribu") and as a plain number ("350.000") while it is typed. */
function PriceInput({ price, label, onChange }: { price: number; label: string; onChange: (price: number) => void }) {
  const [focused, setFocused] = useState(false);
  const shown = !price ? '' : focused ? price.toLocaleString('id-ID') : formatPrice(price).id;
  return <Input aria-label={label} inputMode="numeric" required placeholder="350.000" value={shown} onFocus={() => setFocused(true)} onBlur={() => setFocused(false)} onChange={(event) => onChange(Math.min(MAX_PRICE, parseRupiah(event.target.value)))} className={cn(inline, 'text-3xl! font-bold! tracking-tight')} />;
}

interface PackageCardProps {
  item: ServicePackage;
  number: number;
  patch: (change: Partial<ServicePackage>) => void;
  onMove: (step: -1 | 1) => void;
  isLast: boolean;
  onDelete: () => void;
}

function PackageCard({ item, number, patch, onMove, isLast, onDelete }: PackageCardProps) {
  const [english, setEnglish] = useState(false);
  const name = item.name || `paket ${number}`;

  return (
    <fieldset className="flex min-w-0 flex-col rounded-3xl border border-border bg-card p-5">
      <legend className="sr-only">{`Paket ${number}`}</legend>
      <div className="mb-2 flex justify-end">
        <IconButton label={`Geser ${name} ke kiri`} disabled={number === 1} onClick={() => onMove(-1)}><ArrowLeft /></IconButton>
        <IconButton label={`Geser ${name} ke kanan`} disabled={isLast} onClick={() => onMove(1)}><ArrowRight /></IconButton>
        <IconButton label={`Versi Inggris ${name}`} onClick={() => setEnglish(true)}><Languages /></IconButton>
        <IconButton label={`Hapus ${name}`} className="text-destructive hover:text-destructive" onClick={onDelete}><Trash2 /></IconButton>
      </div>

      {/* A textarea, so a long name wraps as it does on the website. A textarea has no pattern: parsePrices trims, and a name of only spaces is cleared on leaving. */}
      <Textarea aria-label="Nama paket" placeholder="Nama paket" value={item.name} maxLength={80} rows={1} required onChange={(event) => patch({ name: event.target.value.replace(/\n/g, ' ') })} onBlur={() => item.name && !item.name.trim() && patch({ name: '' })} className={cn(inline, 'resize-none text-2xl! font-bold! tracking-tight')} />
      <Textarea aria-label="Deskripsi singkat" placeholder="Deskripsi singkat" value={item.text} maxLength={300} rows={2} onChange={(event) => patch({ text: event.target.value })} className={cn(inline, 'mt-2 resize-none text-[15px]! leading-relaxed! text-muted-foreground')} />

      <p className="mt-5 px-2 text-sm text-muted-foreground">Mulai dari</p>
      <PriceInput label={`Harga ${name}`} price={item.price} onChange={(price) => patch({ price })} />
      <Input aria-label="Satuan harga" placeholder="Satuan, mis. per slide (opsional)" value={item.unit} maxLength={40} onChange={(event) => patch({ unit: event.target.value })} className={cn(inline, 'mt-1 text-[15px]! text-muted-foreground')} />

      <div className="mt-5 space-y-2 border-y border-border py-4">
        {item.facts.map((fact, index) => (
          <div key={index} className="flex items-center gap-1">
            <Input aria-label={`Nama rincian ${index + 1}`} placeholder="Pengerjaan" value={fact.label} maxLength={40} required pattern={notBlank} onChange={(event) => patch({ facts: patched(item.facts, index, { label: event.target.value }) })} className={cn(inline, 'text-[15px]! text-muted-foreground')} />
            <Input aria-label={`Isi rincian ${index + 1}`} placeholder="1–3 hari" value={fact.value} maxLength={60} required pattern={notBlank} onChange={(event) => patch({ facts: patched(item.facts, index, { value: event.target.value }) })} className={cn(inline, 'text-right text-[15px]! font-semibold!')} />
            <IconButton label={`Hapus rincian ${index + 1}`} onClick={() => patch({ facts: without(item.facts, index) })}><X /></IconButton>
          </div>
        ))}
        <Button type="button" variant="ghost" size="sm" className="text-muted-foreground" onClick={() => patch({ facts: [...item.facts, emptyFact] })}><Plus />Tambah rincian</Button>
      </div>

      <div className="mt-4 mb-6 space-y-2">
        {item.examples.map((example, index) => (
          <div key={index} className="flex items-center gap-1.5">
            <Check className="size-4 shrink-0 text-brand-accent" aria-hidden="true" />
            <Input aria-label={`Centang ${index + 1}`} placeholder="Promosi produk" value={example} maxLength={100} required pattern={notBlank} onChange={(event) => patch({ examples: item.examples.map((text, position) => (position === index ? event.target.value : text)) })} className={cn(inline, 'text-[15px]!')} />
            <IconButton label={`Hapus centang ${index + 1}`} onClick={() => patch({ examples: without(item.examples, index) })}><X /></IconButton>
          </div>
        ))}
        <Button type="button" variant="ghost" size="sm" className="text-muted-foreground" onClick={() => patch({ examples: [...item.examples, ''] })}><Plus />Tambah centang</Button>
      </div>

      {/* Only here so the card looks like the one on the website. */}
      <div aria-hidden="true" className="mt-auto flex h-12 items-center justify-center gap-2 rounded-full bg-primary text-[15px] font-semibold text-primary-foreground opacity-50">Konsultasi via WhatsApp<ArrowRight className="size-4" /></div>

      {english && (
        <EnglishDialog name={name} onClose={() => setEnglish(false)}>
          <EnglishField label="Nama paket" original={item.name} value={item.name_en} maxLength={80} onChange={(name_en) => patch({ name_en })} />
          <EnglishField label="Deskripsi singkat" original={item.text} value={item.text_en} maxLength={300} multiline onChange={(text_en) => patch({ text_en })} />
          {item.unit && <EnglishField label="Satuan harga" original={item.unit} value={item.unit_en} maxLength={40} onChange={(unit_en) => patch({ unit_en })} />}
          {item.facts.map((fact, index) => (
            <div key={index} className="grid gap-4 sm:grid-cols-2">
              <EnglishField label={`Nama rincian ${index + 1}`} original={fact.label} value={fact.label_en} maxLength={40} onChange={(label_en) => patch({ facts: patched(item.facts, index, { label_en }) })} />
              <EnglishField label={`Isi rincian ${index + 1}`} original={fact.value} value={fact.value_en} maxLength={60} onChange={(value_en) => patch({ facts: patched(item.facts, index, { value_en }) })} />
            </div>
          ))}
          {/* Blank lines stay while typing; parsePrices drops them on save. */}
          <EnglishField label="Daftar centang, satu per baris" original={item.examples.join(', ')} value={item.examples_en.join('\n')} maxLength={1000} multiline onChange={(text) => patch({ examples_en: text ? text.split('\n') : [] })} />
        </EnglishDialog>
      )}
    </fieldset>
  );
}

function NoteFields({ item, number, patch, onDelete }: { item: ContentItem; number: number; patch: (change: Partial<ContentItem>) => void; onDelete: () => void }) {
  const [english, setEnglish] = useState(false);
  const name = item.title || `catatan ${number}`;
  return (
    <fieldset className="min-w-0 border-t border-border pt-3">
      <legend className="sr-only">{`Catatan ${number}`}</legend>
      <div className="flex items-center gap-1">
        <Input aria-label="Judul catatan" placeholder="Judul catatan" value={item.title} maxLength={150} required pattern={notBlank} onChange={(event) => patch({ title: event.target.value })} className={cn(inline, 'text-lg! font-bold! tracking-tight')} />
        <IconButton label={`Versi Inggris ${name}`} onClick={() => setEnglish(true)}><Languages /></IconButton>
        <IconButton label={`Hapus ${name}`} className="text-destructive hover:text-destructive" onClick={onDelete}><Trash2 /></IconButton>
      </div>
      <Textarea aria-label="Isi catatan" placeholder="Isi catatan" value={item.text} maxLength={3000} required rows={3} onChange={(event) => patch({ text: event.target.value })} className={cn(inline, 'mt-2 resize-none text-[15px]! leading-relaxed! text-muted-foreground')} />
      {english && (
        <EnglishDialog name={name} onClose={() => setEnglish(false)}>
          <EnglishField label="Judul catatan" original={item.title} value={item.title_en} maxLength={150} onChange={(title_en) => patch({ title_en })} />
          <EnglishField label="Isi catatan" original={item.text} value={item.text_en} maxLength={3000} multiline onChange={(text_en) => patch({ text_en })} />
        </EnglishDialog>
      )}
    </fieldset>
  );
}

function EnglishDialog({ name, onClose, children }: { name: string; onClose: () => void; children: ReactNode }) {
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="text-lg">Versi Inggris: {name}</DialogTitle>
          <DialogDescription>Untuk pengunjung yang memilih bahasa Inggris. Yang dikosongkan memakai teks Indonesia. Kalau teks Indonesianya diubah, ubah juga di sini. Ikut tersimpan saat Anda klik Simpan di halaman ini.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">{children}</div>
        <DialogFooter>
          <Button type="button" onClick={onClose}>Selesai</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function EnglishField({ label, original, value, maxLength, multiline, onChange }: { label: string; original: string; value: string; maxLength: number; multiline?: boolean; onChange: (value: string) => void }) {
  const id = `english-${label.toLowerCase().replace(/\W+/g, '-')}`; // one dialog is open at a time
  const props = { id, value, maxLength, placeholder: original, onChange: (event: { target: { value: string } }) => onChange(event.target.value) };
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      {multiline ? <Textarea rows={3} {...props} /> : <Input {...props} />}
    </div>
  );
}
