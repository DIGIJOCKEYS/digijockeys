import { PageIntro, ProjectCards, SectionHeading } from '@/components/website/sections/ContentSections';
import CTASection from '@/components/website/sections/CTASection';
import ServicePackages from '@/components/website/sections/ServicePackages';
import ServiceGuide from '@/components/website/sections/ServiceGuide';
import { T } from '@/components/website/i18n';
import { startingPrice } from '@/lib/service-packages';
import { getProjects, getServicePrices, getSiteSettings } from '@/lib/supabase/public-data';
import { breadcrumbs, pageMetadata } from '@/lib/seo';

// The lowest price comes from the admin, so a price change also reaches Google.
export async function generateMetadata() {
  const { packages } = await getServicePrices('packages-website');
  return pageMetadata({
    title: 'Jasa Pembuatan Website UMKM & Sistem Internal | DigiJockeys',
    description: `Jasa pembuatan website UMKM, company profile, sekolah, dan sistem internal mulai ${startingPrice(packages)}. Lihat isi paket, waktu pengerjaan, revisi, dan garansinya.`,
    path: '/services/pembuatan-website',
    keywords: ['jasa pembuatan website', 'jasa website UMKM', 'jasa website company profile', 'jasa website sekolah', 'jasa website travel', 'harga pembuatan website'],
  });
}

const uses = [
  {
    title: { id: 'Website UMKM', en: 'Small business website' },
    text: { id: 'Menampilkan produk atau jasa, harga, lokasi, dan tombol WhatsApp supaya pembeli bisa langsung bertanya.', en: 'Shows your products or services, prices, location and a WhatsApp button so buyers can ask right away.' },
  },
  {
    title: { id: 'Website sekolah', en: 'School website' },
    text: { id: 'Memuat profil sekolah, berita, kegiatan, dan informasi pendaftaran siswa baru. Isinya bisa diperbarui lewat halaman admin.', en: 'Holds the school profile, news, activities and enrolment information. The content can be updated in an admin area.' },
  },
  {
    title: { id: 'Company profile', en: 'Company profile' },
    text: { id: 'Menjelaskan siapa Anda, layanan, pengalaman, dan kontak perusahaan dalam satu alamat resmi.', en: 'Explains who you are, your services, experience and contact details at one official address.' },
  },
  {
    title: { id: 'Website travel', en: 'Travel website' },
    text: { id: 'Menampilkan paket perjalanan, jadwal, dan fasilitas, lalu mengarahkan calon peserta ke WhatsApp.', en: 'Shows travel packages, schedules and facilities, then leads customers to WhatsApp.' },
  },
];

export default async function WebsiteServicePage() {
  const [settings, projects] = await Promise.all([getSiteSettings(), getProjects()]);
  // Every project category is a kind of website or app; a design project has none.
  const websites = projects.filter((project) => project.details.categories.length);

  return (
    <>
      <PageIntro
        back={{ href: '/services', id: 'Semua layanan', en: 'All services' }}
        title={<T en="Website development">Jasa pembuatan website</T>}
        text={
          <T en="For small businesses, companies, travel, schools and web-based systems.">
            Untuk UMKM, company profile, travel, sekolah, dan sistem berbasis web.
          </T>
        }
      />

      <ServicePackages page="packages-website" path="/services/pembuatan-website" name="Jasa pembuatan website" number={settings.whatsapp || settings.phone_number} />

      <ServiceGuide
        id="uses-title"
        title={{ id: 'Isi website yang biasa dibutuhkan', en: 'What a website usually needs' }}
        text={{ id: 'Sebagai gambaran awal. Susunan akhirnya kita bahas bersama.', en: 'A starting point. We settle the final structure together.' }}
        items={uses}
      />

      {websites.length > 0 && (
        <section aria-labelledby="work-title" className="border-t border-border py-10 sm:py-14">
          <div className="container-site">
            <SectionHeading id="work-title" title={<T en="Websites we have built">Website yang pernah kami buat</T>} />
            <div className="mt-6 sm:mt-8">
              <ProjectCards projects={websites} />
            </div>
          </div>
        </section>
      )}
      <CTASection secondary="portfolio" />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: breadcrumbs([{ name: 'Layanan', path: '/services' }, { name: 'Jasa pembuatan website', path: '/services/pembuatan-website' }]) }} />
    </>
  );
}
