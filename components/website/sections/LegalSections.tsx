import { T } from '@/components/website/i18n';
import { getSiteContent, getSiteSettings } from '@/lib/supabase/public-data';
import { paragraphs } from '@/lib/site-content';
import { getWhatsAppUrl } from '@/lib/social';

const formatDate = (date: string, locale: string) => new Intl.DateTimeFormat(locale, { dateStyle: 'long', timeZone: 'Asia/Jakarta' }).format(new Date(date));

// Title on the left, text on the right from lg up, so the page reads straight down.
const sectionClass = 'border-t border-border pt-6 lg:grid lg:grid-cols-[1fr_2fr] lg:gap-12';
const headingClass = 'text-xl font-bold tracking-tight text-foreground sm:text-2xl';
const textClass = 'mt-3 text-base leading-relaxed text-muted-foreground lg:first:mt-0';

/** The body of the privacy and terms pages: short titled sections one below the other, then how to reach us. Edited in /admin/pages. */
export default async function LegalSections({ page }: { page: 'privacy' | 'terms' }) {
  const [{ items, updatedAt }, settings] = await Promise.all([getSiteContent(page), getSiteSettings()]);
  const whatsapp = getWhatsAppUrl(settings.whatsapp || settings.phone_number);
  const linkClass = 'font-semibold text-foreground underline underline-offset-4';

  return (
    <div className="container-site py-10 sm:py-16">
      <div className="grid gap-y-8 sm:gap-y-10">
        {items.map((item, index) => {
          const english = paragraphs(item.text_en || item.text);
          const indonesian = paragraphs(item.text);
          return (
            <section key={index} className={sectionClass}>
              <h2 className={headingClass}><T en={item.title_en || item.title}>{item.title}</T></h2>
              <div className="max-w-[54ch]"><T en={english.map((text, position) => <p key={position} className={textClass}>{text}</p>)}>
                {indonesian.map((text, position) => <p key={position} className={textClass}>{text}</p>)}
              </T></div>
            </section>
          );
        })}
        <section className={sectionClass}>
          <h2 className={headingClass}><T en="Contact us">Hubungi kami</T></h2>
          <p className="mt-3 max-w-[54ch] text-base leading-relaxed text-muted-foreground lg:mt-0">
            <T en="Questions or requests about this page:">Pertanyaan atau permintaan tentang halaman ini:</T>{' '}
            {whatsapp && <a href={whatsapp} target="_blank" rel="noreferrer" className={linkClass}>WhatsApp</a>}
            {whatsapp && settings.email && ' · '}
            {settings.email && <a href={`mailto:${settings.email}`} className={linkClass}>{settings.email}</a>}
          </p>
        </section>
      </div>
      <p className="mt-12 border-t border-border pt-6 text-sm text-muted-foreground">
        <T en={`Last updated ${formatDate(updatedAt, 'en-GB')}`}>{`Terakhir diperbarui ${formatDate(updatedAt, 'id-ID')}`}</T>
      </p>
    </div>
  );
}
