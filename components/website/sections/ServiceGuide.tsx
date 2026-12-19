import { SectionHeading } from '@/components/website/sections/ContentSections';
import { T } from '@/components/website/i18n';

type Copy = { id: string; en: string };

/** A heading on the left, short titled texts on the right. Extra explanation on a service page. */
export default function ServiceGuide({ id, title, text, items }: { id: string; title: Copy; text: Copy; items: Array<{ title: Copy; text: Copy }> }) {
  return (
    <section aria-labelledby={id} className="border-t border-border py-14 sm:py-20">
      <div className="container-site grid items-start gap-8 lg:grid-cols-[1fr_1.6fr] lg:gap-16">
        <SectionHeading id={id} title={<T en={title.en}>{title.id}</T>} text={<T en={text.en}>{text.id}</T>} />
        <ul className="grid gap-x-10 gap-y-6 sm:gap-y-8 sm:grid-cols-2">
          {items.map((item) => (
            <li key={item.title.id} className="border-t border-border pt-5">
              <h3 className="text-lg font-bold tracking-tight text-foreground"><T en={item.title.en}>{item.title.id}</T></h3>
              <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground"><T en={item.text.en}>{item.text.id}</T></p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
