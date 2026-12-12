'use client';

import RepeatableList from '@/components/admin/RepeatableList';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { emptyItem, type ContentItem } from '@/lib/site-content';

interface ContentItemsEditorProps {
  /** Prefix for the field ids, unique on the page. */
  id: string;
  items: ContentItem[];
  onChange: (items: ContentItem[]) => void;
  titleLabel?: string;
  textLabel?: string;
  textHint?: string;
  addLabel: string;
}

/** A list of titled texts that can be added, moved and removed. Must sit inside a <form>: it relies on required fields. */
export default function ContentItemsEditor({ id, items, onChange, titleLabel = 'Title', textLabel = 'Description', textHint, addLabel }: ContentItemsEditorProps) {
  return (
    <RepeatableList items={items} onChange={onChange} empty={emptyItem} addLabel={addLabel} itemLabel={titleLabel}>
      {(item, index, patch) => {
        const field = `${id}-${index}`;
        return (
          <>
            <div className="space-y-1.5">
              <Label htmlFor={`${field}-title`}>{titleLabel}</Label>
              {/* pattern: a title of only spaces would be dropped on save. */}
              <Input id={`${field}-title`} value={item.title} maxLength={150} required pattern=".*\S.*" onChange={(event) => patch({ title: event.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor={`${field}-text`}>{textLabel}</Label>
              <Textarea id={`${field}-text`} value={item.text} maxLength={3000} required rows={3} onChange={(event) => patch({ text: event.target.value })} />
              {textHint && <p className="text-xs text-muted-foreground">{textHint}</p>}
            </div>
            <details>
              <summary className="cursor-pointer text-sm text-muted-foreground hover:text-foreground">English version (optional)</summary>
              <div className="mt-3 space-y-3">
                <Input aria-label={`${titleLabel} (English)`} placeholder={`${titleLabel} (English)`} value={item.title_en} maxLength={150} onChange={(event) => patch({ title_en: event.target.value })} />
                <Textarea aria-label={`${textLabel} (English)`} placeholder={`${textLabel} (English)`} value={item.text_en} maxLength={3000} rows={3} onChange={(event) => patch({ text_en: event.target.value })} />
              </div>
            </details>
          </>
        );
      }}
    </RepeatableList>
  );
}
