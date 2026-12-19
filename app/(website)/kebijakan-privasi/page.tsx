import { PageIntro } from '@/components/website/sections/ContentSections';
import LegalSections from '@/components/website/sections/LegalSections';
import { T } from '@/components/website/i18n';
import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({
  title: 'Kebijakan Privasi | DigiJockeys',
  description: 'Data apa yang dikumpulkan DigiJockeys, untuk apa dipakai, dan kapan data serta naskah klien dihapus.',
  path: '/kebijakan-privasi',
  index: false,
});

export default function PrivacyPage() {
  return (
    <>
      <PageIntro
        title={<T en="Privacy policy">Kebijakan privasi</T>}
        text={<T en="What data we collect, what we use it for, and when we delete it.">Data apa yang kami kumpulkan, untuk apa dipakai, dan kapan dihapus.</T>}
      />
      <LegalSections page="privacy" />
    </>
  );
}
