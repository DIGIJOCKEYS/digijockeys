import { Plus } from 'lucide-react';
import { SectionHeading } from '@/components/website/sections/ContentSections';
import { T } from '@/components/website/i18n';
import { getSiteContent } from '@/lib/supabase/public-data';

/** Questions and answers. Native <details>, so it works with the keyboard and without JavaScript. Edited in /admin/pages. */
export default async function Faq() {
  const { items } = await getSiteContent('faq');
  return (
    <section id="faq" aria-labelledby="faq-title" className="scroll-mt-20 border-t border-border py-14 sm:py-20">
      <div className="container-site grid items-start gap-8 lg:grid-cols-[1fr_1.6fr]">
        <SectionHeading id="faq-title" title={<T en="Frequently asked questions">Pertanyaan yang sering diajukan</T>} />
        <div className="border-t border-border">
          {items.map((item, index) => (
            <details key={index} className="group border-b border-border">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-4 text-base sm:py-5 sm:text-lg font-semibold tracking-tight text-foreground [&::-webkit-details-marker]:hidden">
                <T en={item.title_en || item.title}>{item.title}</T>
                <Plus className="size-5 shrink-0 text-brand-accent transition-transform duration-300 group-open:rotate-45" aria-hidden="true" />
              </summary>
              <p className="max-w-[54ch] whitespace-pre-line pb-6 pr-10 text-base leading-relaxed text-muted-foreground">
                <T en={item.text_en || item.text}>{item.text}</T>
              </p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
