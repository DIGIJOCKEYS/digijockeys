import Image from 'next/image';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { T } from '@/components/website/i18n';

export const metadata = { title: 'Halaman tidak ditemukan' };

export default function NotFound() {
  return (
    <div className="container-site flex min-h-[100svh] flex-col items-start justify-center py-24">
      <Image src="/logo.png" alt="" width={56} height={56} className="rounded-2xl" />
      <h1 className="mt-8 text-balance text-[clamp(2.1rem,5.4vw,3.75rem)] font-bold leading-[1.05] tracking-[-0.035em] text-foreground">
        <T en="Page not found">Halaman tidak ditemukan</T>
      </h1>
      <p className="mt-4 max-w-[46ch] text-base leading-relaxed text-muted-foreground sm:text-lg">
        <T en="The address may be mistyped, or the page has been moved or removed.">Alamatnya mungkin salah ketik, atau halamannya sudah dipindah atau dihapus.</T>
      </p>
      <div className="mt-8 flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
        <Button render={<Link href="/" />} className="h-12 rounded-full px-7 text-[15px] font-semibold"><T en="Go to the home page">Ke beranda</T></Button>
        <Button render={<Link href="/services" />} variant="outline" className="h-12 rounded-full bg-transparent px-7 text-[15px] font-semibold"><T en="View services">Lihat layanan</T></Button>
      </div>
    </div>
  );
}
