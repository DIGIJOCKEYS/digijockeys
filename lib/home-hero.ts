export type HeroFact = { value: string; label: string; label_en: string };
/** A project on the laptop. `photo` is its place in the project's gallery; an empty label shows the project's name. */
export type HeroPick = { slug: string; label: string; label_en: string; photo: number };
export type HomeHero = { title: string; title_en: string; text: string; text_en: string; note: string; note_en: string; facts: HeroFact[]; projects: HeroPick[] };

export const HERO_PROJECTS = 3;

// Shown until the hero is saved in /admin/home. Only facts the owner can back up; 40+ clients is the owner's figure, December 2026.
export const defaultHero: HomeHero = {
  title: 'Website, desain, dan pendampingan akademik yang jelas prosesnya.',
  title_en: 'Websites, design and academic support with a clear process.',
  text: 'Untuk bisnis, individu, dan mahasiswa. Isi pekerjaan, harga, dan waktunya disepakati sebelum pengerjaan dimulai.',
  text_en: 'For businesses, individuals and students. We agree on the work, price and timeline before anything starts.',
  note: 'Konsultasi gratis. Dibalas di bawah 24 jam, setiap hari.',
  note_en: 'Free consultation. We reply within 24 hours, every day.',
  facts: [
    { value: '40+', label: 'klien terbantu', label_en: 'clients helped' },
    { value: '2024', label: 'mulai melayani', label_en: 'serving since' },
    { value: '3', label: 'bidang layanan', label_en: 'service areas' },
  ],
  projects: [
    { slug: 'permintaan-email-opd', label: 'Email OPD', label_en: 'Agency email', photo: 0 },
    { slug: 'nescafe-coffee-operations-inventory', label: 'Stok kedai kopi', label_en: 'Coffee shop stock', photo: 2 },
    { slug: 'sistem-antrian', label: 'Antrian nasabah', label_en: 'Customer queue', photo: 0 },
  ],
};

/** "40+" -> 40 and "+". Null when it does not start with a whole number: the website counts up to it. */
export function splitFact(value: string) {
  const match = /^(\d{1,6})(\D{0,3})$/.exec(value.trim());
  return match && { number: Number(match[1]), suffix: match[2] };
}

/** What keeps the hero from being shown, in words for the admin. Null when it is fine. */
export function heroProblem({ title, text, facts }: HomeHero) {
  if (!title.trim() || !text.trim()) return 'Judul dan kalimat penjelas wajib diisi.';
  if (facts.length !== 3 || facts.some((fact) => !splitFact(fact.value))) return 'Angka diisi seperti 40+ atau 2024, tanpa titik.';
  if (facts.some((fact) => !fact.label.trim())) return 'Keterangan ketiga angka wajib diisi.';
  return null;
}

const toText = (value: unknown) => (typeof value === 'string' ? value.trim() : '');
const toList = (value: unknown): Record<string, unknown>[] => (Array.isArray(value) ? value.filter((item) => item && typeof item === 'object') : []);

/** Reads the saved or typed hero. Null when it cannot be shown. */
export function parseHero(value: unknown): HomeHero | null {
  if (!value || typeof value !== 'object') return null;
  const data = value as Record<string, unknown>;
  const picks = toList(data.projects)
    .map((item) => ({ slug: toText(item.slug), label: toText(item.label), label_en: toText(item.label_en), photo: Number.isInteger(item.photo) ? Math.max(0, item.photo as number) : 0 }))
    .filter(({ slug }, index, all) => slug && all.findIndex((other) => other.slug === slug) === index);
  const hero: HomeHero = {
    title: toText(data.title), title_en: toText(data.title_en),
    text: toText(data.text), text_en: toText(data.text_en),
    note: toText(data.note), note_en: toText(data.note_en),
    facts: toList(data.facts).map((item) => ({ value: toText(item.value), label: toText(item.label), label_en: toText(item.label_en) })),
    projects: picks.slice(0, HERO_PROJECTS),
  };
  return heroProblem(hero) ? null : hero;
}
