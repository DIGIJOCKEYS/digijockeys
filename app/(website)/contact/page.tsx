import { PageIntro } from '@/components/website/sections/ContentSections';
import ContactSection from '@/components/website/sections/ContactSection';
import { Reveal } from '@/components/website/Motion';
import { T } from '@/components/website/i18n';
import { getSiteSettings } from '@/lib/supabase/public-data';
import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({
  title: 'Kontak DigiJockeys | Konsultasi Layanan',
  description: 'Hubungi DigiJockeys melalui WhatsApp, email, atau Instagram untuk membahas kebutuhan Anda.',
  path: '/contact',
  keywords: ['kontak DigiJockeys', 'konsultasi website', 'konsultasi desain', 'kontak layanan digital'],
});

export default async function ContactPage() {
  const settings = await getSiteSettings();
  const hasContact = settings.email || settings.phone_number || settings.whatsapp || settings.instagram;

  return (
    <>
      <PageIntro
        eyebrow={<T en="Contact">Kontak</T>}
        title={<T en="Contact DigiJockeys">Hubungi DigiJockeys</T>}
        text={<T en="Choose WhatsApp, email or Instagram to start the conversation.">Pilih WhatsApp, email, atau Instagram untuk memulai percakapan.</T>}
      />

      <section aria-labelledby="channels-title" className="py-24 sm:py-32">
        <div className="container-site grid items-start gap-12 lg:grid-cols-[1fr_1.3fr] lg:gap-20">
          <Reveal className="lg:sticky lg:top-32">
            <p className="eyebrow">
              <T en="Reach us">Hubungi kami</T>
            </p>
            <h2 id="channels-title" className="mt-5 max-w-[16ch] text-balance text-[clamp(1.85rem,3.6vw,2.75rem)] font-bold leading-[1.1] tracking-[-0.03em] text-foreground">
              <T en="Tell us what you need.">Ceritakan kebutuhan Anda.</T>
            </h2>
            <p className="mt-4 max-w-[40ch] text-base leading-relaxed text-muted-foreground sm:text-lg">
              <T en="WhatsApp is the fastest way to reach us. Email works well for longer briefs.">
                WhatsApp adalah cara tercepat menghubungi kami. Email cocok untuk brief yang lebih panjang.
              </T>
            </p>
          </Reveal>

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
        </div>
      </section>
    </>
  );
}
