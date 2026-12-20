import { Check } from 'lucide-react';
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
  { id: 'Layanan yang Anda butuhkan', en: 'The service you need' },
  { id: 'Tujuan atau masalah yang ingin diselesaikan', en: 'The goal or the problem to solve' },
  { id: 'Deadline', en: 'Your deadline' },
  { id: 'Budget, jika sudah ada', en: 'Your budget, if you have one' },
  { id: 'Referensi atau file pendukung', en: 'References or supporting files' },
];

const next = [
  { id: 'Kami balas di bawah 24 jam, setiap hari.', en: 'We reply within 24 hours, every day.' },
  { id: 'Kami bahas kebutuhan Anda. Konsultasi awal gratis.', en: 'We discuss what you need. The first consultation is free.' },
  { id: 'Anda menerima estimasi harga dan waktu setelah brief-nya jelas.', en: 'You get a price and time estimate once the brief is clear.' },
  { id: 'Pengerjaan dimulai setelah Anda setuju dan membayar DP 50%.', en: 'Work starts once you agree and pay the 50% deposit.' },
];

const headingClass = 'text-2xl font-bold tracking-tight text-foreground';

export default async function ContactPage() {
  const settings = await getSiteSettings();
  const hasContact = settings.email || settings.phone_number || settings.whatsapp || settings.instagram;

  return (
    <>
      <PageIntro
        title={<T en="Contact DigiJockeys">Hubungi DigiJockeys</T>}
        text={<T en="WhatsApp is the fastest way to reach us. The consultation is free.">WhatsApp adalah cara tercepat. Konsultasinya gratis.</T>}
      />

      <section aria-label="Kontak" className="py-8 sm:py-11">
        <div className="container-site grid grid-cols-1 items-start gap-12 lg:grid-cols-[1.5fr_1fr] lg:gap-16">
          <div className="min-w-0">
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
            <h2 className={headingClass}><T en="What to tell us">Yang perlu Anda ceritakan</T></h2>
            <p className="mt-3 text-base leading-relaxed text-muted-foreground">
              <T en="So we can give a more accurate estimate, send us:">Agar kami bisa memberi estimasi yang lebih tepat, kirimkan:</T>
            </p>
            <ul className="mt-4 divide-y divide-border border-y border-border">
              {brief.map(({ id, en }) => (
                <li key={id} className="flex items-start gap-3 py-3 text-base leading-relaxed text-foreground">
                  <Check className="mt-1 size-4 shrink-0 text-brand-accent" aria-hidden="true" />
                  <T en={en}>{id}</T>
                </li>
              ))}
            </ul>
            <p className="mt-4 text-[15px] leading-relaxed text-muted-foreground">
              <T en="You can send files on WhatsApp or by email. Not everything is clear yet? That is fine, we work it out together.">File bisa dikirim lewat WhatsApp atau email. Belum semuanya jelas? Tidak apa-apa, kita bahas bersama.</T>
            </p>
          </div>
        </div>
      </section>

      <section aria-labelledby="next-title" className="border-t border-border py-10 sm:py-14">
        <div className="container-site">
          <h2 id="next-title" className={headingClass}><T en="After you contact us">Setelah Anda menghubungi kami</T></h2>
          <ol className="mt-6 grid gap-5 sm:grid-cols-2 sm:gap-6 lg:grid-cols-4">
            {next.map(({ id, en }, index) => (
              <li key={id} className="border-t border-border pt-4 text-base leading-relaxed text-foreground">
                <span aria-hidden="true" className="mb-1.5 block font-mono text-sm text-brand-accent">{index + 1}</span>
                <T en={en}>{id}</T>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </>
  );
}
