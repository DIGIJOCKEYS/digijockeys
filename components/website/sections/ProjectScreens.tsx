'use client';

import Image from 'next/image';
import { useState } from 'react';
import ImageLightboxModal from '@/components/website/sections/ImageLightboxModal';
import { useLang } from '@/components/website/i18n';

/** Project screenshots: the first one wide, the rest in two columns. Each opens full screen. */
export default function ProjectScreens({ name, images }: { name: string; images: string[] }) {
  const { t } = useLang();
  const [open, setOpen] = useState<number | null>(null);
  const gallery = images.map((src, index) => ({ src, alt: t(`Tampilan ${index + 1} ${name}`, `${name}, screen ${index + 1}`) }));

  return (
    <>
      <div className="grid gap-5 sm:grid-cols-2">
        {gallery.map((image, index) => (
          <button
            key={image.src}
            type="button"
            onClick={() => setOpen(index)}
            aria-label={t(`Buka layar penuh: ${image.alt}`, `Open full screen: ${image.alt}`)}
            className={`card-hover-border relative aspect-[1800/820] cursor-zoom-in overflow-hidden rounded-2xl border border-border bg-muted sm:rounded-3xl ${index === 0 ? 'sm:col-span-2' : ''}`}
          >
            <Image src={image.src} alt={image.alt} fill loading={index === 0 ? 'eager' : 'lazy'} sizes={index === 0 ? '(max-width: 1280px) 100vw, 1200px' : '(max-width: 640px) 100vw, 50vw'} className="object-cover object-top" />
          </button>
        ))}
      </div>
      <ImageLightboxModal isOpen={open !== null} onClose={() => setOpen(null)} images={gallery} index={open ?? 0} onIndexChange={setOpen} />
    </>
  );
}
