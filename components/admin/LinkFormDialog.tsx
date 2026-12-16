'use client';

import { useState } from 'react';
import { LoaderCircle, Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import LinkIcon from '@/components/links/LinkIcon';
import { LINK_ICONS, isAllowedLinkUrl, toLinkKey, type HubLink } from '@/lib/links';

export type LinkFormData = Pick<HubLink, 'key' | 'label' | 'detail_id' | 'detail_en' | 'url' | 'icon' | 'is_active'>;

const emptyForm: LinkFormData = { key: '', label: '', detail_id: '', detail_en: '', url: 'https://', icon: 'globe', is_active: true };

const selectClass =
  'h-9 w-full rounded-md border border-input bg-transparent px-2.5 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30';

/** Guess the icon from the address so most links need no extra choice. */
function iconForUrl(url: string) {
  const host = url.toLowerCase();
  if (host.startsWith('mailto:')) return 'email';
  if (host.startsWith('tel:')) return 'phone';
  const match = [
    ['wa.me', 'whatsapp'], ['whatsapp', 'whatsapp'], ['instagram.com', 'instagram'], ['youtube.com', 'youtube'], ['youtu.be', 'youtube'],
    ['tiktok.com', 'tiktok'], ['facebook.com', 'facebook'], ['fb.com', 'facebook'], ['x.com', 'x'], ['twitter.com', 'x'],
    ['linkedin.com', 'linkedin'], ['t.me', 'telegram'], ['shopee', 'shop'], ['tokopedia', 'shop'], ['maps.', 'location'], ['goo.gl/maps', 'location'],
  ].find(([needle]) => host.includes(needle));
  return match?.[1] ?? null;
}

interface LinkFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialData: LinkFormData | null;
  takenKeys: string[];
  saving: boolean;
  onSubmit: (data: LinkFormData) => void;
}

export default function LinkFormDialog({ open, onOpenChange, initialData, takenKeys, saving, onSubmit }: LinkFormDialogProps) {
  const editing = Boolean(initialData);
  const [form, setForm] = useState<LinkFormData>(() => initialData ?? emptyForm);
  const [keyTouched, setKeyTouched] = useState(editing);
  const [iconTouched, setIconTouched] = useState(editing);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const set = (patch: Partial<LinkFormData>) => setForm((current) => ({ ...current, ...patch }));

  const validate = () => {
    const next: Record<string, string> = {};
    if (!form.label.trim()) next.label = 'Nama wajib diisi.';
    if (!/^[a-z0-9-]{1,40}$/.test(form.key)) next.key = 'Gunakan huruf kecil, angka, dan tanda hubung saja.';
    else if (!editing && takenKeys.includes(form.key)) next.key = 'Kunci ini sudah dipakai link lain.';
    if (!isAllowedLinkUrl(form.url) || /^https?:\/\/$/i.test(form.url.trim())) next.url = 'Awali dengan https://, mailto:, atau tel:.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!validate()) return;
    onSubmit({
      ...form,
      label: form.label.trim(),
      url: form.url.trim(),
      detail_id: form.detail_id?.trim() || null,
      detail_en: form.detail_en?.trim() || null,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{editing ? 'Ubah link' : 'Tambah link'}</DialogTitle>
          <DialogDescription>Ditampilkan di halaman publik /links.</DialogDescription>
        </DialogHeader>

        <form id="link-form" onSubmit={submit} className="space-y-4" noValidate>
          <div className="space-y-1.5">
            <Label htmlFor="link-label">Nama</Label>
            <Input
              id="link-label"
              value={form.label}
              maxLength={60}
              placeholder="TikTok"
              aria-invalid={Boolean(errors.label)}
              onChange={(event) => {
                const label = event.target.value;
                set(keyTouched ? { label } : { label, key: toLinkKey(label) });
              }}
            />
            {errors.label && <p className="text-sm text-destructive">{errors.label}</p>}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="link-url">Alamat (URL)</Label>
            <Input
              id="link-url"
              value={form.url}
              maxLength={500}
              inputMode="url"
              placeholder="https://www.tiktok.com/@digijockeys"
              aria-invalid={Boolean(errors.url)}
              onChange={(event) => {
                const url = event.target.value;
                const guessed = iconTouched ? null : iconForUrl(url);
                set(guessed ? { url, icon: guessed } : { url });
              }}
            />
            {errors.url ? (
              <p className="text-sm text-destructive">{errors.url}</p>
            ) : (
              <p className="text-xs text-muted-foreground">https:// untuk website, mailto: untuk email, tel: untuk telepon.</p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="link-icon">Ikon</Label>
              <div className="flex items-center gap-2">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-muted">
                  <LinkIcon icon={form.icon} className="size-5" />
                </span>
                <select
                  id="link-icon"
                  className={selectClass}
                  value={form.icon}
                  onChange={(event) => {
                    setIconTouched(true);
                    set({ icon: event.target.value });
                  }}
                >
                  {LINK_ICONS.map((icon) => (
                    <option key={icon.value} value={icon.value}>
                      {icon.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="link-key">Kunci analitik</Label>
              <Input
                id="link-key"
                value={form.key}
                maxLength={40}
                disabled={editing}
                aria-invalid={Boolean(errors.key)}
                onChange={(event) => {
                  setKeyTouched(true);
                  set({ key: toLinkKey(event.target.value) });
                }}
              />
              {errors.key ? (
                <p className="text-sm text-destructive">{errors.key}</p>
              ) : (
                <p className="text-xs text-muted-foreground">{editing ? 'Tetap, agar klik lama tetap terhitung.' : 'Tidak bisa diubah nanti.'}</p>
              )}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="link-detail-id">Subjudul (Indonesia)</Label>
              <Input id="link-detail-id" value={form.detail_id ?? ''} maxLength={120} placeholder="@digijockeys" onChange={(event) => set({ detail_id: event.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="link-detail-en">Subjudul (Inggris)</Label>
              <Input id="link-detail-en" value={form.detail_en ?? ''} maxLength={120} placeholder="Opsional" onChange={(event) => set({ detail_en: event.target.value })} />
            </div>
          </div>

          <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border border-border px-3 text-sm">
            <input type="checkbox" className="size-4 accent-primary" checked={form.is_active} onChange={(event) => set({ is_active: event.target.checked })} />
            Tampilkan di halaman /links
          </label>
        </form>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>
            Batal
          </Button>
          <Button type="submit" form="link-form" disabled={saving}>
            {saving ? <LoaderCircle className="size-4 animate-spin" /> : <Save className="size-4" />}
            {editing ? 'Simpan perubahan' : 'Tambah link'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

