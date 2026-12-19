'use client';

import Link from 'next/link';
import { useRef } from 'react';
import { motion, useScroll, useTransform, type MotionValue } from '@/lib/motion';
import { useLang } from '@/components/website/i18n';

// Keep in step with the FAQ and the terms (lib/site-content.ts and /admin/pages).
const steps = [
  {
    title: { id: 'Konsultasi gratis', en: 'Free consultation' },
    text: { id: 'Ceritakan kebutuhan Anda lewat WhatsApp.', en: 'Tell us what you need on WhatsApp.' },
  },
  {
    title: { id: 'Sepakat dan DP 50%', en: 'Agreement and 50% deposit' },
    text: { id: 'Isi pekerjaan, harga, dan waktunya disepakati dulu.', en: 'We agree on the work, price and timeline first.' },
  },
  {
    title: { id: 'Pengerjaan dan revisi', en: 'Work and revisions' },
    text: { id: 'Revisi gratis selama sesuai kesepakatan.', en: 'Revisions within the agreement are free.' },
  },
  {
    title: { id: 'Selesai dan pelunasan', en: 'Finish and final payment' },
    text: { id: 'Sisa 50% dibayar setelah pekerjaan selesai.', en: 'You pay the remaining 50% once the work is finished.' },
  },
];

function Step({ step, index, progress }: { step: (typeof steps)[number]; index: number; progress: MotionValue<number> }) {
  const { t } = useLang();
  // The last step is full a little before the pin lets go.
  const start = (index / steps.length) * 0.92;
  const fill = useTransform(progress, [start, start + 0.23], [0, 1]);
  const lit = useTransform(progress, [start - 0.06, start], [index ? 0.4 : 1, 1]);
  return (
    <motion.li className="pin-step relative pl-8 md:border-t-2 md:border-brand-accent md:pl-0 md:pt-5" style={{ '--fill': fill, '--lit': lit } as object}>
      <span aria-hidden="true" className="absolute inset-y-0 left-0 w-1.5 overflow-hidden rounded-full bg-foreground/10 md:hidden">
        <span className="pin-fill block size-full origin-top rounded-full bg-brand-accent" />
      </span>
      <div className="pin-text">
        <h3 className="flex items-baseline gap-2.5 text-xl font-bold tracking-tight text-foreground md:flex-col md:gap-2 md:text-lg">
          <span aria-hidden="true" className="font-mono text-sm font-normal text-muted-foreground">0{index + 1}</span>
          {t(step.title.id, step.title.en)}
        </h3>
        <p className="mt-1.5 text-[15px] leading-relaxed text-muted-foreground md:mt-2">{t(step.text.id, step.text.en)}</p>
      </div>
    </motion.li>
  );
}

/** Four steps. On phones the section pins while a bar fills step by step (CSS in globals.css); from md up they sit side by side. */
export default function HowItWorks() {
  const { t } = useLang();
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 64px', 'end end'] });
  return (
    <section id="cara-kerja" aria-labelledby="steps-title" className="scroll-mt-16 border-t border-border">
      <div ref={ref} className="pin-track">
        <div className="pin-view container-site py-8 md:py-20">
          <h2 id="steps-title" className="text-[clamp(1.85rem,3.6vw,2.75rem)] font-bold leading-[1.1] tracking-[-0.03em] text-foreground">
            {t('Cara kerjanya', 'How it works')}
          </h2>
          <ol className="mt-6 grid gap-4 md:mt-10 md:grid-cols-2 md:gap-8 lg:grid-cols-4">
            {steps.map((step, index) => (
              <Step key={step.title.id} step={step} index={index} progress={scrollYProgress} />
            ))}
          </ol>
          <p className="mt-6 text-[15px] text-muted-foreground">
            {t('Aturan lengkapnya ada di', 'Full rules are in the')}{' '}
            <Link href="/syarat-layanan" className="font-semibold text-foreground underline underline-offset-4">
              {t('syarat layanan', 'terms of service')}
            </Link>
            .
          </p>
        </div>
      </div>
    </section>
  );
}
