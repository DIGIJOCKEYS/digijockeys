import { PageIntro } from '@/components/website/sections/ContentSections';
import ContactSection from '@/components/website/sections/ContactSection';
import { T } from '@/components/website/i18n';
import { getSiteSettings } from '@/lib/supabase/public-data';
import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({
  title: 'Kontak DigiJockeys | Konsultasi Website, Desain & Skripsi',
  description: 'Konsultasi jasa pembuatan website, desain, CV ATS, PPT, bimbingan skripsi, dan olah data lewat WhatsApp, email, atau Instagram DigiJockeys.',
  path: '/contact',
  keywords: ['kontak DigiJockeys', 'konsultasi website', 'konsultasi desain', 'kontak layanan digital'],
});

const brief = [
  { id: 'Apa yang ingin dibuat atau dibantu', en: 'What you want made or need help with' },
  { id: 'Kapan hasilnya dibutuhkan', en: 'When you need it' },
  { id: 'Contoh atau bahan yang sudah Anda punya', en: 'Examples or material you already have' },
];

export default async function ContactPage() {
  const settings = await getSiteSettings();
  const hasContact = settings.email || settings.phone_number || settings.whatsapp || settings.instagram;

  return (
    <>
      <PageIntro
        title={<T en="Contact DigiJockeys">Hubungi DigiJockeys</T>}
        text={<T en="WhatsApp is the fastest way to reach us. The consultation is free.">WhatsApp adalah cara tercepat. Konsultasinya gratis.</T>}
      />

      <section aria-label="Kontak" className="py-10 sm:py-16">
        <div className="container-site grid grid-cols-1 items-start gap-12 lg:grid-cols-[1.5fr_1fr] lg:gap-16">
          <div>
            <ContactSection settings={settings} />
            {!hasContact && (
              <p className="rounded-2xl border border-dashed border-border bg-muted/50 p-5 text-sm text-muted-foreground">
                <T en="Contact details are not available yet. Please check back later.">
                  Informasi kontak belum tersedia. Silakan kunjungi kembali halaman ini nanti.
                </T>
              </p>
            )}
          </div>

          <div>
            <h2 className="text-2xl font-bold tracking-tight text-foreground">
              <T en="What to tell us">Yang perlu Anda ceritakan</T>
            </h2>
            <ol className="mt-5 divide-y divide-border border-y border-border">
              {brief.map(({ id, en }, index) => (
                <li key={id} className="flex gap-4 py-4 text-base leading-relaxed text-foreground">
                  <span aria-hidden="true" className="font-mono text-sm leading-[1.625rem] text-muted-foreground">0{index + 1}</span>
                  <T en={en}>{id}</T>
                </li>
              ))}
            </ol>
            <p className="mt-4 text-[15px] leading-relaxed text-muted-foreground">
              <T en="Not everything is clear yet? That is fine, the consultation is free.">Belum semuanya jelas? Tidak apa-apa, konsultasinya gratis.</T>
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
