'use client';

import { useEffect, useRef } from 'react';
import { ReviewCard, type Review } from '@/components/website/sections/ContentSections';

const SPEED = 40; // px per second

/**
 * Up to six reviews sliding in an endless loop.
 * Press or touch to stop, drag to move it by hand, let go and it slides on.
 */
export default function ReviewMarquee({ reviews }: { reviews: Review[] }) {
  const trackRef = useRef<HTMLUListElement>(null);
  const items = reviews.slice(0, 6);
  // Fewer than six reviews are repeated so one pass is always wider than the screen.
  const pass = Array.from({ length: Math.max(6, items.length) }, (_, index) => items[index % items.length]);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    let offset = 0;
    let held = false;
    let startX = 0;
    let startOffset = 0;
    let last = performance.now();
    let frame = 0;

    // The track holds the list twice; wrapping at half its width makes the loop seamless.
    const paint = () => {
      const half = track.scrollWidth / 2;
      if (half > 0) offset = ((offset % half) + half) % half;
      track.style.transform = `translate3d(${-offset}px,0,0)`;
    };
    const tick = (now: number) => {
      const seconds = Math.min((now - last) / 1000, 0.1); // a background tab must not jump
      last = now;
      if (!held) offset += SPEED * seconds;
      paint();
      frame = requestAnimationFrame(tick);
    };

    const down = (event: PointerEvent) => {
      if (event.pointerType === 'mouse') event.preventDefault(); // no text selection or native drag
      held = true;
      startX = event.clientX;
      startOffset = offset;
      track.setPointerCapture(event.pointerId);
    };
    const move = (event: PointerEvent) => {
      if (held) offset = startOffset - (event.clientX - startX);
    };
    const up = () => {
      held = false;
    };
    // A native drag (of a word or the card) would cancel the pointer and end the hand drag.
    const blockDrag = (event: DragEvent) => event.preventDefault();

    track.addEventListener('pointerdown', down);
    track.addEventListener('pointermove', move);
    track.addEventListener('pointerup', up);
    track.addEventListener('pointercancel', up);
    track.addEventListener('dragstart', blockDrag);
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      track.removeEventListener('pointerdown', down);
      track.removeEventListener('pointermove', move);
      track.removeEventListener('pointerup', up);
      track.removeEventListener('pointercancel', up);
      track.removeEventListener('dragstart', blockDrag);
    };
  }, []);

  return (
    <div className="overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_6%,black_94%,transparent)]">
      {/* touch-pan-y: a sideways swipe drags the strip, an up/down swipe still scrolls the page. */}
      <ul ref={trackRef} className="flex w-max cursor-grab touch-pan-y select-none py-1 will-change-transform active:cursor-grabbing">
        {/* The copy of the list is hidden from screen readers. */}
        {[...pass, ...pass].map((review, index) => (
          <li key={`${review.id}-${index}`} aria-hidden={index >= items.length || undefined} className="w-56 shrink-0 pr-3 sm:w-76 sm:pr-4">
            <ReviewCard review={review} compact />
          </li>
        ))}
      </ul>
    </div>
  );
}
