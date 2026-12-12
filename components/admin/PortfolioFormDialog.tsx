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
import { parseProjectDetails, type ProjectDetails } from '@/lib/projects';
import { TECHNOLOGIES } from '@/lib/tech';
import { useObjectUrls } from '@/lib/use-object-urls';

type PortfolioStatus = 'Published' | 'Draft';

export interface PortfolioFormData {
  name: string;
  category: string;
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
  categories: string[];
  saving: boolean;
}

const emptyForm: PortfolioFormData = {
  name: '',
  category: 'Web Development',
  thumbnail: '',
  description: '',
  projectUrl: '',
  status: 'Draft',
  details: parseProjectDetails(null),
};

const isListed = (name: string) => TECHNOLOGIES.some((tech) => tech.name === name);

export default function PortfolioFormDialog({ open, onOpenChange, onSubmit, initialData, categories, saving }: PortfolioFormDialogProps) {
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

    if (!form.thumbnail && !thumbnailFile) { setImageError('Please upload a project thumbnail.'); return; }
    const saved = await onSubmit({
      ...form,
      name: form.name.trim(),
      category: form.category.trim(),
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
          <DialogTitle>{isEditing ? 'Edit Portfolio Project' : 'Add New Project'}</DialogTitle>

          <DialogDescription>{isEditing ? 'Update your portfolio project information.' : 'Add a new project to your DigiJockeys portfolio.'}</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Project Name */}
          <div className="space-y-2">
            <Label htmlFor="portfolio-name">Project Name</Label>
            <Input id="portfolio-name" placeholder="e.g. Corporate Website" value={form.name} onChange={(event) => handleNameChange(event.target.value)} required />
          </div>

          {/* Category */}
          <div className="space-y-2">
            <Label htmlFor="portfolio-category">Category</Label>
            <select
              id="portfolio-category"
              value={form.category}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  category: event.target.value,
                }))
              }
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30"
              required
            >
              {[...new Set([...categories, ...(form.category ? [form.category] : [])])].map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
            {categories.length === 0 && <p className="text-xs text-muted-foreground">Add an active service first to create portfolio categories.</p>}
          </div>

          {/* Description */}
          <div className="space-y-2">
            <Label htmlFor="portfolio-description">Description</Label>
            <Textarea
              id="portfolio-description"
              placeholder="Describe this project..."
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
            <legend className="px-1 text-sm font-semibold">Project story</legend>
            <p className="text-xs text-muted-foreground">Shown on the project page. Leave a field empty to hide it.</p>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="portfolio-type">Project type</Label>
                <Input id="portfolio-type" value={details.type} maxLength={80} placeholder="e.g. Internal web app" onChange={(event) => setDetails({ type: event.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="portfolio-users">Project users</Label>
                <Input id="portfolio-users" value={details.users} maxLength={150} placeholder="e.g. Admin, cashier" onChange={(event) => setDetails({ users: event.target.value })} />
              </div>
            </div>

            <div className="space-y-2">
              <p id="portfolio-tech" className="text-sm font-medium">Technologies</p>
              <div role="group" aria-labelledby="portfolio-tech" className="flex flex-wrap gap-1.5">
                {TECHNOLOGIES.map(({ name }) => {
                  const selected = details.technologies.includes(name);
                  return (
                    <button
                      key={name}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => setDetails({ technologies: selected ? details.technologies.filter((item) => item !== name) : [...details.technologies, name] })}
                      className={`inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-xs outline-none focus-visible:ring-3 focus-visible:ring-ring/50 ${selected ? 'border-primary bg-primary/10 font-semibold text-foreground' : 'border-border text-muted-foreground hover:text-foreground'}`}
                    >
                      <TechIcon name={name} className="size-3.5" />
                      {name}
                    </button>
                  );
                })}
              </div>
              <Label htmlFor="portfolio-other-tech" className="pt-1 text-xs text-muted-foreground">Other technologies, separated by commas</Label>
              <Input id="portfolio-other-tech" value={otherTech} maxLength={200} placeholder="e.g. Prisma, Midtrans" onChange={(event) => setOtherTech(event.target.value)} />
            </div>

            <div className="space-y-2">
              <p className="text-sm font-medium">What we built</p>
              <ContentItemsEditor id="portfolio-feature" items={details.features} onChange={(features) => setDetails({ features })} addLabel="Add point" />
            </div>

            <details>
              <summary className="cursor-pointer text-sm text-muted-foreground hover:text-foreground">English version (optional)</summary>
              <div className="mt-3 space-y-3">
                <Input aria-label="Project Name (English)" placeholder="Project Name (English)" value={details.title_en} maxLength={150} onChange={(event) => setDetails({ title_en: event.target.value })} />
                <Textarea aria-label="Description (English)" placeholder="Description (English)" value={details.description_en} maxLength={3000} rows={3} onChange={(event) => setDetails({ description_en: event.target.value })} />
                <Input aria-label="Project type (English)" placeholder="Project type (English)" value={details.type_en} maxLength={80} onChange={(event) => setDetails({ type_en: event.target.value })} />
                <Input aria-label="Project users (English)" placeholder="Project users (English)" value={details.users_en} maxLength={150} onChange={(event) => setDetails({ users_en: event.target.value })} />
              </div>
            </details>
          </fieldset>

          {/* Thumbnail upload */}
          <div className="space-y-2">
            <Label htmlFor="portfolio-thumbnail">Project Thumbnail</Label>
            <Input
              id="portfolio-thumbnail"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(event) => { const file = event.target.files?.[0] ?? null; if (file && (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 20 * 1024 * 1024)) { setImageError('Choose a JPG, PNG, or WEBP image up to 20 MB.'); notify('Thumbnail must be JPG, PNG, or WEBP and no larger than 20 MB.', 'error'); event.currentTarget.value = ''; return; } setImageError(''); setThumbnailFile(file); if (file) setForm((current) => ({ ...current, thumbnail: current.thumbnail || 'new-image' })); event.currentTarget.value = ''; }}
            />

            {form.thumbnail && (
              <div className="overflow-hidden rounded-lg border border-border bg-muted">
                <img
                  src={thumbnailPreview ?? form.thumbnail}
                  alt="Portfolio thumbnail preview"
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

            <p className="text-xs text-muted-foreground">Upload a JPG, PNG, or WEBP image. It will be compressed before upload (up to 20 MB original).</p>
            {imageError && <p role="alert" className="text-xs text-destructive">{imageError}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="portfolio-gallery">Project Gallery</Label>
            <Input id="portfolio-gallery" type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={(event) => { const files = Array.from(event.target.files ?? []); const valid = files.filter((file) => ['image/jpeg', 'image/png', 'image/webp'].includes(file.type) && file.size <= 20 * 1024 * 1024); if (valid.length !== files.length) { setImageError('Only JPG, PNG, or WEBP photos up to 20 MB can be added.'); notify('Some photos were skipped. Use JPG, PNG, or WEBP images up to 20 MB each.', 'error'); } setGalleryFiles((current) => [...current, ...valid]); event.currentTarget.value = ''; }} />
            <p className="text-xs text-muted-foreground">Add multiple project photos for the detail gallery.</p>
            <div className="flex flex-wrap gap-2">
              {(form.galleryPaths ?? []).map((path, index) => <div key={`${path}-${index}`} className="relative size-16 overflow-hidden rounded-md border"><img src={path} alt={`Gallery photo ${index + 1}`} className="size-full object-cover" /><button type="button" className="absolute right-0 top-0 rounded-bl bg-background/90 p-1" onClick={() => setForm((current) => ({ ...current, galleryPaths: (current.galleryPaths ?? []).filter((_, itemIndex) => itemIndex !== index) }))} aria-label="Remove gallery photo"><X className="size-3" /></button></div>)}
              {galleryFiles.map((file, index) => <div key={`${file.name}-${index}`} className="relative size-16 overflow-hidden rounded-md border"><img src={galleryPreviews[index] ?? undefined} alt={file.name} className="size-full object-cover" /><button type="button" className="absolute right-0 top-0 rounded-bl bg-background/90 p-1" onClick={() => setGalleryFiles((current) => current.filter((_, itemIndex) => itemIndex !== index))} aria-label="Remove selected photo"><X className="size-3" /></button></div>)}
            </div>
          </div>

          {/* Project URL */}
          <div className="space-y-2">
            <Label htmlFor="portfolio-url">Project URL</Label>
            <Input
              id="portfolio-url"
              type="url"
              placeholder="https://example.com"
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
              <option value="Draft">Draft</option>
              <option value="Published">Published</option>
            </select>
          </div>

          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>

            <Button type="submit" disabled={saving}>
              {saving ? <LoaderCircle className="size-4 animate-spin" /> : isEditing ? <Save className="size-4" /> : <Plus className="size-4" />}
              {saving ? 'Mengunggah dan menyimpan…' : isEditing ? 'Save Changes' : 'Save Project'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
