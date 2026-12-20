import Image from 'next/image';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight, BriefcaseBusiness, Star } from 'lucide-react';
import { Reveal } from '@/components/website/Motion';
import LoadMoreGrid from '@/components/website/LoadMoreGrid';
import { T } from '@/components/website/i18n';
import { projectStory } from '@/lib/project-story';
import { getWhatsAppUrl, serviceMessage } from '@/lib/social';
import { extractServiceName } from '@/lib/supabase/client-utils';
import type { getProjects, getTestimonials, ServiceGroup } from '@/lib/supabase/public-data';

export type Project = Awaited<ReturnType<typeof getProjects>>[number];
export type Review = Awaited<ReturnType<typeof getTestimonials>>[number];

export const cardBase = 'card-hover-border rounded-3xl border border-border bg-card';
const gridThree = 'grid gap-5 sm:grid-cols-2 md:grid-cols-3';

/** Top of every inner page: the page's single h1. `back` links a detail page to its list. */
export function PageIntro({ title, text, back }: { title: ReactNode; text: ReactNode; back?: { href: string; id: string; en: string } }) {
  return (
    <header className="border-b border-border pb-8 pt-20 sm:pb-10 sm:pt-28">
      <div className="container-site">
        {back && (
          <Link href={back.href} className="-mt-3 mb-2 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-muted-foreground transition-colors hover:text-foreground">
            <ArrowLeft className="size-4" aria-hidden="true" />
            <T en={back.en}>{back.id}</T>
          </Link>
        )}
        <h1 className="enter max-w-[18ch] text-balance text-[clamp(2.25rem,5.4vw,4.25rem)] font-bold leading-[1.05] tracking-[-0.035em] text-foreground">{title}</h1>
        <p className="enter mt-5 max-w-[52ch] text-base leading-relaxed text-muted-foreground sm:text-lg [--enter-delay:0.08s]">{text}</p>
      </div>
    </header>
  );
}

export function SectionHeading({ id, title, text, action }: { id?: string; title: ReactNode; text?: ReactNode; action?: ReactNode }) {
  return (
    <Reveal className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
      <div>
        <h2 id={id} className="max-w-[20ch] text-balance text-[clamp(1.85rem,3.6vw,2.75rem)] font-bold leading-[1.1] tracking-[-0.03em] text-foreground">
          {title}
        </h2>
        {text && <p className="mt-4 max-w-[52ch] text-base leading-relaxed text-muted-foreground sm:text-lg">{text}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </Reveal>
  );
}

export function EmptyNote({ title, text }: { title: ReactNode; text: ReactNode }) {
  return (
    <div className="rounded-3xl border border-dashed border-border px-6 py-14 text-center">
      <p className="font-semibold text-foreground">{title}</p>
      <p className="mx-auto mt-1 max-w-[46ch] text-sm leading-relaxed text-muted-foreground">{text}</p>
    </div>
  );
}

function CoverImage({ src, alt, className = 'aspect-[16/10]' }: { src: string | null; alt: string; className?: string }) {
  return (
    <div className={`relative overflow-hidden bg-muted ${className}`}>
      {src ? (
        <Image src={src} alt={alt} fill sizes="(max-width: 640px) 100vw, (max-width: 768px) 50vw, 33vw" className="object-cover transition-transform duration-700 group-hover:scale-[1.03]" />
      ) : (
        <div className="flex h-full items-center justify-center">
          <BriefcaseBusiness className="size-8 text-muted-foreground/50" aria-hidden="true" />
        </div>
      )}
    </div>
  );
}

/** One service: who it is for, what it solves, what you receive, how long and from what price. A service without its own page goes to WhatsApp. */
function ServiceCard({ service, category, number }: { service: ServiceGroup['services'][number]; category: ReactNode; number: string | null }) {
  const { audience, problem, output, duration } = service.details;
  const answers = [
    { id: 'Cocok untuk', en: 'For', value: audience },
    { id: 'Membantu saat', en: 'Helps when', value: problem },
    { id: 'Yang diterima', en: 'You receive', value: output },
    { id: 'Estimasi waktu', en: 'Timeline', value: duration },
  ].filter(({ value }) => value);
  const whatsapp = service.page ? null : getWhatsAppUrl(number, serviceMessage(service.label));
  // The link covers the whole card.
  const linkClass = 'inline-flex min-h-11 items-center gap-2 text-[15px] font-semibold text-foreground after:absolute after:inset-0 after:rounded-3xl focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-ring';

  return (
    <li id={service.anchor} className={`${cardBase} group relative flex scroll-mt-24 flex-col overflow-hidden`}>
      <div className="flex items-center gap-4 p-4 pb-0 sm:block sm:p-0">
        <CoverImage src={service.cover_image} alt="" className="size-20 shrink-0 rounded-2xl sm:aspect-[16/9] sm:size-auto sm:rounded-none" />
        <div className="min-w-0 sm:px-6 sm:pt-5">
          <p className="text-sm font-medium text-brand-accent">{category}</p>
          <h3 className="mt-0.5 text-lg font-bold leading-snug tracking-tight text-foreground sm:text-xl">{service.name}</h3>
        </div>
      </div>
      <div className="flex flex-1 flex-col p-4 sm:px-6 sm:pb-5 sm:pt-3">
        {answers.length ? (
          <dl className="grid gap-2.5 text-[15px] leading-relaxed">
            {answers.map(({ id, en, value }) => (
              <div key={id}>
                <dt className="text-sm text-muted-foreground"><T en={en}>{id}</T></dt>
                <dd className="text-foreground/90">{value}</dd>
              </div>
            ))}
          </dl>
        ) : (
          <p className="text-[15px] leading-relaxed text-muted-foreground">{service.description}</p>
        )}
        <div className="mt-auto pt-4">
          <div className="flex flex-wrap items-center justify-between gap-x-4 border-t border-border pt-2.5">
            <p className="text-[15px] font-bold text-foreground">{service.from ? <T en={service.from.en}>{service.from.id}</T> : <T en="Price by request">Harga sesuai kebutuhan</T>}</p>
            {service.page || !whatsapp ? (
              <Link href={service.page ?? '/contact'} className={linkClass}>
                <T en="See packages">Lihat paket</T>
                <span className="sr-only"> {service.name}</span>
                <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-1" aria-hidden="true" />
              </Link>
            ) : (
              <a href={whatsapp} target="_blank" rel="noreferrer" className={linkClass}>
                <T en="Chat on WhatsApp">Konsultasi via WhatsApp</T>
                <span className="sr-only">: {service.name}</span>
                <ArrowUpRight className="size-4" aria-hidden="true" />
              </a>
            )}
          </div>
        </div>
      </div>
    </li>
  );
}

/** Every service, per category. */
export function ServiceCards({ groups, number }: { groups: ServiceGroup[]; number: string | null }) {
  if (!groups.length) {
    return (
      <EmptyNote
        title={<T en="Services are being prepared.">Layanan sedang dipersiapkan.</T>}
        text={<T en="Chat with us for the full service list.">Konsultasi via WhatsApp untuk daftar layanan lengkap.</T>}
      />
    );
  }

  return (
    <div className="grid gap-10 sm:gap-14">
      {groups.map((group, index) => (
        <section key={group.name} aria-labelledby={`services-${index}`}>
          <h2 id={`services-${index}`} className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl"><T en={group.en}>{group.name}</T></h2>
          <ul className="mt-5 grid gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
            {group.services.map((service) => <ServiceCard key={service.id} service={service} category={<T en={group.en}>{group.name}</T>} number={number} />)}
          </ul>
        </section>
      ))}
    </div>
  );
}

/** "Aplikasi web internal • React • Supabase" */
function ProjectLabel({ details }: { details: Project['details'] }) {
  const join = (type: string) => [type, ...details.technologies.slice(0, 3)].filter(Boolean).join(' • ');
  return join(details.type) ? <p className="mt-1.5 text-sm font-medium text-brand-accent"><T en={join(details.type_en || details.type)}>{join(details.type)}</T></p> : null;
}

/** A project in one card: what was wrong, what was built and what came out of it. Without those texts it shows the first sentence of the description. */
export function ProjectCard({ project, className = '' }: { project: Project; className?: string }) {
  const { details } = project;
  const steps = [
    { id: 'Masalah', en: 'Problem', text: details.problem, text_en: details.problem_en },
    { id: 'Solusi', en: 'Solution', text: details.solution, text_en: details.solution_en },
    { id: 'Hasil', en: 'Result', text: details.result, text_en: details.result_en },
  ].filter(({ text }) => text);
  return (
    <Link href={`/portfolio/${project.slug}`} className={`${cardBase} group flex h-full flex-col overflow-hidden ${className}`}>
      <CoverImage src={project.cover_image} alt={`Tampilan ${project.project_name}${details.type ? `, ${details.type.toLowerCase()}` : ''}`} />
      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <h3 className="text-xl font-bold tracking-tight text-foreground"><T en={details.title_en || project.project_name}>{project.project_name}</T></h3>
        <ProjectLabel details={details} />
        {steps.length ? (
          <dl className="mt-4 grid gap-2.5 text-[15px] leading-relaxed">
            {steps.map(({ id, en, text, text_en }) => (
              <div key={id}>
                <dt className="font-semibold text-foreground"><T en={en}>{id}</T></dt>
                <dd className="text-muted-foreground"><T en={text_en || text}>{text}</T></dd>
              </div>
            ))}
          </dl>
        ) : (
          <p className="mt-3 line-clamp-4 text-[15px] leading-relaxed text-muted-foreground">
            <T en={projectStory(details.description_en || project.description).lead}>{projectStory(project.description).lead}</T>
          </p>
        )}
        <span className="mt-auto inline-flex items-center gap-2 pt-5 text-sm font-semibold text-foreground">
          <span className="link-draw"><T en="See project details">Lihat detail proyek</T></span>
          <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-1" aria-hidden="true" />
        </span>
      </div>
    </Link>
  );
}

export function ProjectCards({ projects }: { projects: Project[] }) {
  if (!projects.length) {
    return (
      <EmptyNote
        title={<T en="Our selected work is being curated.">Portofolio pilihan kami sedang dikurasi.</T>}
        text={<T en="Chat with us to see recent project examples.">Konsultasi via WhatsApp untuk melihat contoh proyek terbaru.</T>}
      />
    );
  }

  return (
    <LoadMoreGrid className={gridThree}>
      {projects.map((project) => <ProjectCard key={project.id} project={project} />)}
    </LoadMoreGrid>
  );
}

const month = (date: string, locale: string) => new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta' }).format(new Date(date));

/** A review as plain text: name, service, month, stars and what was written. The circle holds initials, never a made-up photo. */
export function ReviewCard({ review }: { review: Review }) {
  const name = review.customer_name.trim();
  const initials = name.split(/\s+/).slice(0, 2).map((word: string) => word[0]?.toUpperCase()).join('');
  const service = review.services && extractServiceName(review.services);
  const context = (date: string) => [service, date].filter(Boolean).join(' • ');
  return (
    <figure className="flex h-full flex-col rounded-3xl border border-border bg-card p-5 sm:p-6">
      <div className="flex gap-0.5" aria-hidden="true">
        {Array.from({ length: review.rating }, (_, star) => (
          <Star key={star} className="size-4 fill-amber-500 text-amber-500" />
        ))}
      </div>
      <span className="sr-only">
        <T en={`${review.rating} out of 5 stars`}>{`${review.rating} dari 5 bintang`}</T>
      </span>
      <blockquote className="mt-3 flex-1 break-words text-[15px] leading-relaxed text-foreground/90">{review.description}</blockquote>
      <figcaption className="mt-5 flex items-center gap-3 border-t border-border pt-4">
        <span aria-hidden="true" className="flex size-10 shrink-0 items-center justify-center rounded-full bg-muted text-sm font-bold text-foreground">{initials}</span>
        <span className="min-w-0">
          <span className="block text-sm font-semibold text-foreground">{name}</span>
          <span className="block text-sm text-muted-foreground"><T en={context(month(review.created_at, 'en-GB'))}>{context(month(review.created_at, 'id-ID'))}</T></span>
        </span>
      </figcaption>
    </figure>
  );
}

export function ReviewCards({ reviews }: { reviews: Review[] }) {
  if (!reviews.length) {
    return (
      <EmptyNote
        title={<T en="No reviews to show yet.">Belum ada ulasan yang ditampilkan.</T>}
        text={<T en="Customer reviews will appear here.">Ulasan pelanggan akan muncul di sini.</T>}
      />
    );
  }

  return (
    <LoadMoreGrid className={gridThree} phoneSize={3}>
      {reviews.map((review) => (
        <ReviewCard key={review.id} review={review} />
      ))}
    </LoadMoreGrid>
  );
}
