import Image from 'next/image';
import { ArrowUpRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { PageIntro } from '@/components/website/sections/ContentSections';
import ContactSection from '@/components/website/sections/ContactSection';
import { Reveal } from '@/components/website/Motion';
import { getSiteSettings } from '@/lib/supabase/public-data';
import { getWhatsAppUrl } from '@/lib/whatsapp';
import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({
  title: 'Kontak DigiJockeys | Konsultasi Layanan',
  description: 'Hubungi DigiJockeys melalui WhatsApp, email, atau Instagram untuk membahas kebutuhan Anda.',
  path: '/contact',
  keywords: ['kontak DigiJockeys', 'konsultasi website', 'konsultasi desain', 'kontak layanan digital'],
});

export default async function ContactPage() {
  const settings = await getSiteSettings();
  const whatsapp = getWhatsAppUrl(settings.whatsapp || settings.phone_number);

  return (
    <>
      <PageIntro
        eyebrow="KONTAK"
        title="Hubungi DigiJockeys"
        text="Pilih WhatsApp, email, atau Instagram untuk memulai percakapan."
      />

      <section className="px-4 py-16 sm:px-6 sm:py-24">
        <div className="mx-auto grid max-w-6xl items-start gap-8 lg:grid-cols-2 lg:gap-12">
          {/* Left: Contact channels */}
          <Reveal className="rounded-2xl border border-border bg-card p-6 sm:p-8">
            <p className="text-xs font-semibold uppercase tracking-widest text-primary">Hubungi Kami</p>
            <h2 className="mt-3 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              Pilih kanal komunikasi
            </h2>
            <div className="mt-6">
              <ContactSection settings={settings} />
            </div>

            {!settings.email && !settings.phone_number && !settings.instagram && (
              <p className="mt-6 rounded-xl border border-dashed border-border bg-muted/50 p-4 text-sm text-muted-foreground">
                Informasi kontak belum tersedia. Silakan kunjungi kembali halaman ini nanti.
              </p>
            )}
          </Reveal>

          {/* Right: WhatsApp callout */}
          <Reveal delay={0.08}>
            <Card className="card-hover-border rounded-2xl border border-border bg-card p-7 sm:p-9">
              <div className="flex size-12 items-center justify-center rounded-xl bg-primary/10">
                <Image src="/icon/whatsapp.svg" alt="" width={26} height={26} />
              </div>

              <CardHeader className="p-0 pt-5">
                <CardTitle className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                  Ceritakan kebutuhan Anda.
                </CardTitle>
              </CardHeader>

              <CardContent className="p-0 pt-6">
                {whatsapp ? (
                  <Button
                    render={<a href={whatsapp} target="_blank" rel="noreferrer" />}
                    size="lg"
                    className="h-11 w-full rounded-xl bg-primary text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
                  >
                    <Image src="/icon/whatsapp.svg" alt="" width={18} height={18} />
                    Mulai Chat via WhatsApp
                    <ArrowUpRight className="size-4" />
                  </Button>
                ) : (
                  <p className="rounded-xl border border-dashed border-border bg-muted/50 p-4 text-center text-sm text-muted-foreground">
                    Gunakan kontak email di samping untuk menghubungi tim kami.
                  </p>
                )}
              </CardContent>
            </Card>
          </Reveal>
        </div>
      </section>
    </>
  );
}
