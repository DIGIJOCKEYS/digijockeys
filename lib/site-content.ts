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
      text: 'Tergantung layanannya. CV sekitar 1–2 hari, PPT dan desain 1–3 hari, olah data 2–4 hari, dan website mulai 1–3 hari sampai 1 bulan sesuai kebutuhannya.',
      text_en: 'It depends on the service. A CV takes about 1–2 days, slides and design 1–3 days, data analysis 2–4 days, and a website from 1–3 days up to 1 month depending on what you need.',
    },
  ],
  privacy: [
    {
      title: 'Data yang kami terima',
      title_en: 'Data we receive',
      text: 'Dari WhatsApp, Instagram, dan email: nama, nomor atau alamat kontak, isi percakapan, dan file yang Anda kirim.\n\nDari pesanan: nama, nomor WhatsApp, layanan, harga, tanggal, dan catatan pembayaran untuk invoice.\n\nDari form ulasan: nama, layanan yang dipilih, penilaian, isi, dan tanggal ulasan.\n\nDari website dan halaman Link: data teknis yang dijelaskan di bawah.',
      text_en: 'From WhatsApp, Instagram and email: your name, number or address, the conversation and the files you send.\n\nFrom orders: name, WhatsApp number, service, price, dates and payment notes for the invoice.\n\nFrom the review form: name, chosen service, rating, text and date.\n\nFrom the website and the Links page: the technical data described below.',
    },
    {
      title: 'Tujuan penggunaan',
      title_en: 'What we use it for',
      text: 'Data dipakai untuk menjawab pertanyaan, mengerjakan pesanan, membuat invoice, mengingatkan jatuh tempo, menampilkan ulasan, dan mengetahui link mana yang dipakai. Kami tidak menjual data Anda.',
      text_en: 'We use data to answer questions, complete orders, make invoices, keep track of due dates, show reviews and see which links are used. We do not sell your data.',
    },
    {
      title: 'File dan naskah klien',
      title_en: 'Client files and manuscripts',
      text: 'Data, naskah, dan file yang Anda kirim kami jaga kerahasiaannya dan hanya dipakai untuk pesanan Anda.\n\nFile tersebut kami hapus setelah pekerjaan selesai dan masa revisi atau garansinya berakhir. Simpan salinan hasil akhirnya, karena setelah itu kami tidak bisa mengirimkannya lagi.',
      text_en: 'We keep the data, manuscripts and files you send confidential and only use them for your order.\n\nWe delete them once the job is finished and its revision or warranty period has ended. Keep a copy of the final result, because we cannot send it again after that.',
    },
    {
      title: 'Lama penyimpanan',
      title_en: 'How long we keep it',
      text: 'File klien disimpan sampai masa revisi atau garansi selesai. Catatan pesanan dan invoice disimpan selama dibutuhkan untuk pembukuan. Ulasan disimpan sampai dihapus atau Anda minta dihapus. Statistik halaman Link disimpan sampai kami hapus dan tidak memuat nama Anda.',
      text_en: 'Client files are kept until the revision or warranty period ends. Order records and invoices are kept as long as bookkeeping needs them. Reviews are kept until they are removed or you ask us to. Links page statistics are kept until we delete them and do not contain your name.',
    },
    {
      title: 'Siapa yang memiliki akses',
      title_en: 'Who has access',
      text: 'Hanya DigiJockeys yang mengerjakan pesanan Anda. Halaman admin dilindungi login. Invoice dibuka lewat link khusus, jadi bagikan link itu hanya kepada orang yang Anda percaya.',
      text_en: 'Only DigiJockeys, to work on your order. The admin pages are protected by a login. An invoice opens through its own link, so only share that link with people you trust.',
    },
    {
      title: 'Layanan pihak ketiga',
      title_en: 'Third-party services',
      text: 'Website ini berjalan di Vercel, dan datanya disimpan di Supabase. Keduanya dapat memproses data teknis seperti alamat IP supaya website berjalan.\n\nKami memakai layanan Google untuk email dan pengingat jatuh tempo di Google Calendar, yang dapat memuat nama klien dan sisa tagihan. Percakapan lewat WhatsApp, Instagram, dan email juga mengikuti kebijakan privasi layanan tersebut.',
      text_en: 'This website runs on Vercel and its data is stored in Supabase. Both may process technical data such as IP addresses to keep the website running.\n\nWe use Google services for email and for due date reminders in Google Calendar, which may contain a client name and the amount still due. Chats on WhatsApp, Instagram and email also follow the privacy policies of those services.',
    },
    {
      title: 'Statistik halaman Link',
      title_en: 'Links page statistics',
      text: 'Di halaman Link, kami mencatat kunjungan dan link yang diklik, waktunya, jenis perangkat (HP, tablet, atau komputer), alamat situs asal, dan kode acak untuk satu tab browser.\n\nNama, kontak, dan alamat IP Anda tidak disimpan di statistik ini. Kode acaknya hanya untuk menghitung jumlah pengunjung dan hilang saat tab ditutup.',
      text_en: 'On the Links page we record visits and clicked links, the time, the device type (phone, tablet or computer), the address of the site you came from, and a random code for one browser tab.\n\nYour name, contact details and IP address are not stored in these statistics. The random code only counts visitors and disappears from your browser when you close the tab.',
    },
    {
      title: 'Cookie dan penyimpanan di browser',
      title_en: 'Cookies and browser storage',
      text: 'Website ini menyimpan pilihan bahasa dan tema di browser Anda (local storage), serta kode acak halaman Link (session storage). Cookie login hanya dipakai di halaman admin. Kami tidak memakai cookie iklan.',
      text_en: 'This website stores your language and theme choice in your browser (local storage), and the random code of the Links page (session storage). Login cookies are only used on the admin pages. We do not use advertising cookies.',
    },
    {
      title: 'Portofolio dan ulasan',
      title_en: 'Portfolio and reviews',
      text: 'Contoh proyek di website memakai data simulasi atau data yang sudah disamarkan. Ulasan tampil setelah kami baca. Kalau Anda tidak ingin pekerjaan atau ulasan Anda ditampilkan, beri tahu kami.',
      text_en: 'Example projects on this website use simulated or masked data. Reviews appear after we read them. If you do not want your job or review shown, let us know.',
    },
    {
      title: 'Hak Anda',
      title_en: 'Your rights',
      text: 'Anda bisa meminta salinan data Anda, memperbaikinya, atau meminta dihapus. Kirim permintaan lewat WhatsApp atau email di bawah, dan sebutkan nama serta layanan yang pernah Anda pesan. Kami dapat memastikan dulu bahwa permintaan itu benar dari Anda.',
      text_en: 'You can ask for a copy of your data, have it corrected or have it deleted. Send your request by WhatsApp or email below, with your name and the service you ordered. We may first check that the request really comes from you.',
    },
  ],
  terms: [
    {
      title: 'Pemesanan',
      title_en: 'Orders',
      text: 'Anda menyampaikan kebutuhan lewat WhatsApp, lalu isi pekerjaan, harga, dan waktunya kita sepakati. Harga di website adalah harga mulai, bukan harga akhir.\n\nPekerjaan dianggap dimulai setelah DP dan bahan yang dibutuhkan kami terima.',
      text_en: 'You tell us what you need on WhatsApp, then we agree on the work, price and timeline. Prices on this website are starting prices, not final prices.\n\nWork counts as started once we have received the deposit and the material we need.',
    },
    {
      title: 'Pembayaran',
      title_en: 'Payment',
      text: 'DP 50% dibayar sebelum pengerjaan dimulai, dan 50% sisanya setelah pekerjaan selesai. Biaya pihak ketiga seperti domain, hosting, atau cetak dibayar terpisah.',
      text_en: 'A 50% deposit is paid before work starts, and the remaining 50% when the work is finished. Third-party costs such as a domain, hosting or printing are paid separately.',
    },
    {
      title: 'Pembatalan',
      title_en: 'Cancellation',
      text: 'Kalau Anda membatalkan pesanan setelah membayar DP, termasuk saat pekerjaan sudah berjalan, DP 50% hangus. Uangnya tidak dikembalikan, baik tunai maupun dalam bentuk cashback.',
      text_en: 'If you cancel an order after paying the deposit, also while work is under way, the 50% deposit is forfeited. It is not refunded, either in cash or as cashback.',
    },
    {
      title: 'Waktu pengerjaan dan keterlambatan',
      title_en: 'Timeline and delays',
      text: 'Waktu pengerjaan adalah estimasi sejak pekerjaan dimulai. Kalau bahan atau jawaban dari Anda terlambat, brief berubah, atau akses seperti domain dan hosting belum tersedia, jadwalnya mundur dan kami sesuaikan bersama Anda.',
      text_en: 'The timeline is an estimate from the moment work starts. If your material or answers arrive late, the brief changes, or access such as the domain and hosting is not ready, the schedule moves and we adjust it with you.',
    },
    {
      title: 'Revisi',
      title_en: 'Revisions',
      text: 'Revisi adalah perubahan terhadap hasil yang masih mengikuti brief awal. Revisi gratis sesuai masa yang tertulis di halaman harga setiap layanan.\n\nPerubahan arah, tambahan halaman, tambahan fitur, atau materi baru dihitung sebagai pekerjaan tambahan.',
      text_en: 'A revision is a change to the result that still follows the first brief. Revisions are free within the period listed on the price page of each service.\n\nA change of direction, extra pages, extra features or new material counts as additional work.',
    },
    {
      title: 'Biaya tambahan',
      title_en: 'Extra costs',
      text: 'Pekerjaan tambahan dihitung terpisah. Biaya dan waktunya kami sampaikan dulu, dan baru kami kerjakan setelah Anda setuju.',
      text_en: 'Additional work is charged separately. We tell you the cost and time first, and only start after you agree.',
    },
    {
      title: 'Garansi bug',
      title_en: 'Bug warranty',
      text: 'Website bergaransi sejak diserahkan: 14 hari untuk Landing page dan Website usaha, dan 1 bulan untuk Website dengan sistem.\n\nGaransi hanya mencakup bug teknis dari fitur yang sudah disepakati. Garansi tidak mencakup perubahan brief, konten baru, kerusakan akibat pihak ketiga, atau perubahan pada hosting dan domain Anda.',
      text_en: 'Websites are covered from the day they are handed over: 14 days for a Landing page and a Business website, and 1 month for a Website with a system.\n\nThe warranty only covers technical bugs in the agreed features. It does not cover brief changes, new content, damage caused by third parties, or changes to your hosting and domain.',
    },
    {
      title: 'Hak penggunaan hasil',
      title_en: 'Right to use the result',
      text: 'Setelah pelunasan, Anda boleh memakai hasil akhirnya untuk keperluan Anda. Font, foto, plugin, dan layanan pihak ketiga tetap mengikuti lisensi masing-masing.',
      text_en: 'After full payment you may use the final result for your own purposes. Fonts, photos, plugins and third-party services keep their own licences.',
    },
    {
      title: 'Portofolio',
      title_en: 'Portfolio',
      text: 'Kami boleh menampilkan hasil pekerjaan di portofolio dengan data yang disamarkan. Kalau Anda tidak ingin pekerjaan Anda ditampilkan, sampaikan kapan saja dan kami tidak menampilkannya. Naskah dan data penelitian tidak kami tampilkan.',
      text_en: 'We may show finished work in our portfolio with masked data. If you do not want your work shown, tell us at any time and we will not show it. We never show manuscripts or research data.',
    },
    {
      title: 'Kerahasiaan dan cadangan file',
      title_en: 'Confidentiality and file backups',
      text: 'Data dan naskah Anda kami jaga kerahasiaannya, lalu kami hapus setelah pekerjaan serta masa revisi atau garansinya selesai. Simpan cadangan file asli dan hasil akhirnya, karena kami tidak menyimpannya setelah itu. Penjelasan lengkapnya ada di halaman Kebijakan privasi.',
      text_en: 'We keep your data and manuscripts confidential and delete them once the job and its revision or warranty period are over. Keep a backup of your original files and the final result, because we do not store them after that. The Privacy policy page explains this in full.',
    },
    {
      title: 'Bahan dari Anda',
      title_en: 'Material you provide',
      text: 'Anda bertanggung jawab atas teks, foto, logo, dan data yang Anda kirim. Pastikan isinya benar dan boleh Anda gunakan.',
      text_en: 'You are responsible for the text, photos, logos and data you send. Make sure they are correct and that you are allowed to use them.',
    },
    {
      title: 'Layanan akademik',
      title_en: 'Academic services',
      text: 'Layanan akademik berfokus pada pendampingan, penjelasan metode, dan bantuan analisis. Skripsi tetap Anda tulis sendiri, Anda bertanggung jawab memahami dan menyampaikan hasilnya, dan aturan kampus Anda tetap berlaku.',
      text_en: 'Academic services focus on guidance, explaining methods and helping with analysis. You write the thesis yourself, you are responsible for understanding and presenting the results, and your campus rules still apply.',
    },
  ],
};
