'use client';

import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { reviewRequest } from '@/lib/reviews';

/** The message that asks a client for a review, with a link to the form. */
export default function ReviewRequestDialog({ services, onClose }: { services: string[]; onClose: () => void }) {
  const [service, setService] = useState('');
  const [copied, setCopied] = useState(false);
  const [failed, setFailed] = useState(false);
  const message = reviewRequest(service);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
      setFailed(false);
    } catch {
      setFailed(true);
    }
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-lg">Minta ulasan</DialogTitle>
          <DialogDescription>Pilih layanannya, salin pesannya, lalu kirim ke klien lewat WhatsApp.</DialogDescription>
        </DialogHeader>
        <div className="space-y-2">
          <Label htmlFor="request-service">Layanan</Label>
          <select id="request-service" value={service} onChange={(event) => { setService(event.target.value); setCopied(false); }} className="h-11 w-full rounded-md border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30">
            <option value="">Klien memilih sendiri</option>
            {services.map((name) => <option key={name} value={name}>{name}</option>)}
          </select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="request-message">Pesan</Label>
          <Textarea id="request-message" value={message} readOnly rows={7} onFocus={(event) => event.target.select()} />
        </div>
        {failed && <p role="alert" className="text-sm text-destructive">Pesan tidak bisa disalin otomatis. Klik kotak pesan, lalu tekan Ctrl+C.</p>}
        <Button className="h-11" onClick={copy}>{copied ? <Check /> : <Copy />}{copied ? 'Pesan disalin' : 'Salin pesan'}</Button>
      </DialogContent>
    </Dialog>
  );
}
