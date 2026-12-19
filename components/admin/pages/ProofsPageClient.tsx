'use client';

import { useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import { Images, Plus, Pencil, Trash2, Eye } from 'lucide-react';

import PageHeader from '@/components/shared/PageHeader';
import EmptyState from '@/components/shared/EmptyState';
import ConfirmDialog from '@/components/shared/ConfirmDialog';

import ProofFormDialog, { type ProofFormData, type ProofService } from '@/components/admin/testimonials/proofs/ProofFormDialog';

import { Button } from '@/components/ui/button';


import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { List, ListFilters, ListRow, StatusBadge } from '@/components/admin/DataList';
import TestimonialTabs from '@/components/admin/testimonials/TestimonialTabs';
import { createClient } from '@/lib/supabase/client';
import { notify } from '@/components/shared/ActionToast';

// ==========================================
// TYPES
// ==========================================

interface CustomerProof extends ProofFormData {
  id: string;
  createdAt: string;
  customerName: string;
  projectName: string;
  category: string;
}

// ==========================================
// TEMPORARY DATA
// ==========================================

const initialProofs: CustomerProof[] = [];

const statuses = ['Semua Status', 'Published', 'Draft'];

// ==========================================
// HELPERS
// ==========================================

// ==========================================
// PAGE
// ==========================================

export default function ProofsPage() {
  const [proofs, setProofs] = useState<CustomerProof[]>(initialProofs);
  const [services, setServices] = useState<ProofService[]>([]);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('Semua Status');

  const [formOpen, setFormOpen] = useState(false);
  const [selectedProof, setSelectedProof] = useState<CustomerProof | null>(null);

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [proofToDelete, setProofToDelete] = useState<CustomerProof | null>(null);

  const [previewProof, setPreviewProof] = useState<CustomerProof | null>(null);
  const loadProofs = async () => {
    const db = createClient();
    const [{ data, error }, { data: serviceRows }] = await Promise.all([db.from('customer_proofs').select('*, services(id,name,category)').order('proof_date', { ascending: false }).order('created_at', { ascending: false }), db.from('services').select('id,name,category').eq('status', 'active').order('category')]);
    setServices((serviceRows ?? []) as ProofService[]);
    if (error) setError(error.message); else { setProofs((data ?? []).map((p) => { const service = p.services as { id: string; name: string; category: string } | null; const image = p.image_path.startsWith('http') ? p.image_path : db.storage.from('site-media').getPublicUrl(p.image_path).data.publicUrl; return { id: p.id, customerName: '', projectName: p.description || 'Bukti pelanggan', category: service?.category ?? 'Tanpa kategori', serviceId: service?.id ?? '', description: p.description ?? '', image, proofDate: p.proof_date, status: p.status === 'published' ? 'Published' : 'Draft', createdAt: p.proof_date }; })); setError(''); }
  };
  useEffect(() => { const timer = window.setTimeout(() => { void loadProofs(); }, 0); return () => window.clearTimeout(timer); }, []);

  // ==========================================
  // ADD
  // ==========================================

  const handleAddClick = () => {
    setSelectedProof(null);
    setFormOpen(true);
  };

  const persistProof = async (data: ProofFormData, id?: string): Promise<boolean> => {
    const db = createClient();
    let path = data.image;
    if (path.startsWith('data:')) {
      const blob = await (await fetch(path)).blob();
      const filePath = `proofs/${crypto.randomUUID()}.${blob.type.split('/')[1] || 'png'}`;
      const { error: uploadError } = await db.storage.from('site-media').upload(filePath, blob, { contentType: blob.type, upsert: false });
    if (uploadError) { setError(uploadError.message); notify(uploadError.message, 'error'); return false; }
      path = db.storage.from('site-media').getPublicUrl(filePath).data.publicUrl;
    }
    const payload = { service_id: data.serviceId || null, image_path: path, description: data.description || null, proof_date: data.proofDate, status: data.status.toLowerCase() };
    const result = id ? await db.from('customer_proofs').update(payload).eq('id', id) : await db.from('customer_proofs').insert(payload);
    if (result.error) { setError(result.error.message); notify(result.error.message, 'error'); return false; }
    await loadProofs(); setError(''); notify(id ? 'Customer proof updated.' : 'Customer proof uploaded.'); return true;
  };
  const handleAddProof = async (data: ProofFormData) => {
    return persistProof(data);
  };

  // ==========================================
  // EDIT
  // ==========================================

  const handleEditClick = (proof: CustomerProof) => {
    setSelectedProof(proof);
    setFormOpen(true);
  };

  const handleUpdateProof = async (data: ProofFormData) => {
    if (!selectedProof) return false;
    const saved = await persistProof(data, selectedProof.id);
    if (saved) setSelectedProof(null);
    return saved;
  };

  const handleFormSubmit = async (data: ProofFormData) => {
    if (selectedProof) {
      return handleUpdateProof(data);
    } else {
      return handleAddProof(data);
    }
  };

  // ==========================================
  // DELETE
  // ==========================================

  const handleDeleteClick = (proof: CustomerProof) => {
    setProofToDelete(proof);
    setDeleteOpen(true);
  };

  const handleDeleteProof = async () => {
    if (!proofToDelete) return;

    setDeleting(true);
    const { error } = await createClient().from('customer_proofs').delete().eq('id', proofToDelete.id);
    if (error) { setError(error.message); notify(error.message, 'error'); setDeleting(false); return; }
    await loadProofs(); notify('Customer proof deleted.'); setDeleting(false);

    if (previewProof?.id === proofToDelete.id) {
      setPreviewProof(null);
    }

    setProofToDelete(null);
    setDeleteOpen(false);
  };

  // ==========================================
  // FILTER
  // ==========================================

  const filteredProofs = useMemo(() => {
    const keyword = search.toLowerCase().trim();

    return proofs.filter((proof) => {
      const matchesSearch = [proof.customerName, proof.projectName, proof.description, proof.category].join(' ').toLowerCase().includes(keyword);

      const matchesStatus = status === 'Semua Status' || proof.status === status;

      return matchesSearch && matchesStatus;
    });
  }, [proofs, search, status]);

  // ==========================================
  // RENDER
  // ==========================================

  return (
    <div className="space-y-6">
      <PageHeader
        title="Testimoni"
        description="Tangkapan layar hasil kerja atau percakapan dengan klien."
        action={
          <Button onClick={handleAddClick}>
            <Plus className="size-4" />
            Unggah bukti
          </Button>
        }
      />
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}

      <TestimonialTabs />

      {proofs.length > 0 && <ListFilters statuses={statuses} items={proofs} status={status} onStatus={setStatus} search={search} onSearch={setSearch} placeholder="Cari bukti" />}

      {filteredProofs.length > 0 ? (
        <List>
          {filteredProofs.map((proof, index) => (
            <ListRow key={proof.id} number={index + 1} image={proof.image} title={proof.projectName} status={proof.status} text={proof.description} meta={[proof.category, proof.createdAt]}>
              <Button variant="ghost" size="icon" title="Lihat" aria-label={`Lihat ${proof.projectName}`} onClick={() => setPreviewProof(proof)}><Eye /></Button>
              <Button variant="ghost" size="icon" title="Ubah" aria-label={`Ubah ${proof.projectName}`} onClick={() => handleEditClick(proof)}><Pencil /></Button>
              <Button variant="ghost" size="icon" title="Hapus" aria-label={`Hapus ${proof.projectName}`} className="text-destructive hover:text-destructive" onClick={() => handleDeleteClick(proof)}><Trash2 /></Button>
            </ListRow>
          ))}
        </List>
      ) : (
        <EmptyState icon={<Images className="size-6" />} title={proofs.length ? 'Bukti tidak ditemukan' : 'Belum ada bukti pengerjaan'} description={proofs.length ? 'Coba ubah pencarian atau filter Anda.' : 'Bagian ini baru tampil di website setelah ada bukti yang ditayangkan.'} />
      )}

      {/* ADD / EDIT FORM */}
      <ProofFormDialog
        services={services}
        open={formOpen}
        onOpenChange={(open) => {
          setFormOpen(open);

          if (!open) {
            setSelectedProof(null);
          }
        }}
        onSubmit={handleFormSubmit}
        initialData={selectedProof}
      />

      {/* IMAGE PREVIEW */}
      <Dialog
        open={Boolean(previewProof)}
        onOpenChange={(open) => {
          if (!open) setPreviewProof(null);
        }}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>{previewProof?.projectName ?? 'Pratinjau Bukti'}</DialogTitle>

            <DialogDescription>
              {previewProof?.customerName} · {previewProof?.category}
            </DialogDescription>
          </DialogHeader>

          {previewProof && (
            <div className="space-y-3">
              <div className="flex max-h-[65vh] justify-center overflow-hidden rounded-lg border border-border bg-muted/30 p-2">
                <Image src={previewProof.image} alt={previewProof.projectName} width={1200} height={900} unoptimized className="max-h-[60vh] w-auto max-w-full object-contain" />
              </div>

              {previewProof.description && <p className="text-sm text-muted-foreground">{previewProof.description}</p>}

              <div className="flex flex-wrap items-center justify-between gap-2">
                <StatusBadge status={previewProof.status} />

                <span className="text-xs text-muted-foreground">{previewProof.createdAt}</span>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* DELETE CONFIRMATION */}
      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={(open) => {
          setDeleteOpen(open);

          if (!open) {
            setProofToDelete(null);
          }
        }}
        title="Hapus Bukti Pelanggan?"
        description={`"${proofToDelete?.projectName ?? 'Bukti ini'}" dihapus permanen.`}
        confirmText="Hapus Bukti"
        cancelText="Batal"
        onConfirm={handleDeleteProof}
        loading={deleting}
      />
    </div>
  );
}
