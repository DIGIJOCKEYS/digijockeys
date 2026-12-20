import type { ReactNode } from 'react';
import { Reveal } from '@/components/website/Motion';
import IntroVideo from '@/components/website/IntroVideo';
import { T } from '@/components/website/i18n';

// The on-screen text of public/video/about.mp4; change it together with the video.
const transcript = [
  { id: 'Revisi lagi? PPT penuh teks? Website belum jadi? Tenang, ada yang bisa bantu.', en: 'Another revision? Slides full of text? No website yet? Relax, help is here.' },
  { id: 'Kenalan dulu, kami DigiJockeys: website, desain, dan bimbingan akademik.', en: 'Meet DigiJockeys: websites, design and academic guidance.' },
  { id: 'Website: website travel, sistem stok dan penjualan, aplikasi jadwal harian, sistem antrean, buku tamu digital.', en: 'Websites: travel sites, stock and sales systems, daily schedule apps, queue systems, digital guest books.' },
  { id: 'Desain: PPT presentasi, CV dan portofolio, feed Instagram.', en: 'Design: slides, CVs and portfolios, Instagram feeds.' },
  { id: 'Bimbingan: skripsi, tugas, dan olah data. Kamu tetap yang menulis.', en: 'Guidance: theses, assignments and data analysis. You still do the writing.' },
  { id: 'Caranya: ceritakan kebutuhan, sepakati harga, proses dan revisi, lalu terima hasil.', en: 'How it works: tell us what you need, agree on the price, we work and revise, you receive the result.' },
  { id: 'Lalu tampil kata klien kami dari Eline, Anggi, Rahmat, dan Diagstn.', en: 'Then come words from our clients Eline, Anggi, Rahmat and Diagstn.' },
  { id: 'Giliranmu. Temukan kami di @digijockeys.', en: 'Your turn. Find us at @digijockeys.' },
];

/** The intro video beside its text: on the left from md up, below the text on phones. `compact` keeps a small video on the left on phones too. */
export default function AboutVideo({ children, compact = false }: { children: ReactNode; compact?: boolean }) {
  return (
    <div className={`grid items-center md:grid-cols-[16rem_1fr] md:gap-12 lg:grid-cols-[20rem_1fr] lg:gap-20 ${compact ? 'grid-cols-[clamp(7rem,calc(60vw-5rem),10rem)_minmax(0,1fr)] gap-5' : 'gap-14'}`}>
      <div>{children}</div>
      <Reveal className={`mx-auto w-full max-w-80 ${compact ? 'order-first' : 'md:order-first'}`}>
        <span id="about-video" className="sr-only">
          <T en="A 36-second introduction to DigiJockeys (in Indonesian)">Video perkenalan DigiJockeys, 36 detik</T>
        </span>
        <IntroVideo />
        {!compact && (
          <details className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
            <summary className="flex min-h-11 cursor-pointer items-center font-semibold text-foreground"><T en="Read the video as text">Baca isi video</T></summary>
            <p className="mb-3 text-sm"><T en="The video has music only, no voice-over. This is the text on screen.">Video ini hanya berisi musik, tanpa narasi. Ini teks yang tampil di layar.</T></p>
            <ol className="grid gap-2.5">
              {transcript.map(({ id, en }) => <li key={id}><T en={en}>{id}</T></li>)}
            </ol>
          </details>
        )}
      </Reveal>
    </div>
  );
}
