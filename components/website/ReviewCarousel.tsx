'use client';

import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useLang } from '@/components/website/i18n';
import { ReviewCard, type Review } from '@/components/website/sections/ContentSections';

const STEP_MS = 5000;

/**
 * Reviews side by side: one whole card and a clear part of the next on phones, three on a wide screen.
 * Moves one card to the right every five seconds until paused; also by swipe, by the buttons, and with the arrow keys once focused.
 */
export default function ReviewCarousel({ reviews }: { reviews: Review[] }) {
  const { t } = useLang();
  const listRef = useRef<HTMLUListElement>(null);
  const holding = useRef(false); // pointer on it, or focus inside it
  const [playing, setPlaying] = useState(true);
  const [position, setPosition] = useState({ index: 0, count: reviews.length });

  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const measure = () => {
      const step = stepOf(list);
      const room = list.scrollWidth - list.clientWidth;
      const count = room > 2 ? Math.ceil((room - 2) / step) + 1 : 1;
      const index = list.scrollLeft >= room - 2 ? count - 1 : Math.round(list.scrollLeft / step);
      setPosition((current) => (current.index === index && current.count === count ? current : { index, count }));
    };
    measure();
    list.addEventListener('scroll', measure, { passive: true });
    const resize = new ResizeObserver(measure);
    resize.observe(list);
    return () => {
      list.removeEventListener('scroll', measure);
      resize.disconnect();
    };
  }, []);

  const { index, count } = position;
  const goTo = (target: number) => {
    const list = listRef.current;
    list?.scrollTo({ left: ((target + count) % count) * stepOf(list), behavior: 'smooth' });
  };

  useEffect(() => {
    if (!playing || count < 2) return;
    const timer = setTimeout(function next() {
      if (holding.current) return void (held = setTimeout(next, 1000));
      const list = listRef.current;
      list?.scrollTo({ left: ((index + 1) % count) * stepOf(list), behavior: 'smooth' });
    }, STEP_MS);
    let held: ReturnType<typeof setTimeout> | undefined;
    return () => {
      clearTimeout(timer);
      clearTimeout(held);
    };
  }, [playing, index, count]);

  const button = 'size-11 rounded-full bg-transparent';
  const playLabel = playing ? t('Jeda geser otomatis', 'Pause automatic sliding') : t('Geser otomatis', 'Slide automatically');

  return (
    <div
      role="group"
      aria-roledescription={t('korsel', 'carousel')}
      aria-label={t('Ulasan pelanggan', 'Customer reviews')}
      onPointerEnter={() => { holding.current = true; }}
      onPointerLeave={() => { holding.current = false; }}
      onFocus={() => { holding.current = true; }}
      onBlur={() => { holding.current = false; }}
    >
      {/* tabIndex: a focused list scrolls with the arrow keys. */}
      <ul ref={listRef} tabIndex={0} aria-label={t('Daftar ulasan', 'Review list')} className="relative flex snap-x snap-mandatory gap-4 overflow-x-auto overscroll-x-contain rounded-3xl [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {reviews.map((review) => (
          <li key={review.id} className="w-[84%] shrink-0 snap-start sm:w-[46%] lg:w-[calc((100%-2rem)/3)]">
            <ReviewCard review={review} />
          </li>
        ))}
      </ul>
      {count > 1 && (
        <div className="mt-5 flex items-center justify-between gap-4">
          <p className="text-sm tabular-nums text-muted-foreground">
            <span aria-hidden="true">{`${index + 1} / ${count}`}</span>
            {/* Silent while it moves by itself, otherwise a screen reader would be interrupted every five seconds. */}
            <span className="sr-only" aria-live={playing ? 'off' : 'polite'}>{t(`Geseran ${index + 1} dari ${count}`, `Slide ${index + 1} of ${count}`)}</span>
          </p>
          <div className="flex gap-2">
            <Button variant="outline" size="icon" className={button} aria-label={playLabel} title={playLabel} onClick={() => setPlaying((value) => !value)}>
              {playing ? <Pause className="size-4" /> : <Play className="size-4" />}
            </Button>
            <Button variant="outline" size="icon" className={button} aria-label={t('Ulasan sebelumnya', 'Previous review')} title={t('Ulasan sebelumnya', 'Previous review')} onClick={() => goTo(index - 1)}>
              <ChevronLeft className="size-5" />
            </Button>
            <Button variant="outline" size="icon" className={button} aria-label={t('Ulasan berikutnya', 'Next review')} title={t('Ulasan berikutnya', 'Next review')} onClick={() => goTo(index + 1)}>
              <ChevronRight className="size-5" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

/** From the left edge of one card to the next. */
const stepOf = (list: HTMLUListElement) => {
  const [first, second] = Array.from(list.children) as HTMLElement[];
  return second ? second.offsetLeft - first.offsetLeft : list.clientWidth;
};
