'use client';

import { useEffect, useState } from 'react';

export type ClosedReason = 'cancelled' | 'paid' | 'not_found';

const texts: Record<ClosedReason, { title: string; text: string }> = {
  cancelled: { title: 'Pesanan ini dibatalkan', text: 'Invoice-nya tidak berlaku lagi, jadi tidak perlu dibayar.' },
  paid: { title: 'Invoice ini sudah lunas', text: 'Terima kasih. Link ini hanya aktif sampai 1 hari setelah lunas. Kalau masih perlu invoice atau kwitansinya, hubungi kami.' },
  not_found: { title: 'Invoice tidak ditemukan', text: 'Periksa lagi link yang Anda terima, atau hubungi kami.' },
};

const buttonClass =
  'inline-flex min-h-11 items-center justify-center rounded-lg px-4 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0e1822]';

const SECONDS = 10;

/** Why a client's link shows no invoice, then the home page. Says nothing about the order itself. */
export default function ClosedInvoice({ reason, home, whatsapp }: { reason: ClosedReason; home: string; whatsapp: string | null }) {
  const [left, setLeft] = useState<number | null>(SECONDS); // null: the visitor chose to stay

  useEffect(() => {
    if (left === null) return;
    // replace: "back" must not return here and leave again.
    if (left === 0) return window.location.replace(home);
    const timer = setTimeout(() => setLeft(left - 1), 1000);
    return () => clearTimeout(timer);
  }, [left, home]);

  const { title, text } = texts[reason];
  return (
    <main className="flex min-h-dvh items-center justify-center bg-[#e6e9ed] px-4 py-8 text-[#0f1a2a]">
      <div className="w-full max-w-md rounded-lg bg-white p-6 sm:p-8">
        <p className="text-sm font-semibold text-[#4f5a6a]">DigiJockeys</p>
        <h1 className="mt-2 text-2xl font-bold tracking-tight">{title}</h1>
        <p className="mt-3 leading-relaxed text-[#4f5a6a]">{text}</p>
        <div className="mt-6 flex flex-col gap-2 sm:flex-row">
          <a href={home} className={`${buttonClass} bg-[#0e1822] text-white hover:bg-[#1c2a3a]`}>Ke beranda</a>
          {whatsapp && <a href={whatsapp} target="_blank" rel="noopener noreferrer" className={`${buttonClass} border border-[#c3cad2] hover:bg-[#f1f3f5]`}>Hubungi lewat WhatsApp</a>}
        </div>
        {left !== null && (
          <p className="mt-5 text-sm text-[#4f5a6a]">
            Anda akan dibawa ke beranda dalam {left} detik.{' '}
            <button type="button" onClick={() => setLeft(null)} className="min-h-6 font-semibold text-[#0f1a2a] underline underline-offset-4">Tetap di sini</button>
          </p>
        )}
      </div>
    </main>
  );
}
