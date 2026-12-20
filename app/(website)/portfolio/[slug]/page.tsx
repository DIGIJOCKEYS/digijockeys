import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { AppWindow, ArrowUpRight, BriefcaseBusiness, Clock, LockKeyhole, ShieldCheck, Users } from 'lucide-react';
import TechIcon from '@/components/shared/TechIcon';
import CTASection from '@/components/website/sections/CTASection';
import { PageIntro, ProjectCard, SectionHeading } from '@/components/website/sections/ContentSections';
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

const privacyNote = {
  id: 'Sebagian screenshot menggunakan data simulasi atau data yang telah disamarkan untuk menjaga kerahasiaan klien.',
  en: 'Some screenshots use simulated or masked data to keep client information confidential.',
};

const factIcon = 'flex size-11 shrink-0 items-center justify-center rounded-xl bg-brand-accent/12 text-brand-accent';

export default async function ProjectPage({ params }: PageProps<'/portfolio/[slug]'>) {
  const { slug } = await params;
  const projects = await getProjects();
  const project = projects.find((item) => item.slug === slug);
  if (!project) notFound();

  const { project_name: name, description, details } = project;
  const { technologies, features } = details;
  const images = [project.cover_image, ...project.portfolio_images.map((image) => image.image_path)].filter((src) => src !== null);
  const facts = [
    { icon: AppWindow, label: { id: 'Jenis', en: 'Type' }, id: details.type, en: details.type_en },
    { icon: Users, label: { id: 'Pengguna', en: 'Users' }, id: details.users, en: details.users_en },
    { icon: BriefcaseBusiness, label: { id: 'Peran DigiJockeys', en: 'Our role' }, id: details.role, en: details.role_en },
    { icon: Clock, label: { id: 'Durasi pengerjaan', en: 'Duration' }, id: details.duration, en: details.duration_en },
  ].filter((fact) => fact.id);
  const story = projectStory(description);
  const english = projectStory(details.description_en || description);
  const hasFacts = facts.length > 0 || technologies.length > 0 || details.facts.length > 0;
  const steps = [
    { title: { id: 'Masalah klien', en: 'The problem' }, id: details.problem, en: details.problem_en },
    { title: { id: 'Solusi yang dibuat', en: 'The solution' }, id: details.solution, en: details.solution_en },
  ].filter((step) => step.id);
  // Problem and solution retell the description, so its longer part is only needed without them.
  const rest = steps.length ? '' : story.rest;
  const shared = (item: (typeof projects)[number]) => item.details.categories.filter((category) => details.categories.includes(category)).length;
  const related = projects.filter((item) => item.slug !== slug).sort((a, b) => shared(b) - shared(a)).slice(0, 3);

  return (
    <>
      <PageIntro
        back={{ href: '/portfolio', id: 'Semua portofolio', en: 'All projects' }}
        title={<T en={details.title_en || name}>{name}</T>}
        text={story.lead && <T en={english.lead}>{story.lead}</T>}
      />

      {images.length > 0 && (
        <section aria-labelledby="screens-title" className="py-8 sm:py-11">
          <div className="container-site">
            <SectionHeading id="screens-title" title={<T en="A look at the result">Tampilan aplikasi</T>} />
            <div className="mt-6 sm:mt-10">
              <ProjectScreens name={name} images={images} />
            </div>
          </div>
        </section>
      )}

      {(hasFacts || features.length > 0 || steps.length > 0 || rest) && (
        <section aria-label={name} className="border-t border-border py-10 sm:py-14">
          <div className="container-site grid items-start gap-10 md:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)] md:gap-10 lg:grid-cols-[20rem_minmax(0,1fr)] lg:gap-20">
            {hasFacts && (
              <dl className="grid divide-y divide-border rounded-3xl border border-border bg-card px-6 max-md:order-last md:sticky md:top-24">
                {facts.map(({ icon: Icon, label, id, en }) => (
                  <div key={label.id} className="flex items-center gap-4 py-5">
                    <span className={factIcon}><Icon className="size-5" aria-hidden="true" /></span>
                    <div className="min-w-0">
                      <dt className="text-sm text-muted-foreground"><T en={label.en}>{label.id}</T></dt>
                      <dd className="mt-0.5 font-semibold leading-snug text-foreground"><T en={en || id}>{id}</T></dd>
                    </div>
                  </div>
                ))}
                {details.facts.map((fact) => (
                  <div key={fact.title} className="py-4">
                    <dt className="text-sm text-muted-foreground"><T en={fact.title_en || fact.title}>{fact.title}</T></dt>
                    <dd className="mt-0.5 font-semibold leading-snug text-foreground"><T en={fact.text_en || fact.text}>{fact.text}</T></dd>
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

            {(features.length > 0 || steps.length > 0 || rest) && (
              <div className="grid gap-10">
                {steps.map(({ title, id, en }) => (
                  <div key={title.id}>
                    <SectionHeading title={<T en={title.en}>{title.id}</T>} />
                    <p className="mt-4 max-w-[60ch] text-base leading-relaxed text-muted-foreground sm:text-lg"><T en={en || id}>{id}</T></p>
                  </div>
                ))}
                {(features.length > 0 || rest) && (
                  <div>
                    <SectionHeading title={<T en="Main features">Fitur utama</T>} />
                    {rest && <p className="mt-5 max-w-[54ch] text-base leading-relaxed text-muted-foreground"><T en={english.rest || rest}>{rest}</T></p>}
                    <ul className="mt-6 grid gap-x-10 gap-y-6 lg:grid-cols-2 lg:gap-y-8">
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
            )}
          </div>
        </section>
      )}

      <section aria-labelledby={details.result ? 'result-title' : undefined} aria-label={details.result ? undefined : 'Privasi data'} className="border-t border-border py-10 sm:py-14">
        <div className="container-site grid gap-6">
          {details.result && (
            <div>
              <SectionHeading id="result-title" title={<T en="The result">Hasil</T>} />
              <p className="mt-4 max-w-[60ch] text-base leading-relaxed text-muted-foreground sm:text-lg"><T en={details.result_en || details.result}>{details.result}</T></p>
            </div>
          )}
          <div className="grid gap-2.5 rounded-2xl bg-muted px-4 py-3.5 text-sm leading-relaxed text-foreground/85">
            <p className="flex items-start gap-2.5">
              <ShieldCheck className="mt-0.5 size-4 shrink-0 text-brand-accent" aria-hidden="true" />
              <span>{story.note ? <T en={english.note || story.note}>{story.note}</T> : <T en={privacyNote.en}>{privacyNote.id}</T>}</span>
            </p>
            {details.confidential && (
              <p className="flex items-start gap-2.5">
                <LockKeyhole className="mt-0.5 size-4 shrink-0 text-brand-accent" aria-hidden="true" />
                <span><T en="Confidential project: technical details are available in private, with the client's permission.">Proyek rahasia: detail teknis tersedia secara privat berdasarkan izin klien.</T></span>
              </p>
            )}
          </div>
        </div>
      </section>

      <CTASection />

      {related.length > 0 && (
        <section aria-labelledby="related-title" className="border-t border-border py-10 sm:py-14">
          <div className="container-site">
            <SectionHeading id="related-title" title={<T en="Other projects">Proyek lainnya</T>} />
            <div className="mt-6 grid gap-5 sm:mt-8 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((item) => <ProjectCard key={item.id} project={item} />)}
            </div>
          </div>
        </section>
      )}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: breadcrumbs([{ name: 'Portofolio', path: '/portfolio' }, { name, path: `/portfolio/${slug}` }]) }} />
    </>
  );
}
