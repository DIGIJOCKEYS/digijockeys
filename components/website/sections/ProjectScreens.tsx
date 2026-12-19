'use client';

import Image from 'next/image';
import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import ImageLightboxModal from '@/components/website/sections/ImageLightboxModal';
import { useLang } from '@/components/website/i18n';

const FIRST = 3;

/** Project screenshots: the first one wide, the rest in two columns, three until asked for more. Each opens full screen. */
export default function ProjectScreens({ name, images }: { name: string; images: string[] }) {
  const { t } = useLang();
  const [open, setOpen] = useState<number | null>(null);
  const [all, setAll] = useState(false);
  const gallery = images.map((src, index) => ({ src, alt: t(`Tampilan ${index + 1} ${name}`, `${name}, screen ${index + 1}`) }));

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2 sm:gap-5">
        {gallery.slice(0, all ? undefined : FIRST).map((image, index) => (
          <button
            key={image.src}
            type="button"
            onClick={() => setOpen(index)}
            aria-label={t(`Buka layar penuh: ${image.alt}`, `Open full screen: ${image.alt}`)}
            className={`card-hover-border relative aspect-[1800/820] cursor-zoom-in overflow-hidden rounded-2xl border border-border bg-muted sm:rounded-3xl ${index === 0 ? 'sm:col-span-2' : ''} ${index >= FIRST ? 'enter' : ''}`}
          >
            <Image src={image.src} alt={image.alt} fill loading={index === 0 ? 'eager' : 'lazy'} sizes={index === 0 ? '(max-width: 1280px) 100vw, 1200px' : '(max-width: 640px) 100vw, 50vw'} className="object-cover object-top" />
          </button>
        ))}
      </div>
      {!all && gallery.length > FIRST && (
        <div className="mt-8 flex justify-center">
          <Button variant="outline" onClick={() => setAll(true)} className="h-12 rounded-full bg-transparent px-6 text-[15px] font-semibold">
            {t('Lihat semua gambar', 'Show all images')}
            <span className="text-muted-foreground">({gallery.length})</span>
            <ChevronDown className="size-4" />
          </Button>
        </div>
      )}
      <ImageLightboxModal isOpen={open !== null} onClose={() => setOpen(null)} images={gallery} index={open ?? 0} onIndexChange={setOpen} />
    </>
  );
}
