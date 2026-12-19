import { parseItems, type ContentItem } from '@/lib/site-content';

/** One price card on a service page. Empty English falls back to Indonesian. */
export type ServicePackage = {
  name: string;
  name_en: string;
  text: string;
  text_en: string;
  /** Starting price in rupiah. */
  price: number;
  /** Shown after the price, e.g. "per sesi". */
  unit: string;
  unit_en: string;
  facts: Array<{ label: string; label_en: string; value: string; value_en: string }>;
  examples: string[];
  examples_en: string[];
};

/** What a service page shows about prices: the cards, then short notes under them. */
export type ServicePrices = { packages: ServicePackage[]; notes: ContentItem[] };

export type PackageKey = 'packages-website' | 'packages-thesis' | 'packages-cv' | 'packages-ppt' | 'packages-design';

export const MAX_PRICE = 1_000_000_000;

const toText = (value: unknown) => (typeof value === 'string' ? value.trim() : '');
const toList = (value: unknown) => (Array.isArray(value) ? value.map(toText).filter(Boolean) : []);

/** Reads packages from a jsonb column; anything without a name or a valid price is dropped. */
function parsePackages(value: unknown): ServicePackage[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => ({
      name: toText(item?.name),
      name_en: toText(item?.name_en),
      text: toText(item?.text),
      text_en: toText(item?.text_en),
      price: Number(item?.price),
      unit: toText(item?.unit),
      unit_en: toText(item?.unit_en),
      facts: (Array.isArray(item?.facts) ? (item.facts as Array<Record<string, unknown> | null>) : [])
        .map((fact) => ({ label: toText(fact?.label), label_en: toText(fact?.label_en), value: toText(fact?.value), value_en: toText(fact?.value_en) }))
        .filter((fact) => fact.label && fact.value),
      examples: toList(item?.examples),
      examples_en: toList(item?.examples_en),
    }))
    .filter((item) => item.name && Number.isInteger(item.price) && item.price > 0 && item.price <= MAX_PRICE);
}

const format = (value: number, locale: string) => new Intl.NumberFormat(locale, { maximumFractionDigits: 3 }).format(value);

/** 750000 -> "Rp750 ribu" / "Rp750,000"; 1500000 -> "Rp1,5 juta" / "Rp1.5 million". Amounts that do not shorten exactly are written in full. */
export function formatPrice(price: number) {
  if (price >= 1_000_000 && price % 1_000 === 0) return { id: `Rp${format(price / 1_000_000, 'id-ID')} juta`, en: `Rp${format(price / 1_000_000, 'en-US')} million` };
  const id = price >= 1_000 && price % 1_000 === 0 ? `${format(price / 1_000, 'id-ID')} ribu` : format(price, 'id-ID');
  return { id: `Rp${id}`, en: `Rp${format(price, 'en-US')}` };
}

/** "Mulai Rp10 ribu per slide" for lists of services. Null without packages. */
export function fromPrice(packages: ServicePackage[]) {
  if (!packages.length) return null;
  const { price, unit, unit_en } = packages.reduce((low, item) => (item.price < low.price ? item : low));
  const amount = formatPrice(price);
  return { id: ['Mulai', amount.id, unit].filter(Boolean).join(' '), en: ['From', amount.en, unit_en || unit].filter(Boolean).join(' ') };
}

/** The cheapest package for titles and descriptions: "Rp10 ribu per slide". */
export function startingPrice(packages: ServicePackage[]) {
  const cheapest = packages.reduce((low, item) => (item.price < low.price ? item : low));
  return `${formatPrice(cheapest.price).id}${cheapest.unit ? ` ${cheapest.unit}` : ''}`;
}

const defaultPackages: Record<PackageKey, ServicePackage[]> = {
  'packages-website': [
    {
      name: 'Landing page',
      name_en: 'Landing page',
      text: 'Satu halaman untuk promosi, acara, atau profil singkat.',
      text_en: 'One page for a promotion, an event or a short profile.',
      price: 750000,
      unit: '',
      unit_en: '',
      facts: [
        { label: 'Pengerjaan', label_en: 'Timeline', value: '1–3 hari', value_en: '1–3 days' },
        { label: 'Revisi', label_en: 'Revisions', value: 'Gratis', value_en: 'Free' },
        { label: 'Garansi', label_en: 'Warranty', value: '1 minggu', value_en: '1 week' },
      ],
      examples: ['Promosi produk atau jasa', 'Halaman acara', 'Profil pribadi'],
      examples_en: ['Product or service promotion', 'Event page', 'Personal profile'],
    },
    {
      name: 'Website usaha',
      name_en: 'Business website',
      text: 'Beberapa halaman untuk mengenalkan usaha dan layanan Anda.',
      text_en: 'Several pages that introduce your business and services.',
      price: 1500000,
      unit: '',
      unit_en: '',
      facts: [
        { label: 'Pengerjaan', label_en: 'Timeline', value: '1–2 minggu', value_en: '1–2 weeks' },
        { label: 'Revisi', label_en: 'Revisions', value: 'Gratis', value_en: 'Free' },
        { label: 'Garansi', label_en: 'Warranty', value: '1 minggu', value_en: '1 week' },
      ],
      examples: ['Company profile', 'UMKM', 'Travel'],
      examples_en: ['Company profile', 'Small business', 'Travel'],
    },
    {
      name: 'Website dengan sistem',
      name_en: 'Website with a system',
      text: 'Website dengan login, data, dan halaman admin sesuai alur kerja Anda.',
      text_en: 'A website with logins, data and an admin area built around how you work.',
      price: 3000000,
      unit: '',
      unit_en: '',
      facts: [
        { label: 'Pengerjaan', label_en: 'Timeline', value: '1–1,5 bulan', value_en: '1–1.5 months' },
        { label: 'Revisi', label_en: 'Revisions', value: 'Gratis', value_en: 'Free' },
        { label: 'Garansi', label_en: 'Warranty', value: '1 bulan', value_en: '1 month' },
      ],
      examples: ['Website sekolah', 'Sistem antrean', 'Stok barang'],
      examples_en: ['School website', 'Queue system', 'Stock management'],
    },
  ],
  'packages-thesis': [
    {
      name: 'Bimbingan skripsi',
      name_en: 'Thesis guidance',
      text: 'Sesi tanya jawab untuk bagian skripsi yang sedang Anda kerjakan.',
      text_en: 'A question and answer session on the part of your thesis you are working on.',
      price: 100000,
      unit: 'per sesi',
      unit_en: 'per session',
      facts: [
        { label: 'Durasi', label_en: 'Length', value: '60 menit', value_en: '60 minutes' },
        { label: 'Jadwal', label_en: 'Schedule', value: 'Sesuai kesepakatan', value_en: 'By agreement' },
      ],
      examples: ['Judul dan rumusan masalah', 'Metode penelitian', 'Persiapan sidang'],
      examples_en: ['Title and research questions', 'Research method', 'Defence preparation'],
    },
    {
      name: 'Olah data SPSS atau Excel',
      name_en: 'SPSS or Excel analysis',
      text: 'Untuk data kuesioner dan penelitian kuantitatif.',
      text_en: 'For questionnaire data and quantitative research.',
      price: 200000,
      unit: '',
      unit_en: '',
      facts: [
        { label: 'Pengerjaan', label_en: 'Timeline', value: '2–4 hari', value_en: '2–4 days' },
        { label: 'Revisi', label_en: 'Revisions', value: 'Gratis', value_en: 'Free' },
      ],
      examples: ['Uji validitas dan reliabilitas', 'Uji asumsi klasik', 'Regresi dan uji hipotesis'],
      examples_en: ['Validity and reliability tests', 'Classical assumption tests', 'Regression and hypothesis tests'],
    },
    {
      name: 'Olah data SmartPLS',
      name_en: 'SmartPLS analysis',
      text: 'Untuk model dengan beberapa variabel yang saling berhubungan.',
      text_en: 'For models with several related variables.',
      price: 400000,
      unit: '',
      unit_en: '',
      facts: [
        { label: 'Pengerjaan', label_en: 'Timeline', value: '2–4 hari', value_en: '2–4 days' },
        { label: 'Revisi', label_en: 'Revisions', value: 'Gratis', value_en: 'Free' },
      ],
      examples: ['Outer model', 'Inner model', 'Mediasi dan moderasi'],
      examples_en: ['Outer model', 'Inner model', 'Mediation and moderation'],
    },
  ],
  'packages-cv': [
    {
      name: 'CV ATS',
      name_en: 'ATS CV',
      text: 'CV satu kolom yang rapi dan mudah dibaca sistem rekrutmen.',
      text_en: 'A tidy one-column CV that recruitment systems can read easily.',
      price: 50000,
      unit: '',
      unit_en: '',
      facts: [
        { label: 'Pengerjaan', label_en: 'Timeline', value: '1–2 hari', value_en: '1–2 days' },
        { label: 'Revisi', label_en: 'Revisions', value: 'Gratis 1 minggu', value_en: 'Free for 1 week' },
      ],
      examples: ['Perapian isi dan susunan', 'Kata kunci sesuai posisi', 'File Word dan PDF'],
      examples_en: ['Content and layout clean-up', 'Keywords that match the role', 'Word and PDF files'],
    },
    {
      name: 'CV dan surat lamaran',
      name_en: 'CV and cover letter',
      text: 'Untuk Anda yang siap melamar ke posisi tertentu.',
      text_en: 'For when you are ready to apply for a specific role.',
      price: 75000,
      unit: '',
      unit_en: '',
      facts: [
        { label: 'Pengerjaan', label_en: 'Timeline', value: '1–2 hari', value_en: '1–2 days' },
        { label: 'Revisi', label_en: 'Revisions', value: 'Gratis 1 minggu', value_en: 'Free for 1 week' },
      ],
      examples: ['CV ATS', 'Surat lamaran kerja', 'File Word dan PDF'],
      examples_en: ['ATS CV', 'Cover letter', 'Word and PDF files'],
    },
    {
      name: 'CV, surat, dan portofolio',
      name_en: 'CV, letter and portfolio',
      text: 'Untuk bidang yang perlu menunjukkan hasil kerja, seperti desain atau konten.',
      text_en: 'For fields where you need to show your work, such as design or content.',
      price: 150000,
      unit: '',
      unit_en: '',
      facts: [
        { label: 'Pengerjaan', label_en: 'Timeline', value: '1–2 hari', value_en: '1–2 days' },
        { label: 'Revisi', label_en: 'Revisions', value: 'Gratis 1 minggu', value_en: 'Free for 1 week' },
      ],
      examples: ['CV ATS', 'Surat lamaran kerja', 'Portofolio PDF'],
      examples_en: ['ATS CV', 'Cover letter', 'PDF portfolio'],
    },
  ],
  'packages-ppt': [
    {
      name: 'PPT rapi',
      name_en: 'Tidy slides',
      text: 'Materi Anda kami susun menjadi slide yang bersih dan mudah dibaca.',
      text_en: 'We turn your material into clean slides that are easy to read.',
      price: 10000,
      unit: 'per slide',
      unit_en: 'per slide',
      facts: [
        { label: 'Pengerjaan', label_en: 'Timeline', value: '1–3 hari', value_en: '1–3 days' },
        { label: 'Revisi', label_en: 'Revisions', value: 'Gratis 1 minggu', value_en: 'Free for 1 week' },
      ],
      examples: ['Presentasi kelas', 'Materi seminar atau pelatihan', 'Perapian PPT yang sudah ada'],
      examples_en: ['Class presentations', 'Seminar or training material', 'Cleaning up existing slides'],
    },
    {
      name: 'Paket sempro dan sidang',
      name_en: 'Defence package',
      text: 'Ringkasan naskah Anda dalam satu set slide, hingga 15 slide.',
      text_en: 'Your paper summarised in one slide deck, up to 15 slides.',
      price: 150000,
      unit: '',
      unit_en: '',
      facts: [
        { label: 'Pengerjaan', label_en: 'Timeline', value: '1–3 hari', value_en: '1–3 days' },
        { label: 'Revisi', label_en: 'Revisions', value: 'Gratis 1 minggu', value_en: 'Free for 1 week' },
      ],
      examples: ['Seminar proposal', 'Seminar hasil', 'Sidang skripsi'],
      examples_en: ['Proposal seminar', 'Results seminar', 'Thesis defence'],
    },
    {
      name: 'Presentasi bisnis',
      name_en: 'Business presentation',
      text: 'Desain khusus sesuai warna dan logo usaha Anda.',
      text_en: 'Custom design based on your brand colours and logo.',
      price: 25000,
      unit: 'per slide',
      unit_en: 'per slide',
      facts: [
        { label: 'Pengerjaan', label_en: 'Timeline', value: '1–3 hari', value_en: '1–3 days' },
        { label: 'Revisi', label_en: 'Revisions', value: 'Gratis 1 minggu', value_en: 'Free for 1 week' },
      ],
      examples: ['Company profile', 'Penawaran ke klien', 'Laporan dan grafik'],
      examples_en: ['Company profile', 'Client proposals', 'Reports and charts'],
    },
  ],
  'packages-design': [
    {
      name: 'Feed Instagram',
      name_en: 'Instagram feed',
      text: 'Desain postingan yang seragam dengan warna dan gaya akun Anda.',
      text_en: 'Post designs that match the colours and style of your account.',
      price: 60000,
      unit: 'per desain',
      unit_en: 'per design',
      facts: [
        { label: 'Pengerjaan', label_en: 'Timeline', value: '1–3 hari', value_en: '1–3 days' },
        { label: 'Revisi', label_en: 'Revisions', value: 'Gratis', value_en: 'Free' },
      ],
      examples: ['Promosi produk', 'Konten edukasi', 'Pengumuman acara'],
      examples_en: ['Product promotions', 'Educational content', 'Event announcements'],
    },
    {
      name: 'Banner dan poster',
      name_en: 'Banner and poster',
      text: 'Untuk dicetak atau dibagikan secara online.',
      text_en: 'For printing or sharing online.',
      price: 75000,
      unit: 'per desain',
      unit_en: 'per design',
      facts: [
        { label: 'Pengerjaan', label_en: 'Timeline', value: '1–3 hari', value_en: '1–3 days' },
        { label: 'Revisi', label_en: 'Revisions', value: 'Gratis', value_en: 'Free' },
      ],
      examples: ['Spanduk usaha', 'Poster acara', 'Brosur dan flyer'],
      examples_en: ['Business banners', 'Event posters', 'Brochures and flyers'],
    },
    {
      name: 'Logo',
      name_en: 'Logo',
      text: 'Tanda pengenal untuk usaha, komunitas, atau acara Anda.',
      text_en: 'A mark for your business, community or event.',
      price: 250000,
      unit: '',
      unit_en: '',
      facts: [
        { label: 'Pengerjaan', label_en: 'Timeline', value: '1–3 hari', value_en: '1–3 days' },
        { label: 'Revisi', label_en: 'Revisions', value: 'Gratis', value_en: 'Free' },
      ],
      examples: ['Logo usaha', 'Logo komunitas', 'Logo acara'],
      examples_en: ['Business logos', 'Community logos', 'Event logos'],
    },
  ],
};

const defaultNotes: Record<PackageKey, ContentItem[]> = {
  'packages-website': [
    {
      title: 'Revisi gratis',
      title_en: 'Free revisions',
      text: 'Berlaku selama pengerjaan dan selama masa garansi setelah website selesai.',
      text_en: 'Covered while we work and during the warranty after the website is finished.',
    },
    {
      title: 'Tambah fitur',
      title_en: 'Extra features',
      text: 'Fitur baru di luar kesepakatan awal dihitung terpisah. Biayanya kami sampaikan sebelum dikerjakan.',
      text_en: 'New features outside the first agreement are charged separately. We tell you the cost before starting.',
    },
    {
      title: 'Harga akhir',
      title_en: 'Final price',
      text: 'Harga dan waktu di atas adalah gambaran awal. Rinciannya, termasuk domain dan hosting, dibahas lewat WhatsApp.',
      text_en: 'The prices and times above are a starting point. Details, including domain and hosting, are discussed on WhatsApp.',
    },
  ],
  'packages-thesis': [
    {
      title: 'Revisi olah data gratis',
      title_en: 'Free analysis revisions',
      text: 'Berlaku selama data dan model penelitiannya tidak berubah. Jika berubah, biayanya kami sampaikan sebelum dikerjakan.',
      text_en: 'Covered as long as the data and research model stay the same. If they change, we tell you the cost before starting.',
    },
    {
      title: 'Skripsi tetap karya Anda',
      title_en: 'The thesis stays your own work',
      text: 'Kami mendampingi dan menjelaskan hasil olah data supaya Anda paham dan siap menjawab saat sidang. Penulisannya tetap Anda kerjakan sendiri.',
      text_en: 'We guide you and explain the results so you understand them and can answer at your defence. The writing is still yours.',
    },
    {
      title: 'Harga akhir',
      title_en: 'Final price',
      text: 'Harga dan waktu di atas adalah gambaran awal. Rinciannya menyesuaikan jumlah variabel dan kondisi data, dan dibahas lewat WhatsApp.',
      text_en: 'The prices and times above are a starting point. Details depend on the number of variables and the state of the data, and are discussed on WhatsApp.',
    },
  ],
  'packages-cv': [
    {
      title: 'Apa itu CV ATS?',
      title_en: 'What is an ATS CV?',
      text: 'ATS adalah sistem yang dipakai sebagian perusahaan untuk menyaring lamaran. CV ATS memakai susunan sederhana supaya isinya terbaca sistem dan perekrut.',
      text_en: 'ATS is software some companies use to screen applications. An ATS CV keeps a simple layout so both the system and the recruiter can read it.',
    },
    {
      title: 'Isi sesuai data Anda',
      title_en: 'Based on your real details',
      text: 'Kami merapikan dan memperjelas pengalaman Anda, tanpa menambah data yang tidak benar. Hasil lamaran tetap ditentukan oleh perusahaan.',
      text_en: 'We tidy and clarify your experience without adding anything untrue. The outcome of an application is still up to the company.',
    },
    {
      title: 'Harga akhir',
      title_en: 'Final price',
      text: 'Harga dan waktu di atas adalah gambaran awal. Rinciannya, termasuk versi bahasa Inggris, dibahas lewat WhatsApp.',
      text_en: 'The prices and times above are a starting point. Details, including an English version, are discussed on WhatsApp.',
    },
  ],
  'packages-ppt': [
    {
      title: 'Yang perlu disiapkan',
      title_en: 'What to prepare',
      text: 'Kirim naskah atau poin materinya, jumlah slide, tanggal presentasi, dan pedoman kampus atau logo usaha jika ada.',
      text_en: 'Send your paper or key points, the number of slides, the presentation date, and your campus guidelines or business logo if you have them.',
    },
    {
      title: 'Revisi gratis',
      title_en: 'Free revisions',
      text: 'Berlaku 1 minggu setelah slide selesai, selama materinya tidak berubah. Tambahan slide dihitung terpisah.',
      text_en: 'Covered for 1 week after the slides are finished, as long as the material stays the same. Extra slides are charged separately.',
    },
    {
      title: 'Harga akhir',
      title_en: 'Final price',
      text: 'Harga dan waktu di atas adalah gambaran awal. Rinciannya, termasuk pengerjaan mendesak, dibahas lewat WhatsApp.',
      text_en: 'The prices and times above are a starting point. Details, including urgent work, are discussed on WhatsApp.',
    },
  ],
  'packages-design': [
    {
      title: 'Yang perlu disiapkan',
      title_en: 'What to prepare',
      text: 'Kirim teks yang ingin dimuat, ukuran, foto atau logo jika ada, dan contoh gaya yang Anda suka.',
      text_en: 'Send the text to include, the size, your photos or logo if you have them, and examples of styles you like.',
    },
    {
      title: 'Revisi gratis',
      title_en: 'Free revisions',
      text: 'Berlaku selama konsepnya tidak berubah. Kalau konsep diganti atau desain ditambah, biayanya kami sampaikan sebelum dikerjakan.',
      text_en: 'Covered as long as the concept stays the same. If the concept changes or designs are added, we tell you the cost before starting.',
    },
    {
      title: 'Harga akhir',
      title_en: 'Final price',
      text: 'Harga dan waktu di atas adalah gambaran awal dan belum termasuk biaya cetak. Rinciannya dibahas lewat WhatsApp.',
      text_en: 'The prices and times above are a starting point and do not include printing. Details are discussed on WhatsApp.',
    },
  ],
};

/** Shown until a service's prices are saved in /admin/services/prices. */
export const defaultPrices = (key: PackageKey): ServicePrices => ({ packages: defaultPackages[key], notes: defaultNotes[key] });

/** Reads the saved prices: { packages, notes }, or only the packages as saved before notes could be edited. Null without a valid package. */
export function parsePrices(value: unknown, defaults: ServicePrices): ServicePrices | null {
  const saved = (Array.isArray(value) ? { packages: value } : value) as Partial<Record<keyof ServicePrices, unknown>> | null | undefined;
  const packages = parsePackages(saved?.packages);
  if (!packages.length) return null;
  return { packages, notes: saved?.notes === undefined ? defaults.notes : parseItems(saved.notes) };
}
