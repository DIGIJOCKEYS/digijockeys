'use client';

import { useLang } from '@/components/website/i18n';
import Image from 'next/image';
import { useMemo, useState, useSyncExternalStore } from 'react';
import { ArrowUpRight, BriefcaseBusiness, Images, Search, ZoomIn } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import LoadMoreGrid from '@/components/website/LoadMoreGrid';
import ImageLightboxModal from '@/components/website/sections/ImageLightboxModal';
import type { getProjects } from '@/lib/supabase/public-data';

type Project = Awaited<ReturnType<typeof getProjects>>[number];

const ALL = '__all__';
const noop = () => () => {};
const readHash = () => decodeURIComponent(window.location.hash.slice(1));

export default function PortfolioGallery({ projects = [] }: { projects?: Project[] }) {
  const { t } = useLang();
  const [selected, setSelected] = useState<Project | null>(null);
  // A link to /portfolio#<id> opens enough pages for that project to be on screen.
  const hash = useSyncExternalStore(noop, readHash, () => '');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState(ALL);
  const [fullscreenIndex, setFullscreenIndex] = useState<number | null>(null);
  const fullscreenImages = useMemo(() => {
    if (!selected) return [];
    return [
      ...(selected.cover_image ? [{ src: selected.cover_image, alt: selected.project_name }] : []),
      ...(selected.portfolio_images ?? []).map((image) => ({
        src: image.image_path,
        alt: image.alt_text || selected.project_name,
      })),
    ];
  }, [selected]);

  // ONLY real data from database. No sample data!
  const categories = useMemo(
    () => [ALL, ...Array.from(new Set(projects.map((p) => p.category).filter(Boolean)))],
    [projects]
  );

  const visible = useMemo(
    () =>
      projects.filter(
        (p) =>
          (category === ALL || p.category === category) &&
          `${p.project_name} ${p.category} ${p.description ?? ''}`
            .toLocaleLowerCase()
            .includes(query.toLocaleLowerCase())
      ),
    [projects, query, category]
  );

  if (!projects || projects.length === 0) {
    return (
      <div className="rounded-3xl border border-dashed border-border/80 bg-card/60 p-16 text-center text-muted-foreground">
        <BriefcaseBusiness className="mx-auto size-12 text-muted-foreground/60" />
        <p className="mt-4 text-lg font-bold text-foreground">{t('Belum ada portofolio yang dipublikasikan.', 'No portfolio projects published yet.')}</p>
        <p className="mt-1 text-sm">{t('Proyek-proyek terbaru kami sedang dipersiapkan untuk ditampilkan di sini.', 'Our latest projects are being prepared for this page.')}</p>
      </div>
    );
  }

  return (
    <>
      {/* Filters and Search Bar */}
      <div className="mb-10 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          {categories.map((item) => (
            <Button
              key={item}
              type="button"
              size="sm"
              variant={category === item ? 'default' : 'outline'}
              className={`h-11 rounded-full px-5 text-sm font-semibold ${
                category === item
                  ? 'bg-primary text-primary-foreground shadow-sm'
                  : 'border-border/80 hover:border-primary/40'
              }`}
              onClick={() => setCategory(item)}
            >
              {item === ALL ? t('Semua', 'All') : item}
            </Button>
          ))}
        </div>
        <div className="relative w-full sm:max-w-xs">
          <Search className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            aria-label={t('Cari proyek', 'Search projects')}
            placeholder={t('Cari nama atau jenis karya...', 'Search by name or type...')}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="h-11 rounded-full bg-card pl-10 text-sm"
          />
        </div>
      </div>

      {/* Projects Grid from Database */}
      {visible.length ? (
        <LoadMoreGrid key={`${category}|${query}|${hash}`} initial={visible.findIndex((project) => project.id === hash) + 1} className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((project) => (
              <Card
                key={project.id}
                id={project.id}
                className="card-hover-border group relative flex h-full scroll-mt-28 flex-col overflow-hidden rounded-3xl border border-border bg-card"
              >
                {project.cover_image ? (
                  <div className="relative aspect-[16/10] overflow-hidden bg-muted">
                    <Image
                      src={project.cover_image}
                      alt={`${project.project_name}, ${project.category}`}
                      fill
                      sizes="(max-width: 768px) 100vw, 33vw"
                      className="object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                    />
                    <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
                    <Badge variant="secondary" className="absolute bottom-4 left-4 rounded-full border border-white/20 bg-background/85 px-3 py-1 text-xs font-semibold backdrop-blur-md">
                      {project.category}
                    </Badge>
                  </div>
                ) : (
                  <div className="flex aspect-[16/10] items-center justify-center bg-gradient-to-br from-primary/10 via-muted to-emerald-500/10">
                    <BriefcaseBusiness className="size-10 text-primary/70" />
                  </div>
                )}

                <CardHeader className="flex-1 p-6 sm:p-7">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-[0.12em] text-brand-accent">
                      {project.category}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                      <Images className="size-3.5" />
                      {(project.portfolio_images?.length ?? 0) + (project.cover_image ? 1 : 0)}
                    </span>
                  </div>
                  <CardTitle className="pt-2 text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                    {project.project_name}
                  </CardTitle>
                  {project.description && (
                    <CardDescription className="line-clamp-3 text-sm leading-relaxed text-muted-foreground">
                      {project.description}
                    </CardDescription>
                  )}
                </CardHeader>

                <CardContent className="flex items-center justify-between gap-3 border-t border-border/60 p-6 pt-4">
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-11 rounded-full px-5 text-sm font-semibold"
                    onClick={() => setSelected(project)}
                  >
                    {t('Lihat galeri', 'View gallery')} <ArrowUpRight className="size-3.5" />
                  </Button>
                  {project.project_url && (
                    <a
                      href={project.project_url}
                      target="_blank"
                      rel="noreferrer"
                      className="link-draw inline-flex min-h-11 items-center text-sm font-semibold text-foreground"
                    >
                      {t('Buka tautan', 'Open link')}
                    </a>
                  )}
                </CardContent>
              </Card>
          ))}
        </LoadMoreGrid>
      ) : (
        <div className="rounded-3xl border border-dashed border-border/80 bg-card/60 px-6 py-20 text-center">
          <p className="text-lg font-bold text-foreground">{t('Belum ada proyek yang cocok', 'No matching projects')}</p>
          <p className="mt-2 text-sm text-muted-foreground">{t('Coba gunakan kata kunci pencarian atau kategori lainnya.', 'Try another keyword or category.')}</p>
        </div>
      )}

      {/* Lightbox Dialog for Project Gallery */}
      <Dialog open={!!selected} onOpenChange={(open) => !open && setSelected(null)}>
        <DialogContent className="max-h-[92vh] max-w-4xl overflow-y-auto rounded-3xl p-6 sm:p-8">
          {selected && (
            <div>
              <DialogHeader>
                <Badge variant="secondary" className="w-fit rounded-full bg-primary/10 px-3 py-1 text-xs font-bold text-primary">
                  {selected.category}
                </Badge>
                <DialogTitle className="pt-2 text-2xl font-extrabold tracking-tight sm:text-3xl">
                  {selected.project_name}
                </DialogTitle>
                <DialogDescription className="text-sm leading-relaxed text-muted-foreground">
                  {selected.description || t('Galeri dokumentasi proyek DigiJockeys. Klik gambar untuk melihat layar penuh.', 'DigiJockeys project gallery. Click an image to view it full screen.')}
                </DialogDescription>
              </DialogHeader>

              {/* Clickable Gallery Grid */}
              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                {selected.cover_image && (
                  <div
                    onClick={() => setFullscreenIndex(0)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(event) => (event.key === 'Enter' || event.key === ' ') && setFullscreenIndex(0)}
                    aria-label={t(`Buka gambar ${selected.project_name} layar penuh`, `Open ${selected.project_name} image full screen`)}
                    className="group relative aspect-video cursor-zoom-in overflow-hidden rounded-2xl border border-border bg-muted shadow-sm transition-all hover:border-primary/50"
                  >
                    <Image
                      src={selected.cover_image}
                      alt={selected.project_name}
                      fill
                      sizes="(max-width: 768px) 100vw, 50vw"
                      className="object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                    <div className="absolute bottom-2.5 right-2.5 flex items-center gap-1 rounded-full bg-black/75 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-md opacity-90 transition-opacity group-hover:opacity-100">
                      <ZoomIn className="size-3" />
                      <span>{t('Layar Penuh', 'Full screen')}</span>
                    </div>
                  </div>
                )}
                {selected.portfolio_images?.map((image, index) => (
                  <div
                    key={image.id}
                    onClick={() => setFullscreenIndex((selected.cover_image ? 1 : 0) + index)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(event) => (event.key === 'Enter' || event.key === ' ') && setFullscreenIndex((selected.cover_image ? 1 : 0) + index)}
                    aria-label={t(`Buka gambar ${index + 1} ${selected.project_name} layar penuh`, `Open ${selected.project_name} image ${index + 1} full screen`)}
                    className="group relative aspect-video cursor-zoom-in overflow-hidden rounded-2xl border border-border bg-muted shadow-sm transition-all hover:border-primary/50"
                  >
                    <Image
                      src={image.image_path}
                      alt={image.alt_text || selected.project_name}
                      fill
                      sizes="(max-width: 768px) 100vw, 50vw"
                      className="object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                    <div className="absolute bottom-2.5 right-2.5 flex items-center gap-1 rounded-full bg-black/75 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-md opacity-90 transition-opacity group-hover:opacity-100">
                      <ZoomIn className="size-3" />
                      <span>{t('Layar Penuh', 'Full screen')}</span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Modal footer action */}
              <div className="mt-8 flex items-center justify-between border-t border-border/60 pt-5">
                <p className="text-xs text-muted-foreground">{t('Proyek dikerjakan secara profesional oleh tim DigiJockeys.', 'Built by the DigiJockeys team.')}</p>
                <Button
                  variant="outline"
                  size="sm"
                  className="h-11 rounded-full px-5 text-sm"
                  onClick={() => setSelected(null)}
                >
                  {t('Tutup galeri', 'Close gallery')}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Fullscreen Lightbox Modal */}
      <ImageLightboxModal
        isOpen={fullscreenIndex !== null}
        onClose={() => setFullscreenIndex(null)}
        images={fullscreenImages}
        index={fullscreenIndex ?? 0}
        onIndexChange={setFullscreenIndex}
      />
    </>
  );
}
