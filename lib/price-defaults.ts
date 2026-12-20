import type { PackageKey, ServicePackage } from './service-packages.ts';
import type { ContentItem } from './site-content.ts';

type Fact = ServicePackage['facts'][number];
const fact = (label: string, value: string, label_en: string, value_en: string): Fact => ({ label, value, label_en, value_en });
const time = (value: string, value_en: string) => fact('Pengerjaan', value, 'Timeline', value_en);
const freeRevisions = fact('Revisi', 'Gratis, tanpa batas jumlah', 'Revisions', 'Free, no limit');
const weekRevisions = fact('Revisi', 'Gratis selama 1 minggu', 'Revisions', 'Free for 1 week');
const domainApart = fact('Domain dan hosting', 'Dibayar terpisah', 'Domain and hosting', 'Paid separately');

// The built-in price cards and notes, shown until a service is saved in /admin/services/prices.
export const defaultPackages: Record<PackageKey, ServicePackage[]> = {
  'packages-website': [
    {
      name: 'Landing page',
      name_en: 'Landing page',
      text: 'Untuk promosi produk atau jasa, halaman acara, dan profil pribadi.',
      text_en: 'For a product or service promotion, an event page or a personal profile.',
      price: 350000,
      unit: '',
      unit_en: '',
      facts: [
        fact('Halaman', '1 halaman', 'Pages', '1 page'),
        time('1–3 hari', '1–3 days'),
        freeRevisions,
        fact('Garansi bug', '14 hari', 'Bug warranty', '14 days'),
        domainApart,
        fact('Tidak termasuk', 'Login dan database', 'Not included', 'Login and database'),
      ],
      examples: ['Desain sesuai warna dan logo Anda', 'Tampil rapi di HP, tablet, dan komputer', 'Tombol WhatsApp', 'Pemasangan ke domain dan SSL'],
      examples_en: ['Design in your colours and logo', 'Works on phones, tablets and computers', 'WhatsApp button', 'Setup on your domain, with SSL'],
    },
    {
      name: 'Website usaha',
      name_en: 'Business website',
      text: 'Untuk UMKM, company profile, dan travel yang butuh beberapa halaman.',
      text_en: 'For small businesses, company profiles and travel agents that need several pages.',
      price: 750000,
      unit: '',
      unit_en: '',
      facts: [
        fact('Halaman', 'Sampai 7 halaman', 'Pages', 'Up to 7 pages'),
        time('1–2 minggu', '1–2 weeks'),
        freeRevisions,
        fact('Garansi bug', '14 hari', 'Bug warranty', '14 days'),
        domainApart,
        fact('Tidak termasuk', 'Login dan database', 'Not included', 'Login and database'),
      ],
      examples: ['Desain sesuai warna dan logo Anda', 'Tampil rapi di HP, tablet, dan komputer', 'Tombol WhatsApp', 'Pemasangan ke domain dan SSL'],
      examples_en: ['Design in your colours and logo', 'Works on phones, tablets and computers', 'WhatsApp button', 'Setup on your domain, with SSL'],
    },
    {
      name: 'Website dengan sistem',
      name_en: 'Website with a system',
      text: 'Untuk sekolah, antrean, stok barang, atau alur kerja lain yang datanya perlu dikelola.',
      text_en: 'For schools, queues, stock or any other work where data has to be managed.',
      price: 1500000,
      unit: '',
      unit_en: '',
      facts: [
        fact('Halaman', 'Sesuai alur kerja Anda', 'Pages', 'Based on how you work'),
        time('1 bulan', '1 month'),
        freeRevisions,
        fact('Garansi bug', '1 bulan', 'Bug warranty', '1 month'),
        domainApart,
        fact('Tidak termasuk', 'Perawatan bulanan', 'Not included', 'Monthly maintenance'),
      ],
      examples: ['Login dan hak akses pengguna', 'Database dan dashboard admin', 'Tampil rapi di HP, tablet, dan komputer', 'Pemasangan ke domain dan SSL'],
      examples_en: ['Login and user access', 'Database and admin dashboard', 'Works on phones, tablets and computers', 'Setup on your domain, with SSL'],
    },
  ],
  'packages-thesis': [
    {
      name: 'Bimbingan skripsi',
      name_en: 'Thesis guidance',
      text: 'Sesi tanya jawab untuk bagian skripsi yang sedang Anda kerjakan.',
      text_en: 'A question and answer session on the part of your thesis you are working on.',
      price: 99000,
      unit: 'per sesi',
      unit_en: 'per session',
      facts: [
        fact('Durasi', '60 menit', 'Length', '60 minutes'),
        fact('Media', 'Google Meet, Zoom, atau WhatsApp', 'Where', 'Google Meet, Zoom or WhatsApp'),
        fact('Jadwal', 'Sesuai kesepakatan', 'Schedule', 'By agreement'),
        fact('File dari Anda', 'Naskah bagian yang dibahas', 'Files from you', 'The part we discuss'),
        fact('Rekaman', 'Boleh', 'Recording', 'Allowed'),
      ],
      examples: ['Judul dan rumusan masalah', 'Metode penelitian', 'Pembahasan hasil', 'Persiapan sidang', 'Rangkuman setelah sesi'],
      examples_en: ['Title and research questions', 'Research method', 'Discussion of results', 'Defence preparation', 'A summary after the session'],
    },
    {
      name: 'Olah data SPSS atau Excel',
      name_en: 'SPSS or Excel analysis',
      text: 'Untuk data kuesioner dan penelitian kuantitatif.',
      text_en: 'For questionnaire data and quantitative research.',
      price: 149000,
      unit: '',
      unit_en: '',
      facts: [
        time('2–4 hari', '2–4 days'),
        freeRevisions,
        fact('Data dari Anda', 'Data mentah dan hipotesis', 'Data from you', 'Raw data and hypotheses'),
        fact('Yang diterima', 'File output dan penjelasannya', 'You receive', 'Output files, explained'),
      ],
      examples: ['Uji validitas dan reliabilitas', 'Uji asumsi klasik', 'Regresi dan uji hipotesis', 'Interpretasi hasil'],
      examples_en: ['Validity and reliability tests', 'Classical assumption tests', 'Regression and hypothesis tests', 'Interpretation of the results'],
    },
    {
      name: 'Olah data SmartPLS',
      name_en: 'SmartPLS analysis',
      text: 'Untuk model dengan beberapa variabel yang saling berhubungan.',
      text_en: 'For models with several related variables.',
      price: 199000,
      unit: '',
      unit_en: '',
      facts: [
        time('2–4 hari', '2–4 days'),
        freeRevisions,
        fact('Data dari Anda', 'Data mentah dan model penelitian', 'Data from you', 'Raw data and research model'),
        fact('Yang diterima', 'File output dan penjelasannya', 'You receive', 'Output files, explained'),
        fact('Konstruk dan indikator', 'Jumlahnya memengaruhi harga', 'Constructs and indicators', 'The number affects the price'),
      ],
      examples: ['Model pengukuran (outer model)', 'Validitas dan reliabilitas', 'Model struktural (inner model)', 'Bootstrapping dan uji hipotesis', 'Mediasi dan moderasi', 'Interpretasi hasil'],
      examples_en: ['Measurement model (outer model)', 'Validity and reliability', 'Structural model (inner model)', 'Bootstrapping and hypothesis tests', 'Mediation and moderation', 'Interpretation of the results'],
    },
  ],
  'packages-cv': [
    {
      name: 'CV ATS',
      name_en: 'ATS CV',
      text: 'Untuk lulusan baru dan profesional yang butuh CV rapi dan mudah dibaca sistem rekrutmen.',
      text_en: 'For graduates and professionals who need a tidy CV that recruitment systems can read.',
      price: 50000,
      unit: '',
      unit_en: '',
      facts: [
        time('1–2 hari', '1–2 days'),
        weekRevisions,
        fact('Format file', 'Word (bisa diedit) dan PDF', 'File format', 'Word (editable) and PDF'),
        fact('Surat lamaran', 'Tidak termasuk', 'Cover letter', 'Not included'),
      ],
      examples: ['Konsultasi posisi yang dilamar', 'Penulisan ulang isi CV', 'Kata kunci sesuai posisi'],
      examples_en: ['Advice on the role you apply for', 'Your CV content rewritten', 'Keywords that match the role'],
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
        time('1–2 hari', '1–2 days'),
        weekRevisions,
        fact('Format file', 'Word (bisa diedit) dan PDF', 'File format', 'Word (editable) and PDF'),
        fact('Surat lamaran', 'Termasuk', 'Cover letter', 'Included'),
      ],
      examples: ['Semua isi paket CV ATS', 'Surat lamaran kerja sesuai posisi'],
      examples_en: ['Everything in the ATS CV package', 'A cover letter for the role'],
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
        time('1–2 hari', '1–2 days'),
        weekRevisions,
        fact('Format file', 'Word dan PDF, portofolio PDF', 'File format', 'Word and PDF, portfolio in PDF'),
        fact('Surat lamaran', 'Termasuk', 'Cover letter', 'Included'),
      ],
      examples: ['Semua isi paket CV ATS', 'Surat lamaran kerja sesuai posisi', 'Portofolio hasil kerja Anda'],
      examples_en: ['Everything in the ATS CV package', 'A cover letter for the role', 'A portfolio of your work'],
    },
  ],
  'packages-ppt': [
    {
      name: 'PPT rapi',
      name_en: 'Tidy slides',
      text: 'Untuk presentasi kelas, materi seminar, dan pelatihan.',
      text_en: 'For class presentations, seminars and training.',
      price: 10000,
      unit: 'per slide',
      unit_en: 'per slide',
      facts: [
        fact('Minimal pesanan', '10 slide', 'Minimum order', '10 slides'),
        time('1–3 hari', '1–3 days'),
        weekRevisions,
        fact('Format file', 'PPTX (bisa diedit) dan PDF', 'File format', 'PPTX (editable) and PDF'),
      ],
      examples: ['Materi Anda ditata per slide', 'Desain bersih dan mudah dibaca', 'Perapian PPT yang sudah ada'],
      examples_en: ['Your material arranged into slides', 'Clean design that is easy to read', 'Cleaning up existing slides'],
    },
    {
      name: 'Paket sempro dan sidang',
      name_en: 'Defence package',
      text: 'Untuk seminar proposal, seminar hasil, dan sidang skripsi.',
      text_en: 'For proposal seminars, results seminars and thesis defences.',
      price: 150000,
      unit: '',
      unit_en: '',
      facts: [
        fact('Jumlah slide', 'Sampai 15 slide', 'Slides', 'Up to 15 slides'),
        time('1–3 hari', '1–3 days'),
        weekRevisions,
        fact('Format file', 'PPTX (bisa diedit) dan PDF', 'File format', 'PPTX (editable) and PDF'),
      ],
      examples: ['Ringkasan isi naskah Anda', 'Tabel dan grafik yang mudah dibaca', 'Mengikuti pedoman kampus'],
      examples_en: ['A summary of your paper', 'Tables and charts that are easy to read', 'Follows your campus guidelines'],
    },
    {
      name: 'Presentasi bisnis',
      name_en: 'Business presentation',
      text: 'Untuk company profile, penawaran ke klien, dan laporan.',
      text_en: 'For company profiles, client proposals and reports.',
      price: 25000,
      unit: 'per slide',
      unit_en: 'per slide',
      facts: [
        time('1–3 hari', '1–3 days'),
        weekRevisions,
        fact('Format file', 'PPTX (bisa diedit) dan PDF', 'File format', 'PPTX (editable) and PDF'),
      ],
      examples: ['Desain khusus sesuai warna dan logo usaha', 'Grafik dan tabel dari data Anda'],
      examples_en: ['Custom design in your brand colours and logo', 'Charts and tables from your data'],
    },
  ],
  'packages-design': [
    {
      name: 'Feed Instagram',
      name_en: 'Instagram feed',
      text: 'Untuk promosi produk, konten edukasi, dan pengumuman yang seragam dengan gaya akun Anda.',
      text_en: 'For promotions, educational content and announcements that match your account.',
      price: 60000,
      unit: 'per desain',
      unit_en: 'per design',
      facts: [
        time('1–3 hari', '1–3 days'),
        freeRevisions,
        fact('Ukuran', 'Feed Instagram 4:5 atau 1:1', 'Size', 'Instagram feed 4:5 or 1:1'),
        fact('Format file', 'PNG atau JPG, dan file editable', 'File format', 'PNG or JPG, plus the editable file'),
      ],
      examples: ['Desain sesuai warna dan logo akun', 'Caption', 'Jadwal konten'],
      examples_en: ['Design in your account colours and logo', 'Caption', 'Content schedule'],
    },
    {
      name: 'Banner dan poster',
      name_en: 'Banner and poster',
      text: 'Untuk spanduk usaha, poster acara, brosur, dan flyer.',
      text_en: 'For business banners, event posters, brochures and flyers.',
      price: 75000,
      unit: 'per desain',
      unit_en: 'per design',
      facts: [
        time('1–3 hari', '1–3 days'),
        freeRevisions,
        fact('Ukuran', 'Sesuai kebutuhan Anda', 'Size', 'The size you need'),
        fact('Format file', 'PDF atau PNG, dan file editable', 'File format', 'PDF or PNG, plus the editable file'),
        fact('Biaya cetak', 'Tidak termasuk', 'Printing', 'Not included'),
      ],
      examples: ['Siap cetak atau dibagikan online', 'Desain sesuai warna dan logo Anda'],
      examples_en: ['Ready to print or share online', 'Design in your colours and logo'],
    },
    {
      name: 'Logo',
      name_en: 'Logo',
      text: 'Untuk usaha, komunitas, atau acara yang butuh tanda pengenal.',
      text_en: 'For a business, community or event that needs its own mark.',
      price: 250000,
      unit: '',
      unit_en: '',
      facts: [
        time('1–3 hari', '1–3 days'),
        freeRevisions,
        fact('Format file', 'PNG, PDF, dan file editable', 'File format', 'PNG, PDF and the editable file'),
      ],
      examples: ['Konsep sesuai karakter usaha Anda', 'Bisa dipakai untuk cetak dan online'],
      examples_en: ['A concept that fits your business', 'Works in print and online'],
    },
  ],
};

const note = (title: string, text: string, title_en: string, text_en: string): ContentItem => ({ title, text, title_en, text_en });

export const defaultNotes: Record<PackageKey, ContentItem[]> = {
  'packages-website': [
    note(
      'Revisi gratis',
      'Tanpa batas jumlah selama masih sesuai brief awal, saat pengerjaan dan selama masa garansi. Perubahan arah, tambahan halaman, atau tambahan fitur dihitung terpisah, dan biayanya kami sampaikan dulu.',
      'Free revisions',
      'No limit as long as they follow the first brief, while we work and during the warranty. A change of direction, extra pages or extra features are charged separately, and we tell you the cost first.'
    ),
    note(
      'Garansi bug teknis',
      'Berlaku sejak website diserahkan, untuk fitur yang sudah disepakati. Tidak mencakup perubahan brief, tambahan fitur, konten baru, atau perubahan pada hosting dan domain Anda.',
      'Bug warranty',
      'Starts when the website is handed over and covers the agreed features. It does not cover brief changes, extra features, new content, or changes to your hosting or domain.'
    ),
    note(
      'Domain, hosting, dan SSL',
      'Domain dan hosting Anda bayar terpisah. Kami bantu memilihnya. Pemasangan website dan SSL sudah termasuk harga paket.',
      'Domain, hosting and SSL',
      'You pay for the domain and hosting separately, and we help you choose. Setting up the website and SSL is included in the price.'
    ),
    note(
      'Batas harga sistem',
      'Harga mulai berlaku untuk sistem sederhana dengan login, database, dan dashboard admin. Harga akhir menyesuaikan jumlah halaman, role pengguna, alur data, integrasi, dan tingkat kompleksitas fitur.',
      'What the system price covers',
      'The starting price is for a simple system with a login, a database and an admin dashboard. The final price depends on the number of pages, user roles, data flow, integrations and how complex the features are.'
    ),
    note(
      'Perawatan dan backup',
      'Perawatan bulanan dan backup rutin belum termasuk. Kalau Anda membutuhkannya, biayanya kami bahas terpisah.',
      'Maintenance and backups',
      'Monthly maintenance and regular backups are not included. If you need them, we discuss the cost separately.'
    ),
    note(
      'Biaya pihak ketiga',
      'Layanan berbayar seperti payment gateway atau email bisnis dibayar terpisah. Kalau website Anda membutuhkannya, kami beri tahu sebelum mulai.',
      'Third-party costs',
      'Paid services such as a payment gateway or business email are paid separately. If your website needs one, we tell you before we start.'
    ),
  ],
  'packages-thesis': [
    note(
      'Yang perlu disiapkan',
      'Untuk bimbingan, kirim naskah bagian yang ingin dibahas. Untuk olah data, kirim data mentah, kuesioner, model penelitian, dan hipotesisnya.',
      'What to prepare',
      'For guidance, send the part you want to discuss. For data analysis, send the raw data, questionnaire, research model and hypotheses.'
    ),
    note(
      'Hasil olah data dijelaskan',
      'Anda menerima output dan interpretasinya, lalu kami jelaskan cara membacanya supaya Anda paham prosesnya dan siap menjawab saat sidang.',
      'We explain the results',
      'You receive the output with its interpretation, and we explain how to read it so you understand the process and can answer at your defence.'
    ),
    note(
      'Revisi olah data gratis',
      'Tanpa batas jumlah selama data dan model penelitiannya tidak berubah. Kalau berubah, biayanya kami sampaikan sebelum dikerjakan.',
      'Free analysis revisions',
      'No limit as long as the data and research model stay the same. If they change, we tell you the cost before starting.'
    ),
    note(
      'Jadwal bimbingan',
      'Jadwal bisa diubah sesuai kesepakatan. Kabari kami lewat WhatsApp. Setelah sesi, Anda menerima rangkumannya.',
      'Session schedule',
      'The schedule can be changed by agreement. Just tell us on WhatsApp. After the session you receive a summary.'
    ),
    note(
      'Skripsi tetap karya Anda',
      'Layanan akademik berfokus pada pendampingan, penjelasan metode, dan bantuan analisis. Klien tetap bertanggung jawab memahami serta menyampaikan hasil pekerjaannya.',
      'The thesis stays your own work',
      'Our academic services focus on guidance, explaining methods and helping with analysis. You remain responsible for understanding and presenting the results.'
    ),
    note(
      'Harga akhir',
      'Harga dan waktu di atas adalah gambaran awal. Rinciannya menyesuaikan jumlah variabel, indikator, dan kondisi data.',
      'Final price',
      'The prices and times above are a starting point. Details depend on the number of variables and indicators and the state of the data.'
    ),
  ],
  'packages-cv': [
    note(
      'Apa itu CV ATS?',
      'ATS adalah sistem yang dipakai sebagian perusahaan untuk menyaring lamaran. CV ATS memakai susunan sederhana supaya isinya terbaca sistem dan perekrut.',
      'What is an ATS CV?',
      'ATS is software some companies use to screen applications. An ATS CV keeps a simple layout so both the system and the recruiter can read it.'
    ),
    note(
      'Yang perlu disiapkan',
      'CV lama jika ada, riwayat pendidikan dan pekerjaan, keahlian, sertifikat, dan lowongan yang Anda tuju.',
      'What to prepare',
      'Your old CV if you have one, your education and work history, skills, certificates, and the job ad you are aiming for.'
    ),
    note(
      'Isi sesuai data Anda',
      'Kami merapikan dan memperjelas pengalaman Anda, tanpa menambah data yang tidak benar. Hasil lamaran tetap ditentukan oleh perusahaan.',
      'Based on your real details',
      'We tidy and clarify your experience without adding anything untrue. The outcome of an application is still up to the company.'
    ),
    note(
      'Revisi gratis',
      'Tanpa batas jumlah selama 1 minggu setelah file selesai, selama posisi yang dilamar tidak berubah.',
      'Free revisions',
      'No limit for 1 week after the files are finished, as long as the role you apply for stays the same.'
    ),
    note(
      'Biaya tambahan',
      'Versi bahasa Inggris, CV untuk posisi lain, dan pengerjaan mendesak dihitung terpisah. Biayanya kami sampaikan sebelum dikerjakan.',
      'Extra costs',
      'An English version, a CV for another role and urgent work are charged separately. We tell you the cost before starting.'
    ),
    note(
      'Harga akhir',
      'Harga dan waktu di atas adalah gambaran awal. Rinciannya disepakati lewat WhatsApp sebelum dikerjakan.',
      'Final price',
      'The prices and times above are a starting point. We agree on the details on WhatsApp before starting.'
    ),
  ],
  'packages-ppt': [
    note(
      'Yang perlu disiapkan',
      'Isi materinya dari Anda: naskah atau poin, jumlah slide, tanggal presentasi, dan pedoman kampus atau logo usaha jika ada.',
      'What to prepare',
      'The content comes from you: your paper or key points, the number of slides, the presentation date, and your campus guidelines or business logo if you have them.'
    ),
    note(
      'Revisi gratis',
      'Tanpa batas jumlah selama 1 minggu setelah slide selesai, selama materinya tidak berubah.',
      'Free revisions',
      'No limit for 1 week after the slides are finished, as long as the material stays the same.'
    ),
    note(
      'Harga dan biaya tambahan',
      'Harga per slide mengikuti paketnya. Tambahan slide, infografik yang rumit, dan pengerjaan mendesak dihitung terpisah, dan biayanya kami sampaikan sebelum dikerjakan.',
      'Price and extra costs',
      'The price per slide depends on the package. Extra slides, complex infographics and urgent work are charged separately, and we tell you the cost before starting.'
    ),
  ],
  'packages-design': [
    note(
      'Yang perlu disiapkan',
      'Teks yang ingin dimuat, ukuran, foto, dan contoh gaya yang Anda suka. Kirim juga logo dan panduan merek jika sudah ada.',
      'What to prepare',
      'The text to include, the size, photos, and examples of styles you like. Send your logo and brand guidelines too if you have them.'
    ),
    note(
      'Revisi gratis',
      'Tanpa batas jumlah selama konsepnya tidak berubah. Kalau konsep diganti, biayanya kami sampaikan sebelum dikerjakan.',
      'Free revisions',
      'No limit as long as the concept stays the same. If the concept changes, we tell you the cost before starting.'
    ),
    note(
      'Harga dan biaya tambahan',
      'Harga berlaku untuk satu desain dan belum termasuk cetak. Tambahan desain dan pengerjaan mendesak dihitung terpisah.',
      'Price and extra costs',
      'The price is for one design and does not include printing. Extra designs and urgent work are charged separately.'
    ),
  ],
};
