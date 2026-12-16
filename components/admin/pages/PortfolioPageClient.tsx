'use client';

import { useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import { Search, FolderKanban, ExternalLink, Filter, Plus, Pencil, Trash2 } from 'lucide-react';

import PageHeader from '@/components/shared/PageHeader';
import EmptyState from '@/components/shared/EmptyState';
import ConfirmDialog from '@/components/shared/ConfirmDialog';

import PortfolioFormDialog, { type PortfolioFormData } from '@/components/admin/PortfolioFormDialog';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { createClient } from '@/lib/supabase/client';
import { statusLabels } from '@/components/admin/status';
import { notify } from '@/components/shared/ActionToast';
import { compressImage } from '@/lib/images/compressImage';
import { parseProjectDetails, toProjectSlug } from '@/lib/projects';

// Portfolio Interface
interface Portfolio extends PortfolioFormData {
  id: string;
  slug: string | null;
  updatedAt: string;
}

/** The file's path in storage, or undefined for an image that is not stored there. */
const storagePath = (image: string) => image.split('/site-media/')[1];

// Status Options
const statuses = ['Semua Status', 'Published', 'Draft'];

export default function PortfolioPage() {
  const [portfolio, setPortfolio] = useState<Portfolio[]>([]);
  const [serviceCategories, setServiceCategories] = useState<string[]>([]);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('Semua Kategori');
  const [status, setStatus] = useState('Semua Status');

  // Form Dialog State
  const [formOpen, setFormOpen] = useState(false);
  const [selectedPortfolio, setSelectedPortfolio] = useState<Portfolio | null>(null);

  // Delete Dialog State
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [portfolioToDelete, setPortfolioToDelete] = useState<Portfolio | null>(null);
  const loadPortfolio = async () => {
    const db = createClient();
    const [{ data, error }, { data: services }] = await Promise.all([
      db.from('portfolio_projects').select('*, portfolio_images(image_path,sort_order)').order('updated_at', { ascending: false }),
      db.from('services').select('category').eq('status', 'active').order('category'),
    ]);
    if (error) setError(error.message);
    else { setPortfolio((data ?? []).map((p) => { const images = (p.portfolio_images ?? []).sort((a: { sort_order: number }, b: { sort_order: number }) => a.sort_order - b.sort_order).map((image: { image_path: string }) => image.image_path.startsWith('http') ? image.image_path : db.storage.from('site-media').getPublicUrl(image.image_path).data.publicUrl); return { id: p.id, slug: p.slug, details: parseProjectDetails(p.details), name: p.project_name, category: p.category, thumbnail: p.cover_image ? (p.cover_image.startsWith('http') ? p.cover_image : db.storage.from('site-media').getPublicUrl(p.cover_image).data.publicUrl) : '', galleryPaths: images, description: p.description ?? '', projectUrl: p.project_url ?? '', status: p.status === 'published' ? 'Published' : 'Draft', updatedAt: p.updated_at }; })); setServiceCategories([...new Set((services ?? []).map((item) => item.category))]); setError(''); }
  };
  useEffect(() => { const timer = window.setTimeout(() => { void loadPortfolio(); }, 0); return () => window.clearTimeout(timer); }, []);

  // Open Add Dialog
  const handleAddClick = () => {
    setSelectedPortfolio(null);
    setFormOpen(true);
  };

  // Add Portfolio
  const handleAddPortfolio = async (data: PortfolioFormData) => {
    return persistPortfolio(data);
  };

  // Open Edit Dialog
  const handleEditPortfolio = (project: Portfolio) => {
    setSelectedPortfolio(project);
    setFormOpen(true);
  };

  // Update Portfolio
  const handleUpdatePortfolio = async (data: PortfolioFormData) => {
    if (!selectedPortfolio) return false;

    return persistPortfolio(data, selectedPortfolio.id);
  };

  /** Deletes a project's image files. False when one is still in storage. */
  const removeImages = async (images: string[]) => {
    const paths = images.map(storagePath).filter(Boolean);
    if (!paths.length) return true;
    const { data, error } = await createClient().storage.from('site-media').remove(paths);
    return !error && data.length === paths.length;
  };

  const persistPortfolio = async (data: PortfolioFormData, id?: string): Promise<boolean> => {
    setSaving(true); setError(''); setNotice('Mengunggah gambar dan menyimpan proyek…');
    const db = createClient();
    let uploaded: string[] = [];
    const upload = async (file: File, folder: string) => { const optimized = await compressImage(file); if (optimized.size > 5 * 1024 * 1024) throw new Error(`Gambar ${file.name} masih di atas 5 MB setelah dikompres.`); const path = `${folder}/${crypto.randomUUID()}.webp`; const { error } = await db.storage.from('site-media').upload(path, optimized, { upsert: false, contentType: 'image/webp' }); if (error) throw error; uploaded.push(path); return path; };
    try {
      const thumbnailPath = data.thumbnailFile ? await upload(data.thumbnailFile, 'portfolio') : (id ? (await db.from('portfolio_projects').select('cover_image').eq('id', id).single()).data?.cover_image : null);
      // Every photo is uploaded before the database changes, so a failed upload leaves the project as it was.
      const newGallery: string[] = [];
      const galleryFiles = data.galleryFiles ?? [];
      for (let index = 0; index < galleryFiles.length; index += 3) {
        setNotice(`Mengunggah foto galeri ${index + 1}–${Math.min(index + 3, galleryFiles.length)} dari ${galleryFiles.length}…`);
        newGallery.push(...await Promise.all(galleryFiles.slice(index, index + 3).map((file) => upload(file, 'portfolio/gallery'))));
      }
      const { data: service } = await db.from('services').select('id').eq('category', data.category).eq('status', 'active').limit(1).maybeSingle();
      const payload = { project_name: data.name, category: data.category, service_id: service?.id ?? null, cover_image: thumbnailPath, description: data.description || null, project_url: data.projectUrl || null, status: data.status.toLowerCase(), details: parseProjectDetails(data.details) };
      // The address stays the same when a project is renamed, so links and Google keep working.
      const slug = toProjectSlug(data.name);
      const address = id && selectedPortfolio?.slug ? {} : { slug: portfolio.some((project) => project.slug === slug) ? `${slug}-${crypto.randomUUID().slice(0, 6)}` : slug };
      const result = id ? await db.from('portfolio_projects').update({ ...payload, ...address }).eq('id', id).select('id').single() : await db.from('portfolio_projects').insert({ ...payload, ...address }).select('id').single();
      if (result.error) throw result.error;
      const projectId = result.data.id;
      uploaded = uploaded.filter((path) => path !== thumbnailPath); // the project uses its cover from here on
      const gallery = [...(data.galleryPaths ?? []), ...newGallery];
      // The new rows go in before the old ones go out: if this fails, the project keeps its photos.
      const { data: oldRows, error: readError } = await db.from('portfolio_images').select('id').eq('portfolio_id', projectId);
      if (readError) throw readError;
      if (gallery.length) { const { error } = await db.from('portfolio_images').insert(gallery.map((image_path, sort_order) => ({ portfolio_id: projectId, image_path, sort_order }))); if (error) throw error; }
      uploaded = [];
      if (oldRows.length) { const { error } = await db.from('portfolio_images').delete().in('id', oldRows.map((row) => row.id)); if (error) throw error; }
      // Replaced covers and removed photos leave storage too; otherwise their public address keeps working.
      const previous = id && selectedPortfolio ? [...(data.thumbnailFile ? [selectedPortfolio.thumbnail] : []), ...(selectedPortfolio.galleryPaths ?? [])].filter((path) => !gallery.includes(path)) : [];
      const cleaned = await removeImages(previous);
      await loadPortfolio(); setNotice(id ? 'Proyek portofolio berhasil diperbarui.' : 'Proyek portofolio berhasil ditambahkan.'); setSaving(false);
      if (cleaned) notify(id ? 'Portfolio project updated.' : 'Portfolio project created.'); else notify('Project saved, but a removed photo could not be deleted from storage.', 'error');
      return true;
    } catch (cause) {
      if (uploaded.length) await db.storage.from('site-media').remove(uploaded);
      const message = cause instanceof Error ? cause.message : 'Proyek portofolio gagal disimpan.'; setError(message); setNotice(''); notify(message, 'error'); setSaving(false); return false;
    }
  };

  // Handle Form Submit
  const handleFormSubmit = async (data: PortfolioFormData) => {
    if (selectedPortfolio) {
      return handleUpdatePortfolio(data);
    } else {
      return handleAddPortfolio(data);
    }
  };

  // Open Delete Confirmation
  const handleDeleteClick = (project: Portfolio) => {
    setPortfolioToDelete(project);
    setDeleteOpen(true);
  };

  // Delete Portfolio
  const handleDeletePortfolio = async () => {
    if (!portfolioToDelete) return;

    setDeleting(true);
    const { error } = await createClient().from('portfolio_projects').delete().eq('id', portfolioToDelete.id);
    if (error) { setError(error.message); notify(error.message, 'error'); setDeleting(false); return; }
    const cleaned = await removeImages([portfolioToDelete.thumbnail, ...(portfolioToDelete.galleryPaths ?? [])]);
    await loadPortfolio(); setDeleting(false);
    if (cleaned) notify('Portfolio project deleted.'); else notify('Project deleted, but an image could not be deleted from storage.', 'error');

    setPortfolioToDelete(null);
    setDeleteOpen(false);
  };

  // Filter Portfolio
  const filteredPortfolio = useMemo(() => {
    const keyword = search.toLowerCase().trim();

    return portfolio.filter((project) => {
      const matchesSearch = [project.name, project.category, project.description].join(' ').toLowerCase().includes(keyword);

      const matchesCategory = category === 'Semua Kategori' || project.category === category;

      const matchesStatus = status === 'Semua Status' || project.status === status;

      return matchesSearch && matchesCategory && matchesStatus;
    });
  }, [portfolio, search, category, status]);

  // Summary Statistics
  const publishedCount = portfolio.filter((project) => project.status === 'Published').length;

  const draftCount = portfolio.filter((project) => project.status === 'Draft').length;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <PageHeader
        title="Portofolio"
        description="Kelola dan tampilkan proyek yang telah selesai."
        action={
          <Button onClick={handleAddClick}>
            <Plus className="size-4" />
            Tambah Proyek
          </Button>
        }
      />
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {notice && <p role="status" className="text-sm text-emerald-600">{notice}</p>}

      {/* Summary Cards */}
      <section className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardDescription>Total Proyek</CardDescription>
            <FolderKanban className="size-4 text-muted-foreground" />
          </CardHeader>

          <CardContent>
            <CardTitle className="text-2xl">{portfolio.length}</CardTitle>
            <p className="mt-1 text-xs text-muted-foreground">Semua proyek portofolio</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardDescription>Dipublikasikan</CardDescription>
            <ExternalLink className="size-4 text-muted-foreground" />
          </CardHeader>

          <CardContent>
            <CardTitle className="text-2xl">{publishedCount}</CardTitle>
            <p className="mt-1 text-xs text-muted-foreground">Tampil di situs publik</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardDescription>Draf</CardDescription>
            <FolderKanban className="size-4 text-muted-foreground" />
          </CardHeader>

          <CardContent>
            <CardTitle className="text-2xl">{draftCount}</CardTitle>
            <p className="mt-1 text-xs text-muted-foreground">Proyek yang belum dipublikasikan</p>
          </CardContent>
        </Card>
      </section>

      {/* Portfolio Listing */}
      <Card>
        <CardHeader>
          <div className="space-y-1">
            <CardTitle>Semua Proyek</CardTitle>
            <CardDescription>Kelola proyek portofolio dan status publikasinya.</CardDescription>
          </div>

          {/* Search and Filters */}
          <div className="flex flex-col gap-3 pt-3 lg:flex-row">
            {/* Search */}
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />

              <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Cari proyek..." className="pl-9" />
            </div>

            {/* Category Filter */}
            <div className="relative flex-1 sm:flex-none">
              <Filter className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />

              <select
                value={category}
                onChange={(event) => setCategory(event.target.value)}
                className="h-10 w-full appearance-none rounded-md border border-input bg-background pl-9 pr-8 text-sm outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30 sm:w-48"
              >
                {['Semua Kategori', ...serviceCategories].map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>

            {/* Status Filter */}
            <select
              value={status}
              onChange={(event) => setStatus(event.target.value)}
              className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30 sm:w-36"
            >
              {statuses.map((item) => (
                <option key={item} value={item}>
                  {statusLabels[item] ?? item}
                </option>
              ))}
            </select>
          </div>
        </CardHeader>

        <CardContent>
          {filteredPortfolio.length > 0 ? (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-12 text-right">No</TableHead>
                    <TableHead>Proyek</TableHead>
                    <TableHead>Kategori</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Terakhir Diperbarui</TableHead>
                    <TableHead>Pratinjau</TableHead>
                    <TableHead className="text-right">Tindakan</TableHead>
                  </TableRow>
                </TableHeader>

                <TableBody>
                  {filteredPortfolio.map((project, index) => (
                    <TableRow key={project.id}>
                      <TableCell className="text-right text-muted-foreground tabular-nums">{index + 1}</TableCell>
                      {/* Project Information */}
                      <TableCell>
                        <div className="flex min-w-[230px] items-center gap-3">
                          <div className="size-14 shrink-0 overflow-hidden rounded-lg border border-border bg-muted">
                            <Image src={project.thumbnail} alt={project.name} width={56} height={56} unoptimized className="size-full object-cover" loading="lazy" />
                          </div>

                          <div className="min-w-0 space-y-1">
                            <p className="truncate font-medium">{project.name}</p>
                            <p className="text-xs text-muted-foreground">{project.projectUrl}</p>
                          </div>
                        </div>
                      </TableCell>

                      {/* Category */}
                      <TableCell>
                        <span className="text-sm text-muted-foreground">{project.category}</span>
                      </TableCell>

                      {/* Status */}
                      <TableCell>
                        <Badge variant={project.status === 'Published' ? 'default' : 'secondary'}>{statusLabels[project.status]}</Badge>
                      </TableCell>

                      {/* Updated Date */}
                      <TableCell className="whitespace-nowrap text-sm text-muted-foreground">{new Date(project.updatedAt).toLocaleDateString('id-ID')}</TableCell>

                      {/* Preview */}
                      <TableCell>
                        <a
                          href={project.projectUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Lihat ${project.name}`}
                          className="inline-flex size-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                        >
                          <ExternalLink className="size-4" />
                        </a>
                      </TableCell>

                      {/* Actions */}
                      <TableCell>
                        <div className="flex items-center justify-end gap-1">
                          <Button variant="ghost" size="icon" onClick={() => handleEditPortfolio(project)} aria-label={`Ubah ${project.name}`}>
                            <Pencil className="size-4" />
                          </Button>

                          <Button variant="ghost" size="icon" className="text-destructive hover:bg-destructive/10 hover:text-destructive" onClick={() => handleDeleteClick(project)} aria-label={`Hapus ${project.name}`}>
                            <Trash2 className="size-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : (
            <EmptyState
              icon={<FolderKanban className="size-6" />}
              title="Proyek tidak ditemukan"
              description={search || category !== 'Semua Kategori' || status !== 'Semua Status' ? 'Coba ubah pencarian atau filter Anda.' : 'Anda belum menambahkan proyek portofolio.'}
            />
          )}

          {/* Table Footer */}
          <div className="mt-4 border-t border-border pt-4">
            <p className="text-xs text-muted-foreground">
              Menampilkan {filteredPortfolio.length} dari {portfolio.length} proyek
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Add / Edit Portfolio Dialog */}
      <PortfolioFormDialog
        key={selectedPortfolio?.id ?? 'new-project'}
        categories={serviceCategories}
        saving={saving}
        open={formOpen}
        onOpenChange={(open) => {
          setFormOpen(open);

          if (!open) {
            setSelectedPortfolio(null);
          }
        }}
        onSubmit={handleFormSubmit}
        initialData={selectedPortfolio}
      />

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={(open) => {
          setDeleteOpen(open);

          if (!open) {
            setPortfolioToDelete(null);
          }
        }}
        title="Hapus Proyek Portofolio?"
        description={`"${portfolioToDelete?.name ?? 'Proyek ini'}" dan semua gambarnya dihapus permanen.`}
        confirmText="Hapus Proyek"
        cancelText="Batal"
        onConfirm={handleDeletePortfolio}
        loading={deleting}
      />
    </div>
  );
}
