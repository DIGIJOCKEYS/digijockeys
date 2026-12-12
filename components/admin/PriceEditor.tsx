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

const description = 'Each package is one price card. The lowest price also appears in the Google title or description.';
const pages = [
  { key: 'packages-website', label: 'Website', href: '/services/pembuatan-website', description, defaults: defaultPrices('packages-website') },
  { key: 'packages-thesis', label: 'Thesis and data analysis', href: '/services/bimbingan-skripsi-olah-data', description: 'Each package is one price card.', defaults: defaultPrices('packages-thesis') },
  { key: 'packages-cv', label: 'CV ATS', href: '/services/pembuatan-cv-ats', description, defaults: defaultPrices('packages-cv') },
  { key: 'packages-ppt', label: 'PPT', href: '/services/pembuatan-ppt', description, defaults: defaultPrices('packages-ppt') },
  { key: 'packages-design', label: 'Design', href: '/services/desain-grafis-feed-instagram', description, defaults: defaultPrices('packages-design') },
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
    <SiteContentEditor title="Package Prices" description="The price cards on each service page. Changes appear there within a few seconds." pages={pages} parse={parsePrices} isEmpty={isEmpty}>
      {(page, prices, onChange) => (
        <>
          <RepeatableList items={prices.packages} onChange={(packages) => onChange({ ...prices, packages })} empty={emptyPackage} addLabel="Add package" itemLabel="Package">
            {(item, index, patch) => <PackageFields id={`${page.key}-${index}`} item={item} patch={patch} />}
          </RepeatableList>
          <section aria-labelledby="notes-title" className="space-y-3 pt-6">
            <div className="space-y-1">
              <h2 id="notes-title" className="font-semibold">Notes below the prices</h2>
              <p className="text-sm text-muted-foreground">Short explanations, such as revision rules. Keep them in step with the packages above.</p>
            </div>
            <ContentItemsEditor id={`${page.key}-note`} items={prices.notes} onChange={(notes) => onChange({ ...prices, notes })} titleLabel="Note title" textLabel="Note text" addLabel="Add note" />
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
        <Label htmlFor={`${id}-name`}>Package name</Label>
        <Input id={`${id}-name`} value={item.name} maxLength={80} required pattern=".*\S.*" onChange={(event) => patch({ name: event.target.value })} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor={`${id}-price`}>Starting price (Rp)</Label>
          <Input id={`${id}-price`} type="number" inputMode="numeric" min={1} max={MAX_PRICE} step={1} required value={item.price || ''} placeholder="150000" onChange={(event) => patch({ price: Number(event.target.value) })} />
          <p className="text-xs text-muted-foreground">
            <span>Numbers only, without dots.</span>
            {item.price > 0 && <span className="font-semibold text-foreground"> {formatPrice(item.price).id}</span>}
          </p>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={`${id}-unit`}>Price unit (optional)</Label>
          <Input id={`${id}-unit`} value={item.unit} maxLength={40} placeholder="e.g. per slide" onChange={(event) => patch({ unit: event.target.value })} />
        </div>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor={`${id}-text`}>Short description</Label>
        <Textarea id={`${id}-text`} value={item.text} maxLength={300} rows={2} onChange={(event) => patch({ text: event.target.value })} />
      </div>

      <div className="space-y-2">
        <p className="text-sm font-medium">Timeline, revisions and warranty</p>
        {item.facts.map((fact, index) => (
          <div key={index} className="flex items-center gap-2">
            <Input aria-label={`Detail name ${index + 1}`} placeholder="e.g. Timeline" value={fact.label} maxLength={40} required pattern=".*\S.*" onChange={(event) => setFact(index, { label: event.target.value })} />
            <Input aria-label={`Detail value ${index + 1}`} placeholder="e.g. 1–3 days" value={fact.value} maxLength={60} required pattern=".*\S.*" onChange={(event) => setFact(index, { value: event.target.value })} />
            <Button type="button" variant="ghost" size="icon" className="shrink-0" title="Delete" aria-label={`Delete detail ${index + 1}`} onClick={() => patch({ facts: item.facts.filter((_, position) => position !== index) })}>
              <X className="size-4" />
            </Button>
          </div>
        ))}
        <Button type="button" variant="outline" size="sm" onClick={() => patch({ facts: [...item.facts, emptyFact] })}>
          <Plus className="size-4" />
          Add detail
        </Button>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor={`${id}-examples`}>Checklist</Label>
        <Textarea id={`${id}-examples`} value={item.examples.join('\n')} maxLength={1000} rows={3} onChange={(event) => patch({ examples: toLines(event.target.value) })} />
        <p className="text-xs text-muted-foreground">One point per line.</p>
      </div>

      <details>
        <summary className="cursor-pointer text-sm text-muted-foreground hover:text-foreground">English version (optional)</summary>
        <div className="mt-3 space-y-3">
          <p className="text-xs text-muted-foreground">Empty fields show the Indonesian text. If you change a text above, change it here too.</p>
          <Input aria-label="Package name (English)" placeholder="Package name (English)" value={item.name_en} maxLength={80} onChange={(event) => patch({ name_en: event.target.value })} />
          <Input aria-label="Price unit (English)" placeholder="Price unit (English)" value={item.unit_en} maxLength={40} onChange={(event) => patch({ unit_en: event.target.value })} />
          <Textarea aria-label="Short description (English)" placeholder="Short description (English)" value={item.text_en} maxLength={300} rows={2} onChange={(event) => patch({ text_en: event.target.value })} />
          {item.facts.map((fact, index) => (
            <div key={index} className="flex gap-2">
              <Input aria-label={`Detail name ${index + 1} (English)`} placeholder={fact.label} value={fact.label_en} maxLength={40} onChange={(event) => setFact(index, { label_en: event.target.value })} />
              <Input aria-label={`Detail value ${index + 1} (English)`} placeholder={fact.value} value={fact.value_en} maxLength={60} onChange={(event) => setFact(index, { value_en: event.target.value })} />
            </div>
          ))}
          <Textarea aria-label="Checklist (English)" placeholder="Checklist (English)" value={item.examples_en.join('\n')} maxLength={1000} rows={3} onChange={(event) => patch({ examples_en: toLines(event.target.value) })} />
        </div>
      </details>
    </>
  );
}
