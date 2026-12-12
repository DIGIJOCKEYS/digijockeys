import { T } from '@/components/website/i18n';
import { getSiteContent, getSiteSettings } from '@/lib/supabase/public-data';
import { paragraphs } from '@/lib/site-content';
import { getWhatsAppUrl } from '@/lib/social';

const formatDate = (date: string, locale: string) => new Intl.DateTimeFormat(locale, { dateStyle: 'long', timeZone: 'Asia/Jakarta' }).format(new Date(date));

const headingClass = 'text-xl font-bold tracking-tight text-foreground sm:text-2xl';
const textClass = 'mt-3 text-base leading-relaxed text-muted-foreground';

/** The body of the privacy and terms pages: short titled sections side by side, then how to reach us. Edited in /admin/pages. */
export default async function LegalSections({ page }: { page: 'privacy' | 'terms' }) {
  const [{ items, updatedAt }, settings] = await Promise.all([getSiteContent(page), getSiteSettings()]);
  const whatsapp = getWhatsAppUrl(settings.whatsapp || settings.phone_number);
  const linkClass = 'font-semibold text-foreground underline underline-offset-4';

  return (
    <div className="container-site py-16 sm:py-24">
      <div className="grid gap-x-14 gap-y-10 md:grid-cols-2 lg:gap-x-20 lg:gap-y-12">
        {items.map((item, index) => {
          const english = paragraphs(item.text_en || item.text);
          const indonesian = paragraphs(item.text);
          return (
            <section key={index} className="border-t border-border pt-6">
              <h2 className={headingClass}><T en={item.title_en || item.title}>{item.title}</T></h2>
              <T en={english.map((text, position) => <p key={position} className={textClass}>{text}</p>)}>
                {indonesian.map((text, position) => <p key={position} className={textClass}>{text}</p>)}
              </T>
            </section>
          );
        })}
        <section className="border-t border-border pt-6">
          <h2 className={headingClass}><T en="Contact us">Hubungi kami</T></h2>
          <p className={textClass}>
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
