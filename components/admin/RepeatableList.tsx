'use client';

import type { ReactNode } from 'react';
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface RepeatableListProps<Item> {
  items: Item[];
  onChange: (items: Item[]) => void;
  /** A new, empty item. */
  empty: Item;
  addLabel: string;
  /** Names each group for screen readers, followed by its number. */
  itemLabel: string;
  children: (item: Item, index: number, patch: (change: Partial<Item>) => void) => ReactNode;
}

/** Numbered groups of fields that can be added, moved and removed. */
export default function RepeatableList<Item>({ items, onChange, empty, addLabel, itemLabel, children }: RepeatableListProps<Item>) {
  const move = (index: number, target: number) => {
    const next = [...items];
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  };

  return (
    <div className="space-y-3">
      {items.map((item, index) => {
        const number = index + 1;
        return (
          <fieldset key={index} className="space-y-3 rounded-lg border border-border p-4">
            <legend className="sr-only">{`${itemLabel} ${number}`}</legend>
            <div className="flex items-center justify-between">
              <span className="font-mono text-sm text-muted-foreground">{String(number).padStart(2, '0')}</span>
              <div className="flex gap-1">
                <Button type="button" variant="ghost" size="icon" title="Naikkan" aria-label={`Pindahkan poin ${number} ke atas`} disabled={index === 0} onClick={() => move(index, index - 1)}>
                  <ArrowUp className="size-4" />
                </Button>
                <Button type="button" variant="ghost" size="icon" title="Turunkan" aria-label={`Pindahkan poin ${number} ke bawah`} disabled={index === items.length - 1} onClick={() => move(index, index + 1)}>
                  <ArrowDown className="size-4" />
                </Button>
                <Button type="button" variant="ghost" size="icon" title="Hapus" aria-label={`Hapus poin ${number}`} className="text-destructive hover:text-destructive" onClick={() => onChange(items.filter((_, position) => position !== index))}>
                  <Trash2 className="size-4" />
                </Button>
              </div>
            </div>
            {children(item, index, (change) => onChange(items.map((current, position) => (position === index ? { ...current, ...change } : current))))}
          </fieldset>
        );
      })}
      <Button type="button" variant="outline" className="w-full" onClick={() => onChange([...items, empty])}>
        <Plus className="size-4" />
        {addLabel}
      </Button>
    </div>
  );
}
