'use client';

import { useCallback, useEffect, useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import ConfirmDialog from '@/components/shared/ConfirmDialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { createClient } from '@/lib/supabase/client';
import { BANK_COLUMNS, type BankAccount } from '@/lib/invoices';
import BankAccountDialog from './BankAccountDialog';
import { BankLogo, LoadState, saveErrorText } from './fields';

/** The accounts that can be shown on an invoice. Mount it only while open. */
export default function BankAccountsDialog({ onClose }: { onClose: () => void }) {
  const [accounts, setAccounts] = useState<BankAccount[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [editing, setEditing] = useState<BankAccount | 'new' | null>(null);
  const [deleting, setDeleting] = useState<BankAccount | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    const { data, error: failure } = await createClient().from('bank_accounts').select(BANK_COLUMNS).order('created_at', { ascending: false });
    setFailed(Boolean(failure));
    if (!failure) setAccounts(data as BankAccount[]);
  }, []);

  useEffect(() => {
    // Initial fetch from Supabase; state is set once the request resolves.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  const toggle = async (account: BankAccount) => {
    setError('');
    const { error: failure } = await createClient().from('bank_accounts').update({ is_active: !account.is_active }).eq('id', account.id);
    if (failure) return setError(saveErrorText(failure));
    void load();
  };

  const remove = async () => {
    if (!deleting) return;
    setBusy(true);
    setError('');
    const db = createClient();
    const { error: failure } = await db.from('bank_accounts').delete().eq('id', deleting.id);
    if (!failure && deleting.logo_path) await db.storage.from('site-media').remove([deleting.logo_path]);
    setBusy(false);
    setDeleting(null);
    if (failure) return setError(failure.code === '23503' ? `${deleting.bank_name} sudah dipakai di invoice, jadi tidak bisa dihapus. Nonaktifkan saja supaya tidak muncul di invoice baru.` : saveErrorText(failure));
    void load();
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="text-lg">Daftar rekening</DialogTitle>
          <DialogDescription>Rekening yang aktif bisa dipilih saat membuat invoice.</DialogDescription>
        </DialogHeader>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <LoadState loading={!accounts} failed={failed} />
        {accounts?.length === 0 && <p className="text-muted-foreground">Belum ada rekening. Tambahkan bank atau e-wallet yang dipakai klien untuk membayar.</p>}
        {Boolean(accounts?.length) && (
          <ul className="divide-y divide-border rounded-lg border border-border">
            {accounts?.map((account, index) => (
              <li key={account.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
                <div className={`flex min-w-0 flex-1 items-center gap-3 ${account.is_active ? '' : 'opacity-60'}`}>
                  <span className="w-6 shrink-0 text-right text-muted-foreground tabular-nums">{index + 1}</span>
                  {account.logo_path && <BankLogo path={account.logo_path} />}
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-2 text-muted-foreground">{account.bank_name}{!account.is_active && <Badge variant="secondary">Nonaktif</Badge>}</p>
                    <p className="text-base font-semibold tabular-nums">{account.account_number}</p>
                    <p>a.n. {account.account_holder}</p>
                  </div>
                </div>
                <div className="flex items-center gap-1 self-end sm:self-auto">
                  <Button variant="outline" size="sm" onClick={() => toggle(account)}>{account.is_active ? 'Nonaktifkan' : 'Aktifkan'}</Button>
                  <Button variant="ghost" size="icon" aria-label={`Ubah ${account.bank_name}`} title="Ubah" onClick={() => setEditing(account)}><Pencil /></Button>
                  <Button variant="ghost" size="icon" aria-label={`Hapus ${account.bank_name}`} title="Hapus" className="text-destructive hover:text-destructive" onClick={() => setDeleting(account)}><Trash2 /></Button>
                </div>
              </li>
            ))}
          </ul>
        )}
        {accounts && <Button onClick={() => setEditing('new')}><Plus />Tambah rekening</Button>}

        {editing && (
          <BankAccountDialog
            account={editing === 'new' ? null : editing}
            onClose={() => setEditing(null)}
            onSaved={() => {
              setEditing(null);
              void load();
            }}
          />
        )}
        <ConfirmDialog
          open={Boolean(deleting)}
          onOpenChange={(open) => !open && setDeleting(null)}
          title="Hapus rekening ini?"
          description={deleting ? `${deleting.bank_name} ${deleting.account_number} a.n. ${deleting.account_holder}` : ''}
          confirmText="Hapus"
          cancelText="Batal"
          onConfirm={remove}
          loading={busy}
        />
      </DialogContent>
    </Dialog>
  );
}
