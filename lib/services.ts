import { Code2, GraduationCap, Palette } from 'lucide-react';

const websitePage = '/services/pembuatan-website';
const thesisPage = '/services/bimbingan-skripsi-olah-data';
const designPage = '/services/desain-grafis-feed-instagram';

/** The page of a service from the database, matched on its name. Null when it has none yet. */
export function getServicePage(name: string) {
  if (/website/i.test(name)) return websitePage;
  if (/bimbingan skripsi|olah data/i.test(name)) return thesisPage;
  if (/\bcv\b/i.test(name)) return '/services/pembuatan-cv-ats';
  if (/\bppt\b/i.test(name)) return '/services/pembuatan-ppt';
  if (/desain (grafis|feed)/i.test(name)) return designPage;
  return null;
}

// The three service areas, Indonesian base copy with English beside it. Examples come from each tagline.
export const servicePillars = [
  {
    key: 'digital-tech',
    page: websitePage,
    pillar: { id: 'Digital & teknologi', en: 'Digital & technology' },
    tag: { id: 'Website & sistem', en: 'Websites & systems' },
    icon: Code2,
    tagline: {
      id: 'Website dan sistem digital untuk kebutuhan bisnis maupun personal.',
      en: 'Websites and digital systems for business and personal needs.',
    },
    examples: [
      { id: 'Website bisnis', en: 'Business websites' },
      { id: 'Website personal', en: 'Personal websites' },
      { id: 'Sistem digital', en: 'Digital systems' },
    ],
  },
  {
    key: 'creative-design',
    page: designPage,
    pillar: { id: 'Desain kreatif', en: 'Creative design' },
    tag: { id: 'Visual & konten', en: 'Visuals & content' },
    icon: Palette,
    tagline: {
      id: 'Materi visual yang mendukung identitas dan komunikasi Anda.',
      en: 'Visual material that supports your identity and communication.',
    },
    examples: [
      { id: 'Identitas visual', en: 'Visual identity' },
      { id: 'Materi komunikasi', en: 'Communication material' },
      { id: 'Konten visual', en: 'Visual content' },
    ],
  },
  {
    key: 'academic-support',
    page: thesisPage,
    pillar: { id: 'Pendampingan akademik', en: 'Academic support' },
    tag: { id: 'Riset & penulisan', en: 'Research & writing' },
    icon: GraduationCap,
    tagline: {
      id: 'Dukungan untuk riset, analisis data, dan penyiapan dokumen akademik.',
      en: 'Support for research, data analysis and academic documents.',
    },
    examples: [
      { id: 'Riset', en: 'Research' },
      { id: 'Analisis data', en: 'Data analysis' },
      { id: 'Dokumen akademik', en: 'Academic documents' },
    ],
  },
];
