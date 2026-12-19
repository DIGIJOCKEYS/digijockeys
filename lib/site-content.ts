/** One titled text: a question and its answer, a section of a legal page, or a project feature. Empty English falls back to Indonesian. */
export type ContentItem = { title: string; title_en: string; text: string; text_en: string };
export type ContentKey = 'faq' | 'privacy' | 'terms';

export const emptyItem: ContentItem = { title: '', title_en: '', text: '', text_en: '' };

const toText = (value: unknown) => (typeof value === 'string' ? value.trim() : '');

/** Reads items from a jsonb column; anything without an Indonesian title and text is dropped. */
export function parseItems(value: unknown): ContentItem[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => ({ title: toText(item?.title), title_en: toText(item?.title_en), text: toText(item?.text), text_en: toText(item?.text_en) }))
    .filter((item) => item.title && item.text);
}

/** A blank line starts a new paragraph. */
export const paragraphs = (text: string) => text.split(/\n\s*\n/).map((part) => part.trim()).filter(Boolean);

/** When the built-in texts below last changed; shown until the page is saved in the admin. */
export const defaultContentDate = '2026-12-20T00:00:00Z';

// Shown until the page is saved in /admin/pages. Keep the privacy text in step with the code: TestimonialForm.tsx (reviews) and lib/analytics.ts (link page statistics).
export const defaultContent: Record<ContentKey, ContentItem[]> = {
  faq: [
    {
      title: 'Bagaimana cara memesan?',
      title_en: 'How do I place an order?',
      text: 'Ceritakan kebutuhan Anda lewat WhatsApp. Kami bahas isi pekerjaan, harga, dan waktunya. Pengerjaan dimulai setelah Anda setuju dan membayar DP.',
      text_en: 'Tell us what you need on WhatsApp. We discuss the work, the price and the timeline. Work starts once you agree and pay the deposit.',
    },
    {
      title: 'Bagaimana pembayarannya?',
      title_en: 'How does payment work?',
      text: 'DP 50% di awal, lalu sisanya 50% setelah pekerjaan selesai.',
      text_en: 'A 50% deposit at the start, then the remaining 50% when the work is finished.',
    },
    {
      title: 'Apakah DP bisa kembali kalau saya membatalkan pesanan?',
      title_en: 'Do I get the deposit back if I cancel?',
      text: 'Tidak. Kalau Anda membatalkan pesanan, DP 50% hangus dan tidak dikembalikan. Pastikan isi pekerjaan, harga, dan waktunya sudah sesuai sebelum membayar DP.',
      text_en: 'No. If you cancel the order, the 50% deposit is forfeited and not refunded. Make sure the work, price and timeline are right before you pay it.',
    },
    {
      title: 'Apakah harganya bisa berubah?',
      title_en: 'Can the price change?',
      text: 'Harga di website adalah harga mulai. Harga akhir disepakati sebelum pengerjaan. Kalau ada tambahan di luar kesepakatan, biayanya kami sampaikan dulu sebelum dikerjakan.',
      text_en: 'Prices on this website are starting prices. The final price is agreed before work starts. If you add something outside the agreement, we tell you the cost first.',
    },
    {
      title: 'Apakah revisinya gratis?',
      title_en: 'Are revisions free?',
      text: 'Ya, selama masih sesuai kesepakatan awal. Ketentuannya berbeda untuk setiap layanan dan tertulis di halaman harga masing-masing.',
      text_en: 'Yes, as long as they stay within the first agreement. The terms differ per service and are listed on each price page.',
    },
    {
      title: 'Apakah data dan naskah saya aman?',
      title_en: 'Is my data and manuscript safe?',
      text: 'Kami menjaga kerahasiaan data dan naskah Anda, lalu menghapusnya setelah pekerjaan dan masa revisi atau garansinya selesai.',
      text_en: 'We keep your data and manuscript confidential, then delete them once the job and its revision or warranty period are over.',
    },
    {
      title: 'Berapa lama pengerjaannya?',
      title_en: 'How long does it take?',
      text: 'Tergantung layanannya. CV sekitar 1–2 hari, PPT dan desain 1–3 hari, olah data 2–4 hari, dan website mulai 1–3 hari sampai 1,5 bulan sesuai kebutuhannya.',
      text_en: 'It depends on the service. A CV takes about 1–2 days, slides and design 1–3 days, data analysis 2–4 days, and a website from 1–3 days up to 1.5 months depending on what you need.',
    },
  ],
  privacy: [
    {
      title: 'Data dan naskah klien',
      title_en: 'Client data and manuscripts',
      text: 'Data, naskah, dan file yang Anda kirim untuk pengerjaan kami jaga kerahasiaannya. Semuanya hanya dipakai untuk mengerjakan pesanan Anda.\n\nFile tersebut kami hapus setelah pekerjaan selesai dan masa revisi atau garansinya berakhir. Simpan salinan hasil akhirnya, karena setelah itu kami tidak bisa mengirimkannya lagi.',
      text_en: 'We keep the data, manuscripts and files you send for a job confidential. They are only used to complete your order.\n\nWe delete those files once the job is finished and its revision or warranty period has ended. Keep a copy of the final result, because we cannot send it again after that.',
    },
    {
      title: 'Portofolio dan bukti pengerjaan',
      title_en: 'Portfolio and proof of work',
      text: 'Website ini menampilkan contoh proyek dan bukti pengerjaan. Kalau Anda tidak ingin pekerjaan Anda ditampilkan, atau ingin yang sudah tampil dihapus, beri tahu kami.',
      text_en: 'This website shows example projects and proof of work. If you do not want your job shown, or want something already shown removed, let us know.',
    },
    {
      title: 'Ulasan',
      title_en: 'Reviews',
      text: 'Saat Anda mengirim ulasan, kami menyimpan nama, layanan yang dipilih, penilaian, dan isi ulasannya. Ulasan tampil di website setelah kami baca. Anda bisa meminta ulasan Anda dihapus.',
      text_en: 'When you send a review, we store the name, the chosen service, the rating and the text. The review appears on the website after we read it. You can ask us to remove it.',
    },
    {
      title: 'Statistik halaman Link',
      title_en: 'Links page statistics',
      text: 'Di halaman Link, kami mencatat kunjungan dan link yang diklik, waktunya, jenis perangkat, alamat situs asal, dan kode acak untuk satu tab browser. Kami tidak mencatat nama atau kontak Anda.',
      text_en: 'On the Links page we record visits and clicked links, the time, the device type, the address of the site you came from, and a random code for one browser tab. We do not record your name or contact details.',
    },
    {
      title: 'Penyimpanan di browser Anda',
      title_en: 'Storage in your browser',
      text: 'Website ini menyimpan pilihan bahasa dan tema di browser Anda. Kami tidak memakai cookie iklan.',
      text_en: 'This website stores your language and theme choice in your browser. We do not use advertising cookies.',
    },
    {
      title: 'Layanan pihak ketiga',
      title_en: 'Third-party services',
      text: 'Website ini berjalan di Vercel, dan datanya disimpan di Supabase. Keduanya dapat memproses data teknis seperti alamat IP supaya website berjalan. Percakapan lewat WhatsApp, Instagram, dan email mengikuti kebijakan privasi layanan tersebut.\n\nKami tidak menjual data Anda.',
      text_en: 'This website runs on Vercel and its data is stored in Supabase. Both may process technical data such as IP addresses to keep the website running. Chats on WhatsApp, Instagram and email follow the privacy policies of those services.\n\nWe do not sell your data.',
    },
    {
      title: 'Hak Anda',
      title_en: 'Your rights',
      text: 'Anda bisa bertanya data apa yang kami simpan tentang Anda, lalu meminta agar diperbaiki atau dihapus.',
      text_en: 'You can ask what data we hold about you, and ask us to correct or delete it.',
    },
  ],
  terms: [
    {
      title: 'Pemesanan',
      title_en: 'Orders',
      text: 'Isi pekerjaan, harga, dan waktu pengerjaan disepakati lewat WhatsApp sebelum dimulai. Harga di website adalah harga mulai, bukan harga akhir.',
      text_en: 'The work, price and timeline are agreed on WhatsApp before we start. Prices on this website are starting prices, not final prices.',
    },
    {
      title: 'Pembayaran',
      title_en: 'Payment',
      text: 'Pembayaran dilakukan dua kali: DP 50% sebelum pengerjaan dimulai, dan 50% sisanya setelah pekerjaan selesai.',
      text_en: 'Payment is made in two parts: a 50% deposit before work starts, and the remaining 50% when the work is finished.',
    },
    {
      title: 'Pembatalan',
      title_en: 'Cancellation',
      text: 'Kalau Anda membatalkan pesanan setelah membayar DP, DP 50% hangus. Uangnya tidak dikembalikan, baik tunai maupun dalam bentuk cashback.',
      text_en: 'If you cancel an order after paying the deposit, the 50% deposit is forfeited. It is not refunded, either in cash or as cashback.',
    },
    {
      title: 'Waktu pengerjaan',
      title_en: 'Timeline',
      text: 'Waktu pengerjaan dihitung setelah DP dan bahan yang dibutuhkan kami terima. Kalau bahan terlambat atau permintaan berubah, jadwalnya kami sesuaikan bersama Anda.',
      text_en: 'The timeline starts once we have the deposit and the material we need. If material arrives late or the request changes, we adjust the schedule with you.',
    },
    {
      title: 'Revisi dan tambahan',
      title_en: 'Revisions and additions',
      text: 'Revisi gratis berlaku selama masih sesuai kesepakatan awal, dengan ketentuan yang tertulis di halaman harga setiap layanan. Pekerjaan di luar kesepakatan dihitung terpisah, dan biayanya kami sampaikan sebelum dikerjakan.',
      text_en: 'Free revisions apply as long as they stay within the first agreement, under the terms on each price page. Work outside the agreement is charged separately, and we tell you the cost before starting.',
    },
    {
      title: 'Bahan dari Anda',
      title_en: 'Material you provide',
      text: 'Pastikan teks, foto, logo, dan data yang Anda kirim benar dan boleh Anda gunakan.',
      text_en: 'Make sure the text, photos, logos and data you send are correct and that you are allowed to use them.',
    },
    {
      title: 'Layanan akademik',
      title_en: 'Academic services',
      text: 'Kami mendampingi, mengolah data, dan menjelaskan hasilnya. Penulisan skripsi tetap dikerjakan oleh Anda, dan aturan kampus Anda tetap berlaku.',
      text_en: 'We guide you, process your data and explain the results. You write the thesis yourself, and your campus rules still apply.',
    },
    {
      title: 'Kerahasiaan',
      title_en: 'Confidentiality',
      text: 'Data dan naskah Anda kami jaga kerahasiaannya dan kami hapus setelah pekerjaan serta masa revisi atau garansinya selesai. Penjelasan lengkapnya ada di halaman Kebijakan privasi.',
      text_en: 'We keep your data and manuscripts confidential and delete them once the job and its revision or warranty period are over. The Privacy policy page explains this in full.',
    },
  ],
};
