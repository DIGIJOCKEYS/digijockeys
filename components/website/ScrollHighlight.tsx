'use client';

import { useRef } from 'react';
import { motion, useScroll, useTransform, type MotionValue } from '@/lib/motion';
import { useLang } from '@/components/website/i18n';

function Word({ word, progress, range }: { word: string; progress: MotionValue<number>; range: [number, number] }) {
  const opacity = useTransform(progress, range, [0.22, 1]);
  return (
    <>
      <motion.span style={{ opacity }}>{word}</motion.span>{' '}
    </>
  );
}

/** A statement whose words light up one by one while it crosses the viewport. */
export default function ScrollHighlight({ id, en, className = '' }: { id: string; en: string; className?: string }) {
  const { lang } = useLang();
  const ref = useRef<HTMLParagraphElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 0.85', 'end 0.45'] });
  const words = (lang === 'en' ? en : id).split(' ');

  return (
    <p ref={ref} className={className}>
      {words.map((word, index) => (
        <Word key={`${lang}-${index}`} word={word} progress={scrollYProgress} range={[index / words.length, (index + 1) / words.length]} />
      ))}
    </p>
  );
}
