import { HERO_PROJECTS, defaultHero, type HeroPick } from './home-hero.ts';

type Copy = { id: string; en: string };

// What a project solved, under its picture on the home page. Shortened from the project's own description; keep them in step with it.
const stories: Record<string, { need: Copy; result: Copy }> = {
  'permintaan-email-opd': {
    need: { id: 'OPD perlu mengajukan akun email dan tahu sampai mana prosesnya.', en: 'Agencies needed to request email accounts and see how far each request had come.' },
    result: { id: 'Pengajuan, verifikasi petugas, dan riwayat akun ada di satu aplikasi.', en: 'Requests, officer checks and account history live in one app.' },
  },
  'nescafe-coffee-operations-inventory': {
    need: { id: 'Stok gudang, stok outlet, dan penjualan per shift perlu tercatat di satu tempat.', en: 'Warehouse stock, outlet stock and sales per shift had to be recorded in one place.' },
    result: { id: 'Setiap penjualan langsung mengurangi stok, dan laporannya bisa diunduh ke Excel.', en: 'Every sale updates the stock right away, and reports export to Excel.' },
  },
  'sistem-antrian': {
    need: { id: 'Petugas cabang perlu mengatur antrean dan memantau pelayanan.', en: 'Branch staff needed to manage the queue and follow the service.' },
    result: { id: 'Nomor antrean langsung dibuat, dan statusnya diperbarui secara realtime.', en: 'Queue numbers are created at once, and their status updates in real time.' },
  },
};

type Project = { slug: string; cover_image: string | null; portfolio_images: Array<{ image_path: string }> };

/** Three projects for the home page, in the admin's order. A chosen one that was removed or hidden is replaced by the newest other project. */
export function pickHomeProjects<P extends Project>(projects: P[], picks: HeroPick[] = defaultHero.projects) {
  const pickOf = (project: P) => picks.find(({ slug }) => slug === project.slug);
  const chosen = picks.flatMap(({ slug }) => projects.find((project) => project.slug === slug) ?? []);
  return [...chosen, ...projects.filter((project) => !pickOf(project))].slice(0, HERO_PROJECTS).map((project) => {
    const { label, label_en, photo } = pickOf(project) ?? { label: '', label_en: '', photo: 0 };
    const { need = null, result = null } = stories[project.slug] ?? {};
    const photos = project.portfolio_images;
    return { ...project, label: label ? { id: label, en: label_en || label } : null, need, result, screen: (photos[photo] ?? photos[0])?.image_path ?? project.cover_image };
  });
}

/** The picked projects as the hero laptop shows them. */
export const toHeroProjects = (picked: Array<{ slug: string; project_name: string; details: { title_en: string }; label: Copy | null; screen: string | null }>) =>
  picked.flatMap(({ slug, project_name, details, label, screen }) => (screen ? [{ slug, name: project_name, name_en: details.title_en || project_name, label, screen }] : []));
