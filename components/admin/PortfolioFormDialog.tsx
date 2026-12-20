'use client';
/* eslint-disable @next/next/no-img-element -- previews of files picked on this device (blob: URLs), which next/image cannot load or optimize. */

import { useEffect, useMemo, useState } from 'react';
import { LoaderCircle, Plus, Save, X } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';

import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { notify } from '@/components/shared/ActionToast';
import ContentItemsEditor from '@/components/admin/ContentItemsEditor';
import TechIcon from '@/components/shared/TechIcon';
import { PROJECT_CATEGORIES, parseProjectDetails, type ProjectDetails } from '@/lib/projects';
import { TECHNOLOGIES } from '@/lib/tech';
import { useObjectUrls } from '@/lib/use-object-urls';

type PortfolioStatus = 'Published' | 'Draft';

export interface PortfolioFormData {
  name: string;
  thumbnail: string;
  description: string;
  projectUrl: string;
  status: PortfolioStatus;
  details: ProjectDetails;
  thumbnailFile?: File | null;
  galleryFiles?: File[];
  galleryPaths?: string[];
}

interface PortfolioFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (data: PortfolioFormData) => Promise<boolean>;
  initialData?: PortfolioFormData | null;
  saving: boolean;
}

const emptyForm: PortfolioFormData = {
  name: '',
  thumbnail: '',
  description: '',
  projectUrl: '',
  status: 'Draft',
  details: parseProjectDetails(null),
};

const chipClass = (selected: boolean) => `inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-xs outline-none focus-visible:ring-3 focus-visible:ring-ring/50 ${selected ? 'border-primary bg-primary/10 font-semibold text-foreground' : 'border-border text-muted-foreground hover:text-foreground'}`;

/** The story in three short texts: on the cards and on the project's own page. */
const storyFields = [
  { key: 'problem', label: 'Masalah klien', placeholder: 'mis. Stok dan penjualan dicatat di tempat berbeda.' },
  { key: 'solution', label: 'Solusi', placeholder: 'mis. Satu sistem untuk stok, penjualan, dan laporan.' },
  { key: 'result', label: 'Hasil', placeholder: 'mis. Laporan bisa diunduh kapan saja.' },
] as const;

const isListed = (name: string) => TECHNOLOGIES.some((tech) => tech.name === name);

export default function PortfolioFormDialog({ open, onOpenChange, onSubmit, initialData, saving }: PortfolioFormDialogProps) {
  const [form, setForm] = useState<PortfolioFormData>(emptyForm);
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);
  const [galleryFiles, setGalleryFiles] = useState<File[]>([]);
  const [thumbnailPreview] = useObjectUrls(useMemo(() => [thumbnailFile], [thumbnailFile]));
  const galleryPreviews = useObjectUrls(galleryFiles);
  const [imageError, setImageError] = useState('');
  // Technologies without a button, as typed; joined with the picked ones on save.
  const [otherTech, setOtherTech] = useState('');
  const details = form.details;
  const setDetails = (change: Partial<ProjectDetails>) => setForm((current) => ({ ...current, details: { ...current.details, ...change } }));

  const isEditing = Boolean(initialData);

  useEffect(() => {
    if (open) {
      const timer = window.setTimeout(() => { const next = initialData ?? emptyForm; setForm(next); setOtherTech(next.details.technologies.filter((name) => !isListed(name)).join(', ')); setThumbnailFile(null); setGalleryFiles([]); }, 0);
      return () => window.clearTimeout(timer);
    }
  }, [open, initialData]);

  const handleNameChange = (name: string) => setForm((current) => ({ ...current, name }));

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!form.thumbnail && !thumbnailFile) { setImageError('Unggah thumbnail proyek terlebih dahulu.'); return; }
    const saved = await onSubmit({
      ...form,
      name: form.name.trim(),
      thumbnail: form.thumbnail.trim(),
      description: form.description.trim(),
      projectUrl: form.projectUrl.trim(),
      details: { ...details, technologies: [...new Set([...details.technologies.filter(isListed), ...otherTech.split(',').map((name) => name.trim()).filter(Boolean)])] },
      thumbnailFile,
      galleryFiles,
      galleryPaths: form.galleryPaths ?? [],
    });

    if (saved) onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange} disablePointerDismissal>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{isEditing ? 'Ubah Proyek Portofolio' : 'Tambah Proyek Baru'}</DialogTitle>

          <DialogDescription>{isEditing ? 'Perbarui informasi proyek portofolio Anda.' : 'Tambahkan proyek baru ke portofolio DigiJockeys Anda.'}</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Project Name */}
          <div className="space-y-2">
            <Label htmlFor="portfolio-name">Nama Proyek</Label>
            <Input id="portfolio-name" placeholder="mis. Situs Perusahaan" value={form.name} onChange={(event) => handleNameChange(event.target.value)} required />
          </div>

          {/* Categories: the filter on the portfolio page */}
          <fieldset className="space-y-2">
            <legend className="text-sm font-medium">Kategori</legend>
            <div className="flex flex-wrap gap-1.5">
              {PROJECT_CATEGORIES.map(({ id }) => {
                const selected = details.categories.includes(id);
                return (
                  <button key={id} type="button" aria-pressed={selected} className={chipClass(selected)} onClick={() => setDetails({ categories: selected ? details.categories.filter((item) => item !== id) : [...details.categories, id] })}>
                    {id}
                  </button>
                );
              })}
            </div>
            <p className="text-xs text-muted-foreground">Boleh lebih dari satu. Dipakai untuk filter di halaman portofolio. Kosongkan untuk proyek desain.</p>
          </fieldset>

          {/* Description */}
          <div className="space-y-2">
            <Label htmlFor="portfolio-description">Deskripsi</Label>
            <Textarea
              id="portfolio-description"
              placeholder="Jelaskan proyek ini..."
              value={form.description}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  description: event.target.value,
                }))
              }
              rows={4}
            />
          </div>

          {/* Project story: shown on the project's own page */}
          <fieldset className="space-y-4 rounded-lg border border-border p-4">
            <legend className="px-1 text-sm font-semibold">Cerita proyek</legend>
            <p className="text-xs text-muted-foreground">Tampil di halaman proyek. Kosongkan isian yang tidak ingin ditampilkan.</p>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="portfolio-type">Jenis</Label>
                <Input id="portfolio-type" value={details.type} maxLength={80} placeholder="mis. Aplikasi web internal" onChange={(event) => setDetails({ type: event.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="portfolio-users">Pengguna</Label>
                <Input id="portfolio-users" value={details.users} maxLength={150} placeholder="mis. Admin, kasir" onChange={(event) => setDetails({ users: event.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="portfolio-role">Peran DigiJockeys</Label>
                <Input id="portfolio-role" value={details.role} maxLength={150} placeholder="mis. Desain, pembuatan, pemasangan" onChange={(event) => setDetails({ role: event.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="portfolio-duration">Durasi pengerjaan</Label>
                <Input id="portfolio-duration" value={details.duration} maxLength={80} placeholder="mis. 1 bulan" onChange={(event) => setDetails({ duration: event.target.value })} />
              </div>
            </div>
            {storyFields.map(({ key, label, placeholder }) => (
              <div key={key} className="space-y-1.5">
                <Label htmlFor={`portfolio-${key}`}>{label}</Label>
                <Textarea id={`portfolio-${key}`} value={details[key]} maxLength={400} rows={2} placeholder={placeholder} onChange={(event) => setDetails({ [key]: event.target.value })} />
              </div>
            ))}

            <div className="space-y-2">
              <p id="portfolio-tech" className="text-sm font-medium">Teknologi</p>
              <div role="group" aria-labelledby="portfolio-tech" className="flex flex-wrap gap-1.5">
                {TECHNOLOGIES.map(({ name }) => {
                  const selected = details.technologies.includes(name);
                  return (
                    <button
                      key={name}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => setDetails({ technologies: selected ? details.technologies.filter((item) => item !== name) : [...details.technologies, name] })}
                      className={chipClass(selected)}
                    >
                      <TechIcon name={name} className="size-3.5" />
                      {name}
                    </button>
                  );
                })}
              </div>
              <Label htmlFor="portfolio-other-tech" className="pt-1 text-xs text-muted-foreground">Teknologi lain, pisahkan dengan koma</Label>
              <Input id="portfolio-other-tech" value={otherTech} maxLength={200} placeholder="mis. Prisma, Midtrans" onChange={(event) => setOtherTech(event.target.value)} />
            </div>

            <div className="space-y-2">
              <p className="text-sm font-medium">Yang kami kerjakan</p>
              <ContentItemsEditor id="portfolio-feature" items={details.features} onChange={(features) => setDetails({ features })} addLabel="Tambah poin" />
            </div>

            <div className="space-y-2">
              <p className="text-sm font-medium">Data singkat</p>
              <p className="text-xs text-muted-foreground">Data yang aman ditampilkan, mis. Hak akses: 3 peran, Format laporan: Excel. Jangan isi data asli klien.</p>
              <ContentItemsEditor id="portfolio-fact" items={details.facts} onChange={(facts) => setDetails({ facts })} titleLabel="Nama data" textLabel="Isi" addLabel="Tambah data" />
            </div>

            <label className="flex min-h-11 items-center gap-3 text-sm">
              <input type="checkbox" checked={details.confidential} onChange={(event) => setDetails({ confidential: event.target.checked })} className="size-4 accent-primary" />
              Proyek rahasia: tampilkan label bahwa detail teknis hanya dibahas secara privat
            </label>

            <details>
              <summary className="cursor-pointer text-sm text-muted-foreground hover:text-foreground">Versi Inggris (opsional)</summary>
              <div className="mt-3 space-y-3">
                <Input aria-label="Nama Proyek (Inggris)" placeholder="Nama Proyek (Inggris)" value={details.title_en} maxLength={150} onChange={(event) => setDetails({ title_en: event.target.value })} />
                <Textarea aria-label="Deskripsi (Inggris)" placeholder="Deskripsi (Inggris)" value={details.description_en} maxLength={3000} rows={3} onChange={(event) => setDetails({ description_en: event.target.value })} />
                <Input aria-label="Jenis (Inggris)" placeholder="Jenis (Inggris)" value={details.type_en} maxLength={80} onChange={(event) => setDetails({ type_en: event.target.value })} />
                <Input aria-label="Pengguna (Inggris)" placeholder="Pengguna (Inggris)" value={details.users_en} maxLength={150} onChange={(event) => setDetails({ users_en: event.target.value })} />
                <Input aria-label="Peran DigiJockeys (Inggris)" placeholder="Peran DigiJockeys (Inggris)" value={details.role_en} maxLength={150} onChange={(event) => setDetails({ role_en: event.target.value })} />
                <Input aria-label="Durasi pengerjaan (Inggris)" placeholder="Durasi pengerjaan (Inggris)" value={details.duration_en} maxLength={80} onChange={(event) => setDetails({ duration_en: event.target.value })} />
                {storyFields.map(({ key, label }) => (
                  <Textarea key={key} aria-label={`${label} (Inggris)`} placeholder={`${label} (Inggris)`} value={details[`${key}_en`]} maxLength={400} rows={2} onChange={(event) => setDetails({ [`${key}_en`]: event.target.value })} />
                ))}
              </div>
            </details>
          </fieldset>

          {/* Thumbnail upload */}
          <div className="space-y-2">
            <Label htmlFor="portfolio-thumbnail">Thumbnail Proyek</Label>
            <Input
              id="portfolio-thumbnail"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(event) => { const file = event.target.files?.[0] ?? null; if (file && (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 20 * 1024 * 1024)) { setImageError('Pilih gambar JPG, PNG, atau WEBP maksimal 20 MB.'); notify('Thumbnail must be JPG, PNG, or WEBP and no larger than 20 MB.', 'error'); event.currentTarget.value = ''; return; } setImageError(''); setThumbnailFile(file); if (file) setForm((current) => ({ ...current, thumbnail: current.thumbnail || 'new-image' })); event.currentTarget.value = ''; }}
            />

            {form.thumbnail && (
              <div className="overflow-hidden rounded-lg border border-border bg-muted">
                <img
                  src={thumbnailPreview ?? form.thumbnail}
                  alt="Pratinjau thumbnail portofolio"
                  className="h-40 w-full object-cover"
                  onError={(event) => {
                    event.currentTarget.style.display = 'none';
                  }}
                  onLoad={(event) => {
                    event.currentTarget.style.display = 'block';
                  }}
                />
              </div>
            )}

            <p className="text-xs text-muted-foreground">Unggah gambar JPG, PNG, atau WEBP, maksimal 20 MB. Gambar dikompres sebelum diunggah.</p>
            {imageError && <p role="alert" className="text-xs text-destructive">{imageError}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="portfolio-gallery">Galeri Proyek</Label>
            <Input id="portfolio-gallery" type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={(event) => { const files = Array.from(event.target.files ?? []); const valid = files.filter((file) => ['image/jpeg', 'image/png', 'image/webp'].includes(file.type) && file.size <= 20 * 1024 * 1024); if (valid.length !== files.length) { setImageError('Hanya foto JPG, PNG, atau WEBP maksimal 20 MB yang bisa ditambahkan.'); notify('Some photos were skipped. Use JPG, PNG, or WEBP images up to 20 MB each.', 'error'); } setGalleryFiles((current) => [...current, ...valid]); event.currentTarget.value = ''; }} />
            <p className="text-xs text-muted-foreground">Tambahkan beberapa foto untuk galeri di halaman detail.</p>
            <div className="flex flex-wrap gap-2">
              {(form.galleryPaths ?? []).map((path, index) => <div key={`${path}-${index}`} className="relative size-16 overflow-hidden rounded-md border"><img src={path} alt={`Foto galeri ${index + 1}`} className="size-full object-cover" /><button type="button" className="absolute right-0 top-0 rounded-bl bg-background/90 p-1" onClick={() => setForm((current) => ({ ...current, galleryPaths: (current.galleryPaths ?? []).filter((_, itemIndex) => itemIndex !== index) }))} aria-label="Hapus foto galeri"><X className="size-3" /></button></div>)}
              {galleryFiles.map((file, index) => <div key={`${file.name}-${index}`} className="relative size-16 overflow-hidden rounded-md border"><img src={galleryPreviews[index] ?? undefined} alt={file.name} className="size-full object-cover" /><button type="button" className="absolute right-0 top-0 rounded-bl bg-background/90 p-1" onClick={() => setGalleryFiles((current) => current.filter((_, itemIndex) => itemIndex !== index))} aria-label="Hapus foto terpilih"><X className="size-3" /></button></div>)}
            </div>
          </div>

          {/* Project URL */}
          <div className="space-y-2">
            <Label htmlFor="portfolio-url">URL Proyek</Label>
            <Input
              id="portfolio-url"
              type="url"
              placeholder="https://contoh.com"
              value={form.projectUrl}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  projectUrl: event.target.value,
                }))
              }
            />
          </div>

          {/* Status */}
          <div className="space-y-2">
            <Label htmlFor="portfolio-status">Status</Label>
            <select
              id="portfolio-status"
              value={form.status}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  status: event.target.value as PortfolioStatus,
                }))
              }
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30"
            >
              <option value="Draft">Draf</option>
              <option value="Published">Dipublikasikan</option>
            </select>
          </div>

          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Batal
            </Button>

            <Button type="submit" disabled={saving}>
              {saving ? <LoaderCircle className="size-4 animate-spin" /> : isEditing ? <Save className="size-4" /> : <Plus className="size-4" />}
              {saving ? 'Mengunggah dan menyimpan…' : isEditing ? 'Simpan Perubahan' : 'Simpan Proyek'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
