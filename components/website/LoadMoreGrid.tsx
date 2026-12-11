'use client';

import { Children, useState, type CSSProperties, type ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useLang } from '@/components/website/i18n';

const PAGE_SIZE = 6;

/**
 * Shows the first six children, then six more per click. Newly shown cards fade up in sequence.
 * Give it a `key` that changes with any filter so the count starts over; `initial` opens enough pages to show that many.
 */
export default function LoadMoreGrid({ children, className, initial = PAGE_SIZE }: { children: ReactNode; className: string; initial?: number }) {
  const { t } = useLang();
  const items = Children.toArray(children);
  const [visible, setVisible] = useState(Math.max(PAGE_SIZE, Math.ceil(initial / PAGE_SIZE) * PAGE_SIZE));
  const remaining = items.length - visible;

  return (
    <>
      <div className={className}>
        {items.slice(0, visible).map((item, index) => (
          <div
            key={index}
            className={index >= PAGE_SIZE ? 'enter h-full' : 'h-full'}
            style={index >= PAGE_SIZE ? ({ '--enter-delay': `${(index % PAGE_SIZE) * 0.06}s` } as CSSProperties) : undefined}
          >
            {item}
          </div>
        ))}
      </div>
      {remaining > 0 && (
        <div className="mt-10 flex justify-center">
          <Button variant="outline" onClick={() => setVisible((count) => count + PAGE_SIZE)} className="h-12 rounded-full bg-transparent px-6 text-[15px] font-semibold">
            {t('Lihat selengkapnya', 'Show more')}
            <span className="text-muted-foreground">({Math.min(remaining, PAGE_SIZE)})</span>
            <ChevronDown className="size-4" />
          </Button>
        </div>
      )}
    </>
  );
}
