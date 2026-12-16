'use client';

import { Plus, X } from 'lucide-react';
import ContentItemsEditor from '@/components/admin/ContentItemsEditor';
import RepeatableList from '@/components/admin/RepeatableList';
import SiteContentEditor from '@/components/admin/SiteContentEditor';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { MAX_PRICE, defaultPrices, formatPrice, parsePrices, type ServicePackage, type ServicePrices } from '@/lib/service-packages';

const description = 'Setiap paket menjadi satu kartu harga. Harga terendah juga tampil di judul atau deskripsi Google.';
const pages = [
  { key: 'packages-website', label: 'Website', href: '/services/pembuatan-website', description, defaults: defaultPrices('packages-website') },
  { key: 'packages-thesis', label: 'Skripsi dan olah data', href: '/services/bimbingan-skripsi-olah-data', description: 'Setiap paket menjadi satu kartu harga.', defaults: defaultPrices('packages-thesis') },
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

// Blank lines stay while typing; parsePrices drops them on save.
const toLines = (text: string) => (text ? text.split('\n') : []);

const isEmpty = (prices: ServicePrices) => !prices.packages.length;

/** Edit the price packages of each service page, and the notes under them. */
export default function PriceEditor() {
  return (
    <SiteContentEditor title="Harga Paket" description="Kartu harga di setiap halaman layanan. Perubahan tampil dalam beberapa detik." pages={pages} parse={parsePrices} isEmpty={isEmpty}>
      {(page, prices, onChange) => (
        <>
          <RepeatableList items={prices.packages} onChange={(packages) => onChange({ ...prices, packages })} empty={emptyPackage} addLabel="Tambah paket" itemLabel="Paket">
            {(item, index, patch) => <PackageFields id={`${page.key}-${index}`} item={item} patch={patch} />}
          </RepeatableList>
          <section aria-labelledby="notes-title" className="space-y-3 pt-6">
            <div className="space-y-1">
              <h2 id="notes-title" className="font-semibold">Catatan di bawah harga</h2>
              <p className="text-sm text-muted-foreground">Penjelasan singkat, misalnya aturan revisi. Sesuaikan dengan paket di atas.</p>
            </div>
            <ContentItemsEditor id={`${page.key}-note`} items={prices.notes} onChange={(notes) => onChange({ ...prices, notes })} titleLabel="Judul catatan" textLabel="Isi catatan" addLabel="Tambah catatan" />
          </section>
        </>
      )}
    </SiteContentEditor>
  );
}

function PackageFields({ id, item, patch }: { id: string; item: ServicePackage; patch: (change: Partial<ServicePackage>) => void }) {
  const setFact = (index: number, change: Partial<typeof emptyFact>) => patch({ facts: item.facts.map((fact, position) => (position === index ? { ...fact, ...change } : fact)) });

  return (
    <>
      <div className="space-y-1.5">
        <Label htmlFor={`${id}-name`}>Nama paket</Label>
        <Input id={`${id}-name`} value={item.name} maxLength={80} required pattern=".*\S.*" onChange={(event) => patch({ name: event.target.value })} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor={`${id}-price`}>Harga mulai (Rp)</Label>
          <Input id={`${id}-price`} type="number" inputMode="numeric" min={1} max={MAX_PRICE} step={1} required value={item.price || ''} placeholder="150000" onChange={(event) => patch({ price: Number(event.target.value) })} />
          <p className="text-xs text-muted-foreground">
            <span>Angka saja, tanpa titik.</span>
            {item.price > 0 && <span className="font-semibold text-foreground"> {formatPrice(item.price).id}</span>}
          </p>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={`${id}-unit`}>Satuan harga (opsional)</Label>
          <Input id={`${id}-unit`} value={item.unit} maxLength={40} placeholder="mis. per slide" onChange={(event) => patch({ unit: event.target.value })} />
        </div>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor={`${id}-text`}>Deskripsi singkat</Label>
        <Textarea id={`${id}-text`} value={item.text} maxLength={300} rows={2} onChange={(event) => patch({ text: event.target.value })} />
      </div>

      <div className="space-y-2">
        <p className="text-sm font-medium">Pengerjaan, revisi, dan garansi</p>
        {item.facts.map((fact, index) => (
          <div key={index} className="flex items-center gap-2">
            <Input aria-label={`Nama rincian ${index + 1}`} placeholder="mis. Pengerjaan" value={fact.label} maxLength={40} required pattern=".*\S.*" onChange={(event) => setFact(index, { label: event.target.value })} />
            <Input aria-label={`Isi rincian ${index + 1}`} placeholder="mis. 1–3 hari" value={fact.value} maxLength={60} required pattern=".*\S.*" onChange={(event) => setFact(index, { value: event.target.value })} />
            <Button type="button" variant="ghost" size="icon" className="shrink-0" title="Hapus" aria-label={`Hapus rincian ${index + 1}`} onClick={() => patch({ facts: item.facts.filter((_, position) => position !== index) })}>
              <X className="size-4" />
            </Button>
          </div>
        ))}
        <Button type="button" variant="outline" size="sm" onClick={() => patch({ facts: [...item.facts, emptyFact] })}>
          <Plus className="size-4" />
          Tambah rincian
        </Button>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor={`${id}-examples`}>Daftar centang</Label>
        <Textarea id={`${id}-examples`} value={item.examples.join('\n')} maxLength={1000} rows={3} onChange={(event) => patch({ examples: toLines(event.target.value) })} />
        <p className="text-xs text-muted-foreground">Satu poin per baris.</p>
      </div>

      <details>
        <summary className="cursor-pointer text-sm text-muted-foreground hover:text-foreground">Versi Inggris (opsional)</summary>
        <div className="mt-3 space-y-3">
          <p className="text-xs text-muted-foreground">Isian kosong memakai teks Indonesia. Kalau teks di atas diubah, ubah juga di sini.</p>
          <Input aria-label="Nama paket (Inggris)" placeholder="Nama paket (Inggris)" value={item.name_en} maxLength={80} onChange={(event) => patch({ name_en: event.target.value })} />
          <Input aria-label="Satuan harga (Inggris)" placeholder="Satuan harga (Inggris)" value={item.unit_en} maxLength={40} onChange={(event) => patch({ unit_en: event.target.value })} />
          <Textarea aria-label="Deskripsi singkat (Inggris)" placeholder="Deskripsi singkat (Inggris)" value={item.text_en} maxLength={300} rows={2} onChange={(event) => patch({ text_en: event.target.value })} />
          {item.facts.map((fact, index) => (
            <div key={index} className="flex gap-2">
              <Input aria-label={`Nama rincian ${index + 1} (Inggris)`} placeholder={fact.label} value={fact.label_en} maxLength={40} onChange={(event) => setFact(index, { label_en: event.target.value })} />
              <Input aria-label={`Isi rincian ${index + 1} (Inggris)`} placeholder={fact.value} value={fact.value_en} maxLength={60} onChange={(event) => setFact(index, { value_en: event.target.value })} />
            </div>
          ))}
          <Textarea aria-label="Daftar centang (Inggris)" placeholder="Daftar centang (Inggris)" value={item.examples_en.join('\n')} maxLength={1000} rows={3} onChange={(event) => patch({ examples_en: toLines(event.target.value) })} />
        </div>
      </details>
    </>
  );
}
