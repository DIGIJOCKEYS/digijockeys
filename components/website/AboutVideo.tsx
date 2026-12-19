import type { ReactNode } from 'react';
import { Reveal } from '@/components/website/Motion';
import { T } from '@/components/website/i18n';

/** The intro video beside its text: on the left from md up, below the text on phones. `compact` keeps a small video on the left on phones too. */
export default function AboutVideo({ children, compact = false }: { children: ReactNode; compact?: boolean }) {
  return (
    <div className={`grid items-center md:grid-cols-[16rem_1fr] md:gap-12 lg:grid-cols-[20rem_1fr] lg:gap-20 ${compact ? 'grid-cols-[clamp(7rem,calc(60vw-5rem),10rem)_minmax(0,1fr)] gap-5' : 'gap-14'}`}>
      <div>{children}</div>
      <Reveal className={`mx-auto w-full max-w-80 ${compact ? 'order-first' : 'md:order-first'}`}>
        <span id="about-video" className="sr-only">
          <T en="A 36-second introduction to DigiJockeys (in Indonesian)">Video perkenalan DigiJockeys, 36 detik</T>
        </span>
        {/* preload="none": the 4 MB file is only fetched when a visitor presses play. */}
        <video
          controls
          playsInline
          preload="none"
          poster="/video/about-poster.jpg"
          width={720}
          height={1280}
          aria-labelledby="about-video"
          className="aspect-[9/16] h-auto w-full rounded-3xl border border-border bg-[#0f1a2a] object-cover"
        >
          <source src="/video/about.mp4" type="video/mp4" />
        </video>
      </Reveal>
    </div>
  );
}
