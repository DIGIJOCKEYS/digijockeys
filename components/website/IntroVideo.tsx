'use client';

import { useState } from 'react';
import Image from 'next/image';
import { useLang } from '@/components/website/i18n';

const POSTER = '/video/about-poster.jpg';

/** The intro video. When the file cannot be loaded, the poster stays with a way to see it elsewhere, never an empty box. */
export default function IntroVideo() {
  const { t } = useLang();
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div className="overflow-hidden rounded-3xl border border-border bg-card">
        <Image src={POSTER} alt="" width={720} height={1280} sizes="320px" className="aspect-[9/16] h-auto w-full object-cover" />
        <p role="alert" className="p-4 text-sm leading-relaxed text-muted-foreground">
          {t('Video gagal dimuat.', 'The video could not be loaded.')}{' '}
          <a href="https://www.instagram.com/digijockeys/" target="_blank" rel="noreferrer" className="font-semibold text-foreground underline underline-offset-4">{t('Tonton di Instagram', 'Watch on Instagram')}</a>
        </p>
      </div>
    );
  }
  return (
    // preload="none": the 4 MB file is only fetched when a visitor presses play. src on the video itself, so onError also catches a missing file.
    <video controls playsInline preload="none" poster={POSTER} src="/video/about.mp4" onError={() => setFailed(true)} width={720} height={1280} aria-labelledby="about-video" className="aspect-[9/16] h-auto w-full rounded-3xl border border-border bg-[#0f1a2a] object-cover" />
  );
}
