import { Code2, GraduationCap, Palette } from 'lucide-react';

// The three service areas, Indonesian base copy with English beside it. Examples come from each tagline.
export const servicePillars = [
  {
    key: 'digital-tech',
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
