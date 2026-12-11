'use client';

import { useLang } from '@/components/website/i18n';
import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowUpRight, Calendar, CheckCircle2, Eye, Images, ShieldCheck, ZoomIn } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Reveal } from '@/components/website/Motion';
import ImageLightboxModal from '@/components/website/sections/ImageLightboxModal';
import { extractServiceName } from '@/lib/supabase/client-utils';
import type { getProofs } from '@/lib/supabase/public-data';

type Proof = Awaited<ReturnType<typeof getProofs>>[number];

export default function ProofGallery({ proofs = [] }: { proofs?: Proof[] }) {
  const { t, lang } = useLang();
  const [selectedProof, setSelectedProof] = useState<Proof | null>(null);
  const [fullscreenImage, setFullscreenImage] = useState<string | null>(null);

  if (!proofs || proofs.length === 0) {
    return (
      <div className="rounded-3xl border border-dashed border-border/80 bg-card/60 p-12 text-center text-muted-foreground">
        <Images className="mx-auto size-10 text-muted-foreground/60" />
        <p className="mt-3 font-semibold text-foreground">{t('Belum ada bukti pengerjaan yang dipublikasikan.', 'No proof of work published yet.')}</p>
        <p className="mt-1 text-sm">{t('Dokumentasi pengerjaan proyek terbaru akan segera ditampilkan di sini.', 'Documentation of recent projects will appear here soon.')}</p>
      </div>
    );
  }

  return (
    <>
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {proofs.map((proof, index) => {
          const serviceName = extractServiceName(proof.services);
          const formattedDate = proof.proof_date
            ? new Date(`${proof.proof_date}T00:00:00`).toLocaleDateString(lang === 'en' ? 'en-GB' : 'id-ID', {
                year: 'numeric',
                month: 'long',
                day: 'numeric',
              })
            : null;

          return (
            <Reveal key={proof.id} delay={index * 0.06} className="h-full">
              <Card
                role="button"
                tabIndex={0}
                aria-label={t(`Lihat detail bukti ${serviceName}`, `View proof details: ${serviceName}`)}
                onClick={() => setSelectedProof(proof)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    setSelectedProof(proof);
                  }
                }}
                className="card-hover-border group relative flex h-full cursor-pointer flex-col overflow-hidden rounded-3xl border border-border bg-card"
              >
                {/* Image container */}
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-muted">
                  <Image
                    src={proof.image_path}
                    alt={proof.description || t(`Bukti pengerjaan ${serviceName}`, `Proof of work: ${serviceName}`)}
                    fill
                    sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                    className="object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                  />
                  <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-60 transition-opacity group-hover:opacity-80" />

                  {/* Service badge */}
                  <div className="absolute left-4 top-4">
                    <Badge variant="secondary" className="rounded-full border border-white/20 bg-background/85 px-3 py-1 text-xs font-semibold backdrop-blur-md">
                      {serviceName}
                    </Badge>
                  </div>

                  {/* Quick view indicator */}
                  <div className="absolute bottom-3 right-3 flex size-9 items-center justify-center rounded-full bg-white/90 text-primary opacity-0 shadow-md backdrop-blur-md transition-all duration-300 group-hover:opacity-100">
                    <Eye className="size-4" />
                  </div>
                </div>

                {/* Content */}
                <CardContent className="flex flex-1 flex-col justify-between p-5 sm:p-6">
                  <div>
                    {formattedDate && (
                      <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                        <Calendar className="size-3.5 text-brand-accent" />
                        <span>{formattedDate}</span>
                      </div>
                    )}
                    <p className="mt-2.5 line-clamp-3 text-sm leading-relaxed text-foreground/85">{proof.description || t(`Bukti pengerjaan ${serviceName}.`, `Proof of work: ${serviceName}.`)}</p>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-border/60 pt-4 text-xs font-semibold text-foreground">
                    <span className="flex items-center gap-1.5">
                      <ShieldCheck className="size-4 text-emerald-600 dark:text-emerald-400" />
                      {t('Bukti', 'Proof')}
                    </span>
                    <span className="flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
                      {t('Lihat detail', 'View details')} <ArrowUpRight className="size-3.5" />
                    </span>
                  </div>
                </CardContent>
              </Card>
            </Reveal>
          );
        })}
      </div>

      {/* Lightbox Modal Dialog */}
      <Dialog open={!!selectedProof} onOpenChange={(open) => !open && setSelectedProof(null)}>
        <DialogContent className="max-h-[92vh] max-w-3xl overflow-y-auto rounded-3xl p-6 sm:p-8">
          {selectedProof && (
            <div>
              <DialogHeader>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="secondary" className="rounded-full bg-primary/10 px-3 py-1 text-xs font-bold text-primary">
                    {extractServiceName(selectedProof.services)}
                  </Badge>
                  {selectedProof.proof_date && (
                    <span className="text-xs text-muted-foreground">
                      {t('Diselesaikan pada', 'Completed on')}{' '}
                      {new Date(`${selectedProof.proof_date}T00:00:00`).toLocaleDateString(lang === 'en' ? 'en-GB' : 'id-ID', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                      })}
                    </span>
                  )}
                </div>
                <DialogTitle className="mt-3 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">{t('Detail Bukti Pengerjaan', 'Proof of work details')}</DialogTitle>
                <DialogDescription className="text-sm text-muted-foreground">{t('Dokumentasi langsung dari hasil kerja dan serah terima proyek pelanggan DigiJockeys. Klik gambar untuk melihat layar penuh.', 'Documentation straight from DigiJockeys customer handovers. Click the image to view it full screen.')}</DialogDescription>
              </DialogHeader>

              {/* Large Image Preview with Click-to-Fullscreen */}
              <div
                role="button"
                tabIndex={0}
                aria-label={t('Buka gambar layar penuh', 'Open image full screen')}
                onKeyDown={(event) => (event.key === 'Enter' || event.key === ' ') && setFullscreenImage(selectedProof.image_path)}
                onClick={() => setFullscreenImage(selectedProof.image_path)}
                className="group relative mt-6 aspect-[16/10] w-full cursor-zoom-in overflow-hidden rounded-2xl border border-border bg-muted shadow-sm transition-all hover:border-primary/50 hover:shadow-lg"
              >
                <Image
                  src={selectedProof.image_path}
                  alt={selectedProof.description || t('Bukti pengerjaan DigiJockeys', 'DigiJockeys proof of work')}
                  fill
                  sizes="(max-width: 900px) 100vw, 850px"
                  className="object-contain transition-transform duration-300 group-hover:scale-[1.02]"
                />
                <div className="absolute bottom-3 right-3 flex items-center gap-1.5 rounded-full bg-black/75 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-md opacity-90 transition-opacity group-hover:opacity-100">
                  <ZoomIn className="size-3.5" />
                  <span>{t('Klik Layar Penuh', 'Full screen')}</span>
                </div>
              </div>

              {/* Details & verification */}
              <div className="mt-6 rounded-2xl border border-border/70 bg-muted/30 p-5">
                <h4 className="text-xs font-bold uppercase tracking-wider text-primary">{t('Keterangan Pengerjaan', 'Work notes')}</h4>
                <p className="mt-2 text-sm leading-relaxed text-foreground/90 sm:text-base">
                  {selectedProof.description || t(`Pekerjaan layanan ${extractServiceName(selectedProof.services)} telah diperiksa, diselesaikan, dan disetujui sesuai dengan kesepakatan bersama klien.`, `The ${extractServiceName(selectedProof.services)} work was checked, completed and approved as agreed with the client.`)}
                </p>
                <div className="mt-4 flex flex-wrap items-center gap-4 text-xs font-medium text-muted-foreground border-t border-border/60 pt-3">
                  <span className="inline-flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
                    <CheckCircle2 className="size-4" /> {t('Kualitas & orisinalitas terjamin', 'Quality & originality assured')}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <ShieldCheck className="size-4 text-brand-accent" /> {t('Transparansi penuh', 'Full transparency')}
                  </span>
                </div>
              </div>

              {/* CTA in Dialog */}
              <div className="mt-6 flex flex-wrap items-center justify-end gap-3 border-t border-border/60 pt-5">
                <Button variant="outline" className="rounded-xl text-xs" onClick={() => setSelectedProof(null)}>
                  {t('Tutup', 'Close')}
                </Button>
                <Button render={<Link href="/contact" />} className="rounded-xl bg-primary text-xs font-semibold text-primary-foreground hover:bg-primary/95" onClick={() => setSelectedProof(null)}>
                  {t('Konsultasikan proyek serupa', 'Discuss a similar project')}
                  <ArrowUpRight className="size-4" />
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Fullscreen Lightbox Modal */}
      <ImageLightboxModal isOpen={!!fullscreenImage} onClose={() => setFullscreenImage(null)} src={fullscreenImage} alt={t('Bukti pengerjaan layar penuh', 'Proof of work, full screen')} />
    </>
  );
}
