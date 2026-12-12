'use client';

import ContentItemsEditor from '@/components/admin/ContentItemsEditor';
import SiteContentEditor from '@/components/admin/SiteContentEditor';
import { defaultContent, parseItems, type ContentItem } from '@/lib/site-content';

const legal = { description: 'Contact details are added at the end automatically.', titleLabel: 'Section title', textLabel: 'Section text', textHint: 'Leave an empty line to start a new paragraph.', addLabel: 'Add section' };
const pages = [
  { key: 'faq', label: 'FAQ', href: '/#faq', description: 'Shown on the home page and the services page.', titleLabel: 'Question', textLabel: 'Answer', textHint: undefined, addLabel: 'Add question', defaults: defaultContent.faq },
  { key: 'privacy', label: 'Privacy policy', href: '/kebijakan-privasi', ...legal, defaults: defaultContent.privacy },
  { key: 'terms', label: 'Terms of service', href: '/syarat-layanan', ...legal, defaults: defaultContent.terms },
];

const parse = (value: unknown) => {
  const items = parseItems(value);
  return items.length ? items : null;
};
const isEmpty = (items: ContentItem[]) => !items.length;

/** Edit the FAQ, privacy policy and terms. */
export default function PageEditor() {
  return (
    <SiteContentEditor title="Pages" description="The FAQ, privacy policy and terms on your website. Changes appear there within a few seconds." pages={pages} parse={parse} isEmpty={isEmpty}>
      {(page, items, onChange) => <ContentItemsEditor id={page.key} items={items} onChange={onChange} titleLabel={page.titleLabel} textLabel={page.textLabel} textHint={page.textHint} addLabel={page.addLabel} />}
    </SiteContentEditor>
  );
}
