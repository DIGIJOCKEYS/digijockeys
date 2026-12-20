import { PageIntro } from '@/components/website/sections/ContentSections';
import CTASection from '@/components/website/sections/CTASection';
import ServicePackages from '@/components/website/sections/ServicePackages';
import ServiceGuide from '@/components/website/sections/ServiceGuide';
import { T } from '@/components/website/i18n';
import { startingPrice } from '@/lib/service-packages';
import { getServicePrices, getSiteSettings } from '@/lib/supabase/public-data';
import { breadcrumbs, pageMetadata } from '@/lib/seo';

// The lowest price comes from the admin, so a price change also reaches Google.
export async function generateMetadata() {
  const { packages } = await getServicePrices('packages-cv');
  return pageMetadata({
    title: 'Jasa Pembuatan CV ATS & Surat Lamaran Kerja | DigiJockeys',
    description: `Jasa pembuatan CV ATS, surat lamaran kerja, dan portofolio mulai ${startingPrice(packages)}. Lihat gambaran harga dan waktu, lalu konsultasi lewat WhatsApp.`,
    path: '/services/pembuatan-cv-ats',
    keywords: ['jasa pembuatan CV', 'jasa CV ATS', 'CV lamaran kerja', 'surat lamaran kerja', 'contoh CV ATS', 'portofolio kerja'],
  });
}

const outline = [
  {
    title: { id: '1. Nama dan kontak', en: '1. Name and contact' },
    text: { id: 'Nama lengkap, nomor HP, email, kota, dan tautan LinkedIn jika ada.', en: 'Full name, phone number, email, city and a LinkedIn link if you have one.' },
  },
  {
    title: { id: '2. Ringkasan', en: '2. Summary' },
    text: { id: 'Dua atau tiga kalimat tentang bidang, pengalaman, dan posisi yang dilamar.', en: 'Two or three sentences on your field, experience and the role you are applying for.' },
  },
  {
    title: { id: '3. Pengalaman kerja', en: '3. Work experience' },
    text: { id: 'Mulai dari yang terbaru: jabatan, perusahaan, periode, lalu tugas dan hasilnya dalam poin singkat.', en: 'Newest first: role, company, period, then tasks and results in short points.' },
  },
  {
    title: { id: '4. Pendidikan', en: '4. Education' },
    text: { id: 'Nama kampus atau sekolah, jurusan, dan tahun. Lulusan baru bisa menaruhnya sebelum pengalaman.', en: 'School or university, major and year. New graduates can put this before experience.' },
  },
  {
    title: { id: '5. Keahlian', en: '5. Skills' },
    text: { id: 'Sesuaikan dengan kata yang dipakai di lowongan, selama Anda memang menguasainya.', en: 'Use the words from the job ad, as long as you really have those skills.' },
  },
  {
    title: { id: '6. Sertifikat dan organisasi', en: '6. Certificates and activities' },
    text: { id: 'Pilih yang berhubungan dengan posisi yang dilamar.', en: 'Pick the ones related to the role you are applying for.' },
  },
];

export default async function CvServicePage() {
  const settings = await getSiteSettings();

  return (
    <>
      <PageIntro
        back={{ href: '/services', id: 'Semua layanan', en: 'All services' }}
        title={<T en="ATS CV and cover letter">Jasa pembuatan CV ATS</T>}
        text={
          <T en="For fresh graduates and professionals who want a clear, tidy job application.">
            Untuk lulusan baru dan profesional yang ingin lamaran kerjanya rapi dan jelas.
          </T>
        }
      />
      <ServicePackages page="packages-cv" path="/services/pembuatan-cv-ats" name="Jasa pembuatan CV ATS" number={settings.whatsapp || settings.phone_number} />
      <ServiceGuide
        id="outline-title"
        title={{ id: 'Contoh susunan CV ATS', en: 'Example ATS CV structure' }}
        text={{ id: 'Pakai urutan ini kalau Anda ingin membuatnya sendiri. Hindari tabel, kolom ganda, dan ikon supaya isinya mudah dibaca sistem.', en: 'Use this order if you want to write your own. Avoid tables, double columns and icons so the system can read it easily.' }}
        items={outline}
      />
      <CTASection secondary="portfolio" />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: breadcrumbs([{ name: 'Layanan', path: '/services' }, { name: 'Jasa pembuatan CV ATS', path: '/services/pembuatan-cv-ats' }]) }} />
    </>
  );
}
