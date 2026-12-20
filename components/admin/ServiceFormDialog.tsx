'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { ImagePlus, LoaderCircle, Plus, Save, X } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';

import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { notify } from '@/components/shared/ActionToast';
import { selectClass } from '@/components/admin/invoices/fields';
import { SERVICE_CATEGORIES, parseServiceDetails, type ServiceDetails } from '@/lib/services';

/** The short answers on the service's card. */
const detailFields: Array<{ key: keyof ServiceDetails; label: string; placeholder: string }> = [
  { key: 'audience', label: 'Cocok untuk', placeholder: 'mis. UMKM, sekolah, travel' },
  { key: 'problem', label: 'Membantu saat', placeholder: 'mis. calon pembeli sulit menemukan usaha Anda' },
  { key: 'output', label: 'Yang diterima', placeholder: 'mis. website yang sudah online' },
  { key: 'duration', label: 'Estimasi waktu', placeholder: 'mis. 1–3 hari' },
];

export interface ServiceFormData {
  name: string;
  category: string;
  description: string;
  details: ServiceDetails;
  status: 'Active' | 'Inactive';
  coverImage: string;
  coverImagePath: string | null;
  coverImageFile: File | null;
  removeCoverImage: boolean;
}

interface ServiceFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (data: ServiceFormData) => Promise<boolean>;
  initialData?: ServiceFormData | null;
  saving?: boolean;
}

const emptyForm: ServiceFormData = {
  name: '',
  category: '',
  description: '',
  details: parseServiceDetails(null),
  status: 'Active',
  coverImage: '',
  coverImagePath: null,
  coverImageFile: null,
  removeCoverImage: false,
};

export default function ServiceFormDialog({ open, onOpenChange, onSubmit, initialData, saving = false }: ServiceFormDialogProps) {
  const [form, setForm] = useState<ServiceFormData>(() => initialData ? { ...initialData, coverImageFile: null, removeCoverImage: false } : { ...emptyForm });
  const previewObjectUrl = useRef<string | null>(null);

  useEffect(() => {
    return () => {
      if (previewObjectUrl.current) URL.revokeObjectURL(previewObjectUrl.current);
      previewObjectUrl.current = null;
    };
  }, []);

  const isEditing = Boolean(initialData);

  const handleNameChange = (name: string) => setForm((current) => ({ ...current, name }));

  const handleCoverSelect = (file?: File) => {
    if (!file) return;
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(file.type) || file.size > 20 * 1024 * 1024) {
      notify('Cover layanan harus berupa JPG, PNG, atau WEBP dengan ukuran maksimal 20 MB.', 'error');
      return;
    }
    if (previewObjectUrl.current) URL.revokeObjectURL(previewObjectUrl.current);
    previewObjectUrl.current = URL.createObjectURL(file);
    setForm((current) => ({ ...current, coverImage: previewObjectUrl.current!, coverImageFile: file, removeCoverImage: false }));
  };

  const handleRemoveCover = () => {
    if (previewObjectUrl.current) URL.revokeObjectURL(previewObjectUrl.current);
    previewObjectUrl.current = null;
    setForm((current) => ({ ...current, coverImage: '', coverImageFile: null, removeCoverImage: true }));
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const succeeded = await onSubmit({
      ...form,
      name: form.name.trim(),
      category: form.category.trim(),
      description: form.description.trim(),
    });

    if (succeeded) onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEditing ? 'Ubah Layanan' : 'Tambah Layanan Baru'}</DialogTitle>

          <DialogDescription>{isEditing ? 'Perbarui informasi layanan Anda.' : 'Tambahkan layanan baru ke situs DigiJockeys Anda.'}</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-2">
            <Label htmlFor="service-name">Nama Layanan</Label>
            <Input id="service-name" placeholder="mis. Pengembangan Web" value={form.name} onChange={(event) => handleNameChange(event.target.value)} required />
          </div>

          <div className="space-y-2">
            <Label htmlFor="service-category">Kategori</Label>
            <select
              id="service-category"
              value={form.category}
              onChange={(event) => setForm((current) => ({ ...current, category: event.target.value }))}
              className={selectClass}
              required
            >
              <option value="" disabled>Pilih kategori</option>
              {[...new Set([...SERVICE_CATEGORIES.map(({ name }) => name as string), ...(form.category ? [form.category] : [])])].map((name) => <option key={name} value={name}>{name}</option>)}
            </select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="service-description">Deskripsi</Label>
            <Textarea
              id="service-description"
              placeholder="Jelaskan layanan Anda..."
              value={form.description}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  description: event.target.value,
                }))
              }
              rows={4}
              required
            />
          </div>

          <fieldset className="space-y-4 rounded-lg border border-border p-4">
            <legend className="px-1 text-sm font-semibold">Isi kartu di halaman Layanan</legend>
            <p className="text-xs text-muted-foreground">Isi yang kosong tidak ditampilkan. Kalau semuanya kosong, kartu memakai deskripsi di atas.</p>
            {detailFields.map(({ key, label, placeholder }) => (
              <div key={key} className="space-y-1.5">
                <Label htmlFor={`service-${key}`}>{label}</Label>
                <Input id={`service-${key}`} value={form.details[key]} maxLength={160} placeholder={placeholder} onChange={(event) => setForm((current) => ({ ...current, details: { ...current.details, [key]: event.target.value } }))} />
              </div>
            ))}
          </fieldset>

          <div className="space-y-2">
            <Label htmlFor="service-cover">Sampul / Thumbnail</Label>
            <Input
              id="service-cover"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              disabled={saving}
              onChange={(event) => { handleCoverSelect(event.currentTarget.files?.[0]); event.currentTarget.value = ''; }}
            />
            {form.coverImage ? (
              <div className="relative aspect-[16/9] overflow-hidden rounded-xl border border-border bg-muted">
                <Image src={form.coverImage} alt={`Pratinjau sampul ${form.name || 'layanan'}`} fill sizes="(max-width: 640px) 100vw, 500px" unoptimized className="object-cover" />
                <Button type="button" size="icon-sm" variant="secondary" disabled={saving} onClick={handleRemoveCover} className="absolute right-2 top-2" aria-label="Hapus sampul layanan">
                  <X className="size-4" />
                </Button>
              </div>
            ) : (
              <div className="flex aspect-[16/9] items-center justify-center rounded-xl border border-dashed border-border bg-muted/40 text-muted-foreground">
                <div className="flex items-center gap-2 text-sm"><ImagePlus className="size-4" />Belum ada cover layanan</div>
              </div>
            )}
            <p className="text-xs text-muted-foreground">Pilih JPG, PNG, atau WEBP hingga 20 MB. Gambar akan dikompres sebelum diunggah.</p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="service-status">Status</Label>
            <select
              id="service-status"
              value={form.status}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  status: event.target.value as ServiceFormData['status'],
                }))
              }
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30"
            >
              <option value="Active">Aktif</option>
              <option value="Inactive">Nonaktif</option>
            </select>
          </div>

          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" disabled={saving} onClick={() => onOpenChange(false)}>
              Batal
            </Button>

            <Button type="submit" disabled={saving}>
              {saving ? <LoaderCircle className="size-4 animate-spin" /> : isEditing ? <Save className="size-4" /> : <Plus className="size-4" />}
              {saving ? 'Menyimpan…' : isEditing ? 'Simpan Perubahan' : 'Simpan Layanan'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
