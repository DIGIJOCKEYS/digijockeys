import { PageIntro } from '@/components/website/sections/ContentSections';
import LegalSections from '@/components/website/sections/LegalSections';
import { T } from '@/components/website/i18n';
import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({
  title: 'Syarat Layanan | DigiJockeys',
  description: 'Ketentuan pemesanan, DP 50%, pembatalan, revisi, dan waktu pengerjaan layanan DigiJockeys.',
  path: '/syarat-layanan',
  index: false,
});

export default function TermsPage() {
  return (
    <>
      <PageIntro
        title={<T en="Terms of service">Syarat layanan</T>}
        text={<T en="How orders, payment, cancellation, revisions and timelines work.">Ketentuan pemesanan, pembayaran, pembatalan, revisi, dan waktu pengerjaan.</T>}
      />
      <LegalSections page="terms" />
    </>
  );
}
