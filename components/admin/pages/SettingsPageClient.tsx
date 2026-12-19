'use client';

import { useEffect, useState } from 'react';
import { Mail, Share2, Search, Save, RotateCcw, Building2, Phone, CheckCircle2, Camera, LoaderCircle } from 'lucide-react';

import PageHeader from '@/components/shared/PageHeader';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

import { createClient } from '@/lib/supabase/client';
import { notify } from '@/components/shared/ActionToast';

// ==========================================
// SETTINGS INTERFACE
// ==========================================

interface SettingsData {
  // General
  siteName: string;
  tagline: string;
  description: string;
  logoUrl: string;
  faviconUrl: string;

  // Contact
  email: string;
  phone: string;
  whatsapp: string;

  // Social Media
  instagram: string;

  // SEO
  metaTitle: string;
  metaDescription: string;
  keywords: string;

  // Website
  maintenanceMode: boolean;
  websitePublished: boolean;
}

// ==========================================
// INITIAL SETTINGS
// ==========================================

const initialSettings: SettingsData = {
  // General
  siteName: 'DigiJockeys',
  tagline: 'Digital Solutions for Your Business',
  description: 'DigiJockeys provides digital services including web development, design, branding, and academic assistance.',
  logoUrl: '/logo.png',
  faviconUrl: '/logo.png',

  // Contact
  email: 'hello@digijockeys.com',
  phone: '',
  whatsapp: '',

  // Social Media
  instagram: '',

  // SEO
  metaTitle: 'DigiJockeys - Digital Solutions',
  metaDescription: 'Professional digital services for your business. Web development, creative design, and digital solutions.',
  keywords: 'DigiJockeys, web development, website design, graphic design, branding',

  // Website
  maintenanceMode: false,
  websitePublished: true,
};

// ==========================================
// SETTINGS PAGE
// ==========================================

export default function SettingsPage() {
  const [settings, setSettings] = useState<SettingsData>({
    ...initialSettings,
  });

  // What the database holds. Null until it is read: saving before that would write the example texts.
  const [stored, setStored] = useState<SettingsData | null>(null);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');

  useEffect(() => {
    void (async () => {
      const { data, error } = await createClient().from('site_settings').select('*').eq('id', 1).maybeSingle();
      if (error) { setSaveError(error.message); return; }
      if (!data) return;
      const loaded: SettingsData = { ...initialSettings, siteName: data.business_name, tagline: data.tagline ?? '', description: data.description ?? '', logoUrl: '/logo.png', faviconUrl: '/logo.png', email: data.email ?? '', phone: data.phone_number ?? '', whatsapp: data.whatsapp ?? '', instagram: data.instagram ?? '', metaTitle: data.meta_title ?? '', metaDescription: data.meta_description ?? '', keywords: data.keywords.join(', '), maintenanceMode: data.maintenance_mode, websitePublished: data.website_published };
      setSettings(loaded);
      setStored(loaded);
    })();
  }, []);

  // ==========================================
  // UPDATE SETTINGS
  // ==========================================

  const updateSetting = <K extends keyof SettingsData>(key: K, value: SettingsData[K]) => {
    setSettings((current) => ({
      ...current,
      [key]: value,
    }));

    setSaved(false);
  };

  // ==========================================
  // SAVE SETTINGS
  // ==========================================

  const handleSave = async () => {
    if (saving || !stored) return;
    setSaving(true);
    setSaveError('');
    const { error } = await createClient().from('site_settings').update({ business_name: settings.siteName, tagline: settings.tagline || null, description: settings.description || null, logo_path: '/logo.png', favicon_path: '/logo.png', email: settings.email || null, phone_number: settings.phone || null, whatsapp: settings.whatsapp || null, instagram: settings.instagram || null, meta_title: settings.metaTitle || null, meta_description: settings.metaDescription || null, keywords: settings.keywords.split(',').map((item) => item.trim()).filter(Boolean), maintenance_mode: settings.maintenanceMode, website_published: settings.websitePublished }).eq('id', 1);
    if (error) { setSaveError(error.message); notify(error.message, 'error'); } else { setStored(settings); setSaved(true); notify('Site settings saved successfully.'); }
    setSaving(false);
  };

  // ==========================================
  // RESET SETTINGS
  // ==========================================

  const handleReset = () => {
    if (stored) setSettings(stored);
    setSaved(false);
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Kontak dan SEO" description="Identitas, kontak, dan tampilan website di Google." />

      {/* SAVE STATUS */}
      {saved && (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-500/20 bg-emerald-500/5 px-4 py-3 text-sm text-emerald-600 dark:text-emerald-400">
          <CheckCircle2 className="size-4" />
          Pengaturan berhasil disimpan.
        </div>
      )}

      {/* ====================================== */}
      {/* GENERAL INFORMATION */}
      {/* ====================================== */}

      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Building2 className="size-5" />
            </div>

            <div>
              <CardTitle>Informasi Umum</CardTitle>
              <CardDescription>Kelola identitas bisnis dan informasi situs Anda.</CardDescription>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-5">
          <div className="grid gap-5 md:grid-cols-2">
            {/* BUSINESS NAME */}
            <div className="space-y-2">
              <Label htmlFor="site-name">Nama Bisnis</Label>

              <Input id="site-name" value={settings.siteName} onChange={(event) => updateSetting('siteName', event.target.value)} placeholder="DigiJockeys" />
            </div>

            {/* TAGLINE */}
            <div className="space-y-2">
              <Label htmlFor="tagline">Slogan</Label>

              <Input id="tagline" value={settings.tagline} onChange={(event) => updateSetting('tagline', event.target.value)} placeholder="Slogan bisnis Anda" />
            </div>
          </div>

          {/* DESCRIPTION */}
          <div className="space-y-2">
            <Label htmlFor="business-description">Deskripsi Bisnis</Label>

            <Textarea id="business-description" value={settings.description} onChange={(event) => updateSetting('description', event.target.value)} rows={4} placeholder="Jelaskan bisnis Anda..." />
          </div>

        </CardContent>
      </Card>

      {/* ====================================== */}
      {/* CONTACT INFORMATION */}
      {/* ====================================== */}

      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Mail className="size-5" />
            </div>

            <div>
              <CardTitle>Informasi Kontak</CardTitle>
              <CardDescription>Kelola informasi kontak yang ditampilkan di situs.</CardDescription>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-5">
          <div className="grid gap-5 md:grid-cols-2">
            {/* EMAIL */}
            <div className="space-y-2">
              <Label htmlFor="contact-email">Alamat Email</Label>

              <div className="relative">
                <Mail className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />

                <Input id="contact-email" type="email" value={settings.email} onChange={(event) => updateSetting('email', event.target.value)} className="pl-9" placeholder="hello@example.com" />
              </div>
            </div>

            {/* PHONE */}
            <div className="space-y-2">
              <Label htmlFor="contact-phone">Nomor Telepon</Label>

              <div className="relative">
                <Phone className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />

                <Input id="contact-phone" value={settings.phone} onChange={(event) => updateSetting('phone', event.target.value)} className="pl-9" placeholder="+62 812 xxxx xxxx" />
              </div>
            </div>

            {/* WHATSAPP */}
            <div className="space-y-2">
              <Label htmlFor="contact-whatsapp">Nomor WhatsApp</Label>

              <div className="relative">
                <Phone className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />

                <Input id="contact-whatsapp" value={settings.whatsapp} onChange={(event) => updateSetting('whatsapp', event.target.value)} className="pl-9" placeholder="62812xxxxxxxx" />
              </div>

              <p className="text-xs text-muted-foreground">Gunakan format internasional tanpa tanda +.</p>
            </div>

          </div>

        </CardContent>
      </Card>

      {/* ====================================== */}
      {/* SOCIAL MEDIA */}
      {/* ====================================== */}

      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Share2 className="size-5" />
            </div>

            <div>
              <CardTitle>Media Sosial</CardTitle>
              <CardDescription>Hubungkan profil media sosial Anda.</CardDescription>
            </div>
          </div>
        </CardHeader>

        <CardContent className="grid gap-5 md:grid-cols-2">
          {/* INSTAGRAM */}
          <div className="space-y-2">
            <Label htmlFor="instagram">Instagram</Label>

            <div className="relative">
              <Camera className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />

              <Input id="instagram" value={settings.instagram} onChange={(event) => updateSetting('instagram', event.target.value)} className="pl-9" placeholder="https://instagram.com/youraccount" />
            </div>
          </div>

        </CardContent>
      </Card>

      {/* ====================================== */}
      {/* SEO SETTINGS */}
      {/* ====================================== */}

      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Search className="size-5" />
            </div>

            <div>
              <CardTitle>Pengaturan SEO</CardTitle>
              <CardDescription>Optimalkan situs Anda untuk mesin pencari.</CardDescription>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-5">
          {/* META TITLE */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor="meta-title">Judul Meta</Label>

              <span className="text-xs text-muted-foreground">{settings.metaTitle.length}/60</span>
            </div>

            <Input id="meta-title" value={settings.metaTitle} onChange={(event) => updateSetting('metaTitle', event.target.value)} maxLength={60} placeholder="Judul situs Anda" />
          </div>

          {/* META DESCRIPTION */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor="meta-description">Deskripsi Meta</Label>

              <span className="text-xs text-muted-foreground">{settings.metaDescription.length}/160</span>
            </div>

            <Textarea id="meta-description" value={settings.metaDescription} onChange={(event) => updateSetting('metaDescription', event.target.value)} maxLength={160} rows={3} placeholder="Jelaskan situs Anda untuk mesin pencari..." />
          </div>

          {/* KEYWORDS */}
          <div className="space-y-2">
            <Label htmlFor="meta-keywords">Kata Kunci</Label>

            <Textarea id="meta-keywords" value={settings.keywords} onChange={(event) => updateSetting('keywords', event.target.value)} rows={2} placeholder="kata kunci satu, kata kunci dua, kata kunci tiga" />

            <p className="text-xs text-muted-foreground">Pisahkan kata kunci dengan koma.</p>
          </div>

          {/* SEARCH PREVIEW */}
          <div className="space-y-2">
            <Label>Pratinjau Mesin Pencari</Label>

            <div className="rounded-lg border border-border bg-background p-4">
              <p className="truncate text-lg font-medium text-blue-600 dark:text-blue-400">{settings.metaTitle || 'Judul Website'}</p>

              <p className="mt-1 text-xs text-emerald-700 dark:text-emerald-400">www.digijockeys.com</p>

              <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{settings.metaDescription || 'Deskripsi website Anda tampil di sini.'}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="sticky bottom-4 z-20 flex flex-wrap items-center justify-end gap-2 rounded-xl border border-border bg-popover px-4 py-3 shadow-lg">
        {saveError && <p role="alert" className="mr-auto text-sm text-destructive">{saveError}</p>}
        <Button variant="outline" onClick={handleReset} disabled={saving || !stored || settings === stored}><RotateCcw />Batalkan perubahan</Button>
        <Button onClick={handleSave} disabled={saving || !stored}>{saving ? <LoaderCircle className="animate-spin" /> : <Save />}{saving ? 'Menyimpan…' : 'Simpan'}</Button>
      </div>
    </div>
  );
}
