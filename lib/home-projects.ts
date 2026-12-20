import { HERO_PROJECTS, defaultHero, type HeroPick } from './home-hero.ts';

type Copy = { id: string; en: string };

type Project = { slug: string; cover_image: string | null; portfolio_images: Array<{ image_path: string }> };

/** Three projects for the home page, in the admin's order. A chosen one that was removed or hidden is replaced by the newest other project. */
export function pickHomeProjects<P extends Project>(projects: P[], picks: HeroPick[] = defaultHero.projects) {
  const pickOf = (project: P) => picks.find(({ slug }) => slug === project.slug);
  const chosen = picks.flatMap(({ slug }) => projects.find((project) => project.slug === slug) ?? []);
  return [...chosen, ...projects.filter((project) => !pickOf(project))].slice(0, HERO_PROJECTS).map((project) => {
    const { label, label_en, photo } = pickOf(project) ?? { label: '', label_en: '', photo: 0 };
    const photos = project.portfolio_images;
    return { ...project, label: label ? { id: label, en: label_en || label } : null, screen: (photos[photo] ?? photos[0])?.image_path ?? project.cover_image };
  });
}

/** The picked projects as the hero laptop shows them. */
export const toHeroProjects = (picked: Array<{ slug: string; project_name: string; details: { title_en: string; type: string; type_en: string }; label: Copy | null; screen: string | null }>) =>
  picked.flatMap(({ slug, project_name, details, label, screen }) => (screen ? [{ slug, name: project_name, name_en: details.title_en || project_name, type: details.type, type_en: details.type_en || details.type, label, screen }] : []));
