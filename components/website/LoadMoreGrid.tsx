'use client';

import { Children, useState, type CSSProperties, type ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useLang } from '@/components/website/i18n';

const PAGE_SIZE = 6;

/**
 * Shows the first six children, then six more per click. Newly shown cards fade up in sequence.
 * `phoneSize` sets a smaller step for phones; CSS does the hiding, so the server HTML fits every screen.
 * Give it a `key` that changes with any filter so the count starts over.
 */
export default function LoadMoreGrid({ children, className, phoneSize = PAGE_SIZE }: { children: ReactNode; className: string; phoneSize?: number }) {
  const { t } = useLang();
  const items = Children.toArray(children);
  const [pages, setPages] = useState(1);
  const visible = pages * PAGE_SIZE;
  const phoneVisible = pages * phoneSize;
  const remaining = items.length - visible;
  const phoneRemaining = items.length - phoneVisible;

  return (
    <>
      <div className={className}>
        {items.slice(0, visible).map((item, index) => (
          <div
            key={index}
            className={`h-full ${index >= PAGE_SIZE ? 'enter' : ''} ${index >= phoneVisible ? 'max-sm:hidden' : ''}`}
            style={index >= PAGE_SIZE ? ({ '--enter-delay': `${(index % PAGE_SIZE) * 0.06}s` } as CSSProperties) : undefined}
          >
            {item}
          </div>
        ))}
      </div>
      {phoneRemaining > 0 && (
        <div className={`mt-10 flex justify-center ${remaining > 0 ? '' : 'sm:hidden'}`}>
          <Button variant="outline" onClick={() => setPages((count) => count + 1)} className="h-12 rounded-full bg-transparent px-6 text-[15px] font-semibold">
            {t('Lihat selengkapnya', 'Show more')}
            <span className="text-muted-foreground sm:hidden">({Math.min(phoneRemaining, phoneSize)})</span>
            <span className="text-muted-foreground max-sm:hidden">({Math.min(remaining, PAGE_SIZE)})</span>
            <ChevronDown className="size-4" />
          </Button>
        </div>
      )}
    </>
  );
}
