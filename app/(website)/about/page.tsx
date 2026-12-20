import { ClipboardCheck, FileCheck, Handshake, LockKeyhole, MessageCircle, PencilLine } from 'lucide-react';
import { PageIntro, SectionHeading } from '@/components/website/sections/ContentSections';
import CTASection from '@/components/website/sections/CTASection';
import AboutVideo from '@/components/website/AboutVideo';
import ScrollHighlight from '@/components/website/ScrollHighlight';
import { T } from '@/components/website/i18n';
import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({
  title: 'Tentang DigiJockeys | Jasa Website, Desain & Olah Data',
  description: 'Kenali DigiJockeys, penyedia jasa pembuatan website, desain grafis, bimbingan skripsi, dan olah data, beserta cara kami bekerja dengan klien.',
  path: '/about',
  keywords: ['tentang DigiJockeys', 'jasa pembuatan website', 'jasa desain grafis', 'jasa olah data'],
});

const story = [
  {
    title: { id: 'Kenapa DigiJockeys dibuat', en: 'Why DigiJockeys exists' },
    text: { id: 'Banyak orang butuh website, desain, atau bantuan skripsi, tetapi bingung mulai dari mana dan berapa biayanya. Sejak 2024 kami membantu dari cerita awal sampai hasilnya siap dipakai.', en: 'Many people need a website, a design or help with their thesis, but do not know where to start or what it costs. Since 2024 we have helped from the first idea to a result that is ready to use.' },
  },
  {
    title: { id: 'Siapa yang kami bantu', en: 'Who we help' },
    text: { id: 'Usaha dan instansi yang butuh website atau sistem, mahasiswa yang sedang mengerjakan skripsi, dan perorangan yang butuh CV, presentasi, atau desain.', en: 'Businesses and institutions that need a website or system, students working on a thesis, and individuals who need a CV, slides or a design.' },
  },
  {
    title: { id: 'Cara kami bekerja', en: 'How we work' },
    text: { id: 'Anda cerita lewat WhatsApp, kita sepakati isi pekerjaan, harga, dan waktunya, lalu kami kerjakan. Kalau ada yang kurang pas, kami revisi sesuai kesepakatan.', en: 'You tell us what you need on WhatsApp, we agree on the work, price and timeline, then we build it. If something is not right, we revise it within the agreement.' },
  },
  {
    title: { id: 'Yang membedakan kami', en: 'What makes us different' },
    text: { id: 'Website, desain, dan pendampingan akademik ada di satu tempat, jadi Anda tidak perlu menjelaskan kebutuhan yang sama ke banyak orang.', en: 'Websites, design and academic support are in one place, so you do not have to explain the same need to several people.' },
  },
];

// Short forms of the terms and privacy policy (/admin/pages); keep them in step.
const principles = [
  { icon: ClipboardCheck, title: { id: 'Isi pekerjaan jelas di awal', en: 'Clear scope first' }, text: { id: 'Anda tahu apa yang termasuk dan yang tidak sebelum kami mulai.', en: 'You know what is and is not included before we start.' } },
  { icon: Handshake, title: { id: 'Harga dan waktu disepakati', en: 'Agreed price and timeline' }, text: { id: 'Keduanya disepakati lewat WhatsApp sebelum Anda membayar DP 50%.', en: 'Both are agreed on WhatsApp before you pay the 50% deposit.' } },
  { icon: LockKeyhole, title: { id: 'Data klien dijaga', en: 'Your data stays private' }, text: { id: 'File Anda hanya dipakai untuk pesanan Anda, lalu dihapus setelah masa revisi atau garansinya selesai.', en: 'We only use your files for your order and delete them once the revision or warranty period ends.' } },
  { icon: PencilLine, title: { id: 'Revisi sesuai kesepakatan', en: 'Revisions as agreed' }, text: { id: 'Revisi gratis selama mengikuti brief awal. Tambahan pekerjaan kami sampaikan dulu biayanya.', en: 'Revisions are free while they follow the first brief. We tell you the cost of anything extra first.' } },
  { icon: MessageCircle, title: { id: 'Komunikasi langsung', en: 'Direct contact' }, text: { id: 'Anda bicara langsung dengan kami lewat WhatsApp, dibalas di bawah 24 jam.', en: 'You talk to us directly on WhatsApp, with a reply within 24 hours.' } },
  { icon: FileCheck, title: { id: 'Hasil sesuai format', en: 'Delivered in the right format' }, text: { id: 'File diserahkan dalam format yang tertulis di paket Anda.', en: 'Files are delivered in the format listed in your package.' } },
];

export default function AboutPage() {
  return (
    <>
      <PageIntro
        title={<T en="About DigiJockeys">Tentang DigiJockeys</T>}
        text={<T en="Websites, design and academic support since 2024, with 40+ clients helped so far.">Jasa website, desain, dan pendampingan akademik sejak 2024. Sudah membantu 40+ klien.</T>}
      />

      <section aria-labelledby="approach-title" className="py-10 sm:py-14">
        <div className="container-site">
          <h2 id="approach-title" className="sr-only">
            <T en="Our approach">Pendekatan kami</T>
          </h2>
          <AboutVideo>
            <ScrollHighlight
              className="max-w-[26ch] text-balance text-[clamp(1.85rem,4.2vw,3.25rem)] font-semibold leading-[1.15] tracking-[-0.03em] text-foreground"
              id="Kami bekerja dengan usaha, mahasiswa, dan perorangan. Anda tahu isi pekerjaan, harga, dan waktunya sebelum kami mulai."
              en="We work with businesses, students and individuals. You know the work, the price and the timeline before we start."
            />
          </AboutVideo>
        </div>
      </section>

      <section aria-labelledby="story-title" className="border-t border-border py-10 sm:py-14">
        <div className="container-site">
          <SectionHeading id="story-title" title={<T en="Our story">Cerita singkat kami</T>} />
          <div className="mt-6 grid gap-x-12 gap-y-6 sm:mt-8 sm:grid-cols-2 sm:gap-y-8">
            {story.map(({ title, text }) => (
              <div key={title.id} className="border-t border-border pt-5">
                <h3 className="text-lg font-bold tracking-tight text-foreground sm:text-xl"><T en={title.en}>{title.id}</T></h3>
                <p className="mt-2 max-w-[54ch] text-base leading-relaxed text-muted-foreground"><T en={text.en}>{text.id}</T></p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section aria-labelledby="principles-title" className="border-t border-border py-10 sm:py-14">
        <div className="container-site">
          <SectionHeading id="principles-title" title={<T en="What you can expect from us">Yang bisa Anda harapkan</T>} />
          <ul className="mt-6 grid gap-4 sm:mt-8 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
            {principles.map(({ icon: Icon, title, text }) => (
              <li key={title.id} className="rounded-3xl border border-border bg-card p-5 sm:p-6">
                <span className="flex size-11 items-center justify-center rounded-xl bg-brand-accent/12 text-brand-accent"><Icon className="size-5" aria-hidden="true" /></span>
                <h3 className="mt-4 text-lg font-bold tracking-tight text-foreground"><T en={title.en}>{title.id}</T></h3>
                <p className="mt-1.5 text-[15px] leading-relaxed text-muted-foreground"><T en={text.en}>{text.id}</T></p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <CTASection />
    </>
  );
}
