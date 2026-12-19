'use client';

import { Fragment, useEffect, useMemo, useState } from 'react';
import { MessageSquareQuote, Star, Eye, EyeOff, Send, Trash2 } from 'lucide-react';

import PageHeader from '@/components/shared/PageHeader';
import EmptyState from '@/components/shared/EmptyState';
import ConfirmDialog from '@/components/shared/ConfirmDialog';

import { List, ListFilters, ListRow } from '@/components/admin/DataList';
import { selectClass } from '@/components/admin/invoices/fields';
import TestimonialTabs from '@/components/admin/testimonials/TestimonialTabs';
import ReviewRequestDialog from '@/components/admin/testimonials/reviews/ReviewRequestDialog';

import { Button } from '@/components/ui/button';


import { createClient } from '@/lib/supabase/client';
import { notify } from '@/components/shared/ActionToast';

// ==========================================
// TYPES
// ==========================================

interface Testimonial {
  id: string;
  name: string;
  service: string;
  rating: number;
  message: string;
  status: 'Published' | 'Draft';
  createdAt: string;
}

const statuses = ['Semua Status', 'Published', 'Draft'];

// ==========================================
// PAGE
// ==========================================

export default function ReviewsPage() {
  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [service, setService] = useState('Semua Layanan');
  const [status, setStatus] = useState('Semua Status');

  const [services, setServices] = useState<string[]>([]);
  const [requestOpen, setRequestOpen] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [testimonialToDelete, setTestimonialToDelete] = useState<Testimonial | null>(null);
  const loadReviews = async () => {
    const { data, error } = await createClient().from('testimonials').select('*, services(name)').order('created_at', { ascending: false });
    if (error) setError(error.message); else { setTestimonials((data ?? []).map((t) => ({ id: t.id, name: t.customer_name, service: (t.services as { name: string } | null)?.name ?? '', rating: t.rating, message: t.description, status: t.status === 'published' ? 'Published' : 'Draft', createdAt: new Date(t.created_at).toLocaleDateString('id-ID') })) as Testimonial[]); setError(''); }
  };
  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadReviews();
      void createClient().from('services').select('name').eq('status', 'active').order('name').then(({ data }) => setServices((data ?? []).map(({ name }) => name)));
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  // ==========================================
  // SHOW OR HIDE
  // ==========================================

  const toggleStatus = async ({ id, status: current }: Testimonial) => {
    const show = current === 'Draft';
    setBusyId(id);
    const { error } = await createClient().from('testimonials').update({ status: show ? 'published' : 'draft' }).eq('id', id);
    setBusyId(null);
    if (error) { setError(error.message); notify('Ulasan gagal diperbarui. Coba lagi.', 'error'); return; }
    await loadReviews();
    notify(show ? 'Ulasan ditayangkan di website.' : 'Ulasan disembunyikan dari website.');
  };

  // ==========================================
  // DELETE
  // ==========================================

  const handleDeleteClick = (testimonial: Testimonial) => {
    setTestimonialToDelete(testimonial);
    setDeleteOpen(true);
  };

  const handleDeleteTestimonial = async () => {
    if (!testimonialToDelete) return;

    setDeleting(true);
    const { error } = await createClient().from('testimonials').delete().eq('id', testimonialToDelete.id);
    if (error) { setError(error.message); notify(error.message, 'error'); setDeleting(false); return; }
    await loadReviews(); notify('Ulasan berhasil dihapus.'); setDeleting(false);

    setTestimonialToDelete(null);
    setDeleteOpen(false);
  };

  // ==========================================
  // FILTER
  // ==========================================

  const filteredTestimonials = useMemo(() => {
    const keyword = search.toLowerCase().trim();

    return testimonials.filter((testimonial) => {
      const matchesSearch = [testimonial.name, testimonial.service, testimonial.message].join(' ').toLowerCase().includes(keyword);

      const matchesService = service === 'Semua Layanan' || testimonial.service === service;

      const matchesStatus = status === 'Semua Status' || testimonial.status === status;

      return matchesSearch && matchesService && matchesStatus;
    });
  }, [testimonials, search, service, status]);

  // ==========================================
  // RENDER
  // ==========================================

  return (
    <div className="space-y-6">
      <PageHeader
        title="Testimoni"
        description="Ulasan baru tampil di website setelah Anda tayangkan."
        action={<Button onClick={() => setRequestOpen(true)}><Send />Minta ulasan</Button>}
      />
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}

      <TestimonialTabs />

      <ListFilters statuses={statuses} items={testimonials} status={status} onStatus={setStatus} search={search} onSearch={setSearch} placeholder="Cari ulasan">
        <select aria-label="Saring menurut layanan" value={service} onChange={(event) => setService(event.target.value)} className={`${selectClass} sm:w-52`}>
          {['Semua Layanan', ...services].map((item) => <option key={item} value={item}>{item === 'Semua Layanan' ? 'Semua layanan' : item}</option>)}
        </select>
      </ListFilters>

      {filteredTestimonials.length > 0 ? (
        <List>
          {filteredTestimonials.map((testimonial, index) => {
            const draft = testimonial.status === 'Draft';
            return (
              <ListRow
                key={testimonial.id}
                number={index + 1}
                title={testimonial.name}
                status={testimonial.status}
                text={testimonial.message}
                fullText
                meta={[<Fragment key="stars"><Star className="size-3.5 fill-amber-400 text-amber-400" aria-hidden="true" />{testimonial.rating} dari 5</Fragment>, testimonial.service || null, testimonial.createdAt]}
              >
                <Button size="sm" variant={draft ? 'default' : 'outline'} disabled={busyId === testimonial.id} onClick={() => toggleStatus(testimonial)} aria-label={`${draft ? 'Tayangkan' : 'Sembunyikan'} ulasan ${testimonial.name}`}>{draft ? <Eye /> : <EyeOff />}{draft ? 'Tayangkan' : 'Sembunyikan'}</Button>
                <Button variant="ghost" size="icon" title="Hapus" aria-label={`Hapus ulasan ${testimonial.name}`} className="text-destructive hover:text-destructive" onClick={() => handleDeleteClick(testimonial)}><Trash2 /></Button>
              </ListRow>
            );
          })}
        </List>
      ) : (
        <EmptyState icon={<MessageSquareQuote className="size-6" />} title="Ulasan tidak ditemukan" description={testimonials.length ? 'Coba ubah pencarian atau filter Anda.' : 'Belum ada ulasan. Klik "Minta ulasan" untuk mengirim link-nya ke klien.'} />
      )}

      {requestOpen && <ReviewRequestDialog services={services} onClose={() => setRequestOpen(false)} />}

      {/* DELETE DIALOG */}
      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={(open) => {
          setDeleteOpen(open);

          if (!open) {
            setTestimonialToDelete(null);
          }
        }}
        title="Hapus Ulasan?"
        description={`Ulasan dari "${testimonialToDelete?.name ?? 'pelanggan ini'}" dihapus permanen.`}
        confirmText="Hapus Ulasan"
        cancelText="Batal"
        onConfirm={handleDeleteTestimonial}
        loading={deleting}
      />
    </div>
  );
}
