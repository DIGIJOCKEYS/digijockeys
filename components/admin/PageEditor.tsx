'use client';

import ContentItemsEditor from '@/components/admin/ContentItemsEditor';
import SiteContentEditor from '@/components/admin/SiteContentEditor';
import { defaultContent, parseItems, type ContentItem } from '@/lib/site-content';

const legal = { description: 'Kontak ditambahkan otomatis di bagian akhir.', titleLabel: 'Judul bagian', textLabel: 'Isi bagian', textHint: 'Kosongkan satu baris untuk memulai paragraf baru.', addLabel: 'Tambah bagian' };
const pages = [
  { key: 'faq', label: 'Tanya jawab (FAQ)', href: '/#faq', description: 'Tampil di beranda dan halaman Layanan.', titleLabel: 'Pertanyaan', textLabel: 'Jawaban', textHint: undefined, addLabel: 'Tambah pertanyaan', defaults: defaultContent.faq },
  { key: 'privacy', label: 'Kebijakan privasi', href: '/kebijakan-privasi', ...legal, defaults: defaultContent.privacy },
  { key: 'terms', label: 'Syarat layanan', href: '/syarat-layanan', ...legal, defaults: defaultContent.terms },
];

const parse = (value: unknown) => {
  const items = parseItems(value);
  return items.length ? items : null;
};
const isEmpty = (items: ContentItem[]) => !items.length;

/** Edit the FAQ, privacy policy and terms. */
export default function PageEditor() {
  return (
    <SiteContentEditor title="Halaman" description="Tanya jawab, kebijakan privasi, dan syarat layanan di website Anda. Perubahan tampil dalam beberapa detik." pages={pages} parse={parse} isEmpty={isEmpty}>
      {(page, items, onChange) => <ContentItemsEditor id={page.key} items={items} onChange={onChange} titleLabel={page.titleLabel} textLabel={page.textLabel} textHint={page.textHint} addLabel={page.addLabel} />}
    </SiteContentEditor>
  );
}
