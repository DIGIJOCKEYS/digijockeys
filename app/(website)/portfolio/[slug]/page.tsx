import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { AppWindow, ArrowUpRight, Users } from 'lucide-react';
import TechIcon from '@/components/shared/TechIcon';
import CTASection from '@/components/website/sections/CTASection';
import { PageIntro, SectionHeading } from '@/components/website/sections/ContentSections';
import ProjectScreens from '@/components/website/sections/ProjectScreens';
import { T } from '@/components/website/i18n';
import { projectStory } from '@/lib/project-story';
import { breadcrumbs, pageMetadata, shorten } from '@/lib/seo';
import { getProjects } from '@/lib/supabase/public-data';

const getProject = async (slug: string) => (await getProjects()).find((project) => project.slug === slug);

export async function generateStaticParams() {
  const projects = await getProjects();
  // Next needs at least one path at build time; without projects this one is simply "not found".
  return projects.length ? projects.map(({ slug }) => ({ slug })) : [{ slug: 'proyek' }];
}

export async function generateMetadata({ params }: PageProps<'/portfolio/[slug]'>): Promise<Metadata> {
  const { slug } = await params;
  const project = await getProject(slug);
  if (!project) return {};
  const { type, technologies } = project.details;
  return pageMetadata({
    title: `${project.project_name}${type ? ` – ${type}` : ''} | DigiJockeys`,
    description: shorten(project.description || `Proyek ${project.project_name} yang dikerjakan DigiJockeys.`),
    path: `/portfolio/${slug}`,
    index: false, // Google only needs the /portfolio list
    keywords: [project.project_name, project.category, type, ...technologies].filter(Boolean),
  });
}

const factIcon = 'flex size-11 shrink-0 items-center justify-center rounded-xl bg-brand-accent/12 text-brand-accent';

export default async function ProjectPage({ params }: PageProps<'/portfolio/[slug]'>) {
  const { slug } = await params;
  const project = await getProject(slug);
  if (!project) notFound();

  const { project_name: name, description, details } = project;
  const { technologies, features } = details;
  const images = [project.cover_image, ...project.portfolio_images.map((image) => image.image_path)].filter((src) => src !== null);
  const facts = [
    { icon: AppWindow, label: { id: 'Jenis', en: 'Type' }, id: details.type, en: details.type_en },
    { icon: Users, label: { id: 'Pengguna', en: 'Users' }, id: details.users, en: details.users_en },
  ].filter((fact) => fact.id);
  const story = projectStory(description);
  const english = projectStory(details.description_en || description);
  const hasFacts = facts.length > 0 || technologies.length > 0;

  return (
    <>
      <PageIntro
        back={{ href: '/portfolio', id: 'Semua portofolio', en: 'All projects' }}
        title={<T en={details.title_en || name}>{name}</T>}
        text={story.lead && <T en={english.lead}>{story.lead}</T>}
      />

      {images.length > 0 && (
        <section aria-labelledby="screens-title" className="py-10 sm:py-16">
          <div className="container-site">
            <SectionHeading id="screens-title" title={<T en="A look at the result">Tampilan aplikasi</T>} />
            <div className="mt-6 sm:mt-10">
              <ProjectScreens name={name} images={images} />
            </div>
            {story.note && <p className="mt-6 max-w-[54ch] text-sm leading-relaxed text-muted-foreground"><T en={english.note || story.note}>{story.note}</T></p>}
          </div>
        </section>
      )}

      {(hasFacts || features.length > 0 || story.rest) && (
        <section aria-label={name} className="border-t border-border py-14 sm:py-20">
          <div className="container-site grid items-start gap-10 md:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)] md:gap-10 lg:grid-cols-[20rem_minmax(0,1fr)] lg:gap-20">
            {hasFacts && (
              <dl className="grid divide-y divide-border rounded-3xl border border-border bg-card px-6 md:sticky md:top-24">
                {facts.map(({ icon: Icon, label, id, en }) => (
                  <div key={label.id} className="flex items-center gap-4 py-5">
                    <span className={factIcon}><Icon className="size-5" aria-hidden="true" /></span>
                    <div className="min-w-0">
                      <dt className="text-sm text-muted-foreground"><T en={label.en}>{label.id}</T></dt>
                      <dd className="mt-0.5 font-semibold leading-snug text-foreground"><T en={en || id}>{id}</T></dd>
                    </div>
                  </div>
                ))}
                {technologies.length > 0 && (
                  <div className="py-5">
                    <dt className="text-sm text-muted-foreground"><T en="Technology">Teknologi</T></dt>
                    <dd>
                      <ul className="mt-3 flex flex-wrap gap-2">
                        {technologies.map((technology) => (
                          <li key={technology} className="inline-flex h-10 items-center gap-2 rounded-full border border-border px-3.5 text-sm font-semibold text-foreground">
                            <TechIcon name={technology} />
                            {technology}
                          </li>
                        ))}
                      </ul>
                    </dd>
                  </div>
                )}
                {project.project_url && (
                  <div className="py-5">
                    <dt className="sr-only"><T en="Link">Tautan</T></dt>
                    <dd>
                      <a href={project.project_url} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-foreground">
                        <span className="link-draw"><T en="Open the app">Buka aplikasi</T></span>
                        <ArrowUpRight className="size-4" aria-hidden="true" />
                      </a>
                    </dd>
                  </div>
                )}
              </dl>
            )}

            {(features.length > 0 || story.rest) && (
              <div>
                <SectionHeading title={<T en="What we built">Yang kami kerjakan</T>} />
                {story.rest && <p className="mt-5 max-w-[54ch] text-base leading-relaxed text-muted-foreground"><T en={english.rest || story.rest}>{story.rest}</T></p>}
                <ul className="mt-8 grid gap-x-10 gap-y-6 lg:grid-cols-2 lg:gap-y-8">
                  {features.map((feature) => (
                    <li key={feature.title} className="border-t border-border pt-5">
                      <h3 className="text-lg font-bold tracking-tight text-foreground"><T en={feature.title_en || feature.title}>{feature.title}</T></h3>
                      <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground"><T en={feature.text_en || feature.text}>{feature.text}</T></p>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </section>
      )}

      <CTASection />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: breadcrumbs([{ name: 'Portofolio', path: '/portfolio' }, { name, path: `/portfolio/${slug}` }]) }} />
    </>
  );
}
