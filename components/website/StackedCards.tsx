'use client';

import { Children, useRef, type CSSProperties, type ReactNode } from 'react';
import { motion, useScroll, useTransform, type MotionValue } from '@/lib/motion';

function Card({ index, count, progress, children }: { index: number; count: number; progress: MotionValue<number>; children: ReactNode }) {
  // Shrinks a little for every card that lands on top of it.
  const scale = useTransform(progress, [index / count, 1], [1, 1 - (count - 1 - index) * 0.04]);
  return (
    <li className="stack-card" style={{ '--index': index } as CSSProperties}>
      <motion.div className="stack-card-inner h-full" style={{ '--scale': scale } as object}>
        {children}
      </motion.div>
    </li>
  );
}

/** Phones: each card sticks below the header and the next one slides over it (CSS in globals.css). From md up a normal three-column grid. */
export default function StackedCards({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLUListElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 80px', 'end 0.7'] });
  const cards = Children.toArray(children);
  return (
    <ul ref={ref} className="flex flex-col gap-6 max-md:after:h-16 max-md:after:content-[''] md:grid md:grid-cols-3 md:gap-5">
      {cards.map((card, index) => (
        <Card key={index} index={index} count={cards.length} progress={scrollYProgress}>{card}</Card>
      ))}
    </ul>
  );
}
