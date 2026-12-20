'use client';

import { useState } from 'react';
import { Plus } from 'lucide-react';
import { T } from '@/components/website/i18n';
import type { ContentItem } from '@/lib/site-content';

/** Questions that open and close on their own. Closed answers stay in the HTML, so search engines and find-in-page still see them. */
export default function FaqList({ items }: { items: ContentItem[] }) {
  const [open, setOpen] = useState<number[]>([]);
  return (
    <div className="border-t border-border">
      {items.map((item, index) => {
        const shown = open.includes(index);
        return (
          <div key={index} className="border-b border-border">
            <h3>
              <button
                type="button"
                id={`faq-question-${index}`}
                aria-expanded={shown}
                aria-controls={`faq-answer-${index}`}
                onClick={() => setOpen((current) => (shown ? current.filter((value) => value !== index) : [...current, index]))}
                className="group flex w-full items-center justify-between gap-6 py-4 text-left text-base font-semibold tracking-tight text-foreground transition-colors hover:text-brand-accent sm:text-lg"
              >
                <T en={item.title_en || item.title}>{item.title}</T>
                <Plus className={`size-5 shrink-0 text-brand-accent transition-transform duration-300 ${shown ? 'rotate-45' : ''}`} aria-hidden="true" />
              </button>
            </h3>
            <div id={`faq-answer-${index}`} role="region" aria-labelledby={`faq-question-${index}`} hidden={!shown}>
              <p className="max-w-[54ch] whitespace-pre-line pb-5 pr-10 text-base leading-relaxed text-muted-foreground">
                <T en={item.text_en || item.text}>{item.text}</T>
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
