import { SectionHeading } from '@/components/website/sections/ContentSections';
import FaqList from '@/components/website/sections/FaqList';
import WhatsAppLink from '@/components/website/WhatsAppLink';
import { T } from '@/components/website/i18n';
import { faqData } from '@/lib/seo';
import { getSiteContent, getSiteSettings } from '@/lib/supabase/public-data';

/** Questions and answers, edited in /admin/pages. `structured` adds them as data for Google: on one page only. */
export default async function Faq({ structured = false }: { structured?: boolean }) {
  const [{ items }, settings] = await Promise.all([getSiteContent('faq'), getSiteSettings()]);
  return (
    <section id="faq" aria-labelledby="faq-title" className="scroll-mt-16 border-t border-border py-10 sm:py-14">
      <div className="container-site grid items-start gap-6 lg:grid-cols-[1fr_1.6fr] lg:gap-8">
        <SectionHeading
          id="faq-title"
          title={<T en="Frequently asked questions">Pertanyaan yang sering diajukan</T>}
          text={<T en="Answers about prices, the process, revisions, payment and data security.">Temukan jawaban tentang harga, proses pengerjaan, revisi, pembayaran, dan keamanan data.</T>}
        />
        <div>
          <FaqList items={items} />
          <p className="mt-4 flex flex-wrap items-center gap-x-2 text-base text-muted-foreground">
            <T en="Still have a question?">Masih punya pertanyaan?</T>
            <WhatsAppLink number={settings.whatsapp || settings.phone_number} className="inline-flex min-h-11 items-center font-semibold text-foreground underline underline-offset-4 hover:text-brand-accent">
              <T en="Chat on WhatsApp">Konsultasi via WhatsApp</T>
            </WhatsAppLink>
          </p>
        </div>
      </div>
      {structured && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: faqData(items) }} />}
    </section>
  );
}
