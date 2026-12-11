import Image from 'next/image';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { ArrowRight, ArrowUpRight, BriefcaseBusiness, Quote, Star } from 'lucide-react';
import { Reveal } from '@/components/website/Motion';
import { T } from '@/components/website/i18n';
import { extractServiceName } from '@/lib/supabase/client-utils';
import type { getProjects, getServices, getTestimonials } from '@/lib/supabase/public-data';

type Service = Awaited<ReturnType<typeof getServices>>[number];
type Project = Awaited<ReturnType<typeof getProjects>>[number];
type Review = Awaited<ReturnType<typeof getTestimonials>>[number];

export const cardBase = 'card-hover-border rounded-3xl border border-border bg-card';

/** Top of every inner page: the page's single h1. */
export function PageIntro({ eyebrow, title, text }: { eyebrow: ReactNode; title: ReactNode; text: ReactNode }) {
  return (
    <header className="border-b border-border pb-16 pt-36 sm:pb-20 sm:pt-44">
      <div className="container-site">
        <p className="eyebrow enter">{eyebrow}</p>
        <h1 className="enter mt-6 max-w-[18ch] text-balance text-[clamp(2.25rem,5.4vw,4.25rem)] font-bold leading-[1.05] tracking-[-0.035em] text-foreground [--enter-delay:0.08s]">
          {title}
        </h1>
        <p className="enter mt-5 max-w-[52ch] text-base leading-relaxed text-muted-foreground sm:text-lg [--enter-delay:0.16s]">{text}</p>
      </div>
    </header>
  );
}

export function SectionHeading({ id, eyebrow, title, text, action }: { id?: string; eyebrow: ReactNode; title: ReactNode; text?: ReactNode; action?: ReactNode }) {
  return (
    <Reveal className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h2 id={id} className="mt-5 max-w-[20ch] text-balance text-[clamp(1.85rem,3.6vw,2.75rem)] font-bold leading-[1.1] tracking-[-0.03em] text-foreground">
          {title}
        </h2>
        {text && <p className="mt-4 max-w-[52ch] text-base leading-relaxed text-muted-foreground sm:text-lg">{text}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </Reveal>
  );
}

function EmptyNote({ title, text }: { title: ReactNode; text: ReactNode }) {
  return (
    <div className="rounded-3xl border border-dashed border-border bg-card/60 px-6 py-14 text-center">
      <BriefcaseBusiness className="mx-auto size-9 text-muted-foreground/70" aria-hidden="true" />
      <p className="mt-4 font-semibold text-foreground">{title}</p>
      <p className="mx-auto mt-1 max-w-[46ch] text-sm leading-relaxed text-muted-foreground">{text}</p>
    </div>
  );
}

export function ServiceCards({ services }: { services: Service[] }) {
  if (!services.length) {
    return (
      <EmptyNote
        title={<T en="Services are being prepared.">Layanan sedang dipersiapkan.</T>}
        text={<T en="Contact us for the full service catalogue.">Silakan hubungi kami untuk informasi katalog layanan lengkap.</T>}
      />
    );
  }

  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {services.map((service, index) => (
        <Reveal key={service.id} delay={(index % 3) * 0.06} className="h-full">
          <Link href="/contact" className={`${cardBase} group flex h-full flex-col overflow-hidden`}>
            <div className="relative aspect-[16/10] overflow-hidden bg-muted">
              {service.cover_image ? (
                <Image src={service.cover_image} alt={service.name} fill sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw" className="object-cover transition-transform duration-700 group-hover:scale-[1.03]" />
              ) : (
                <div className="flex h-full items-center justify-center">
                  <BriefcaseBusiness className="size-8 text-muted-foreground/50" aria-hidden="true" />
                </div>
              )}
            </div>
            <div className="flex flex-1 flex-col p-6">
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-brand-accent">{service.category}</p>
              <h3 className="mt-2 text-xl font-bold tracking-tight text-foreground">{service.name}</h3>
              <p className="mt-2 line-clamp-3 text-[15px] leading-relaxed text-muted-foreground">
                {service.description || <T en="Contact us for details on this service.">Hubungi kami untuk detail layanan ini.</T>}
              </p>
              <span className="mt-auto inline-flex items-center gap-2 pt-6 text-sm font-semibold text-foreground">
                <span className="link-draw">
                  <T en="Ask about this service">Konsultasikan layanan ini</T>
                </span>
                <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-1" />
              </span>
            </div>
          </Link>
        </Reveal>
      ))}
    </div>
  );
}

export function ProjectCards({ projects }: { projects: Project[] }) {
  if (!projects.length) {
    return (
      <EmptyNote
        title={<T en="Our selected work is being curated.">Portofolio pilihan kami sedang dikurasi.</T>}
        text={<T en="Contact our team to see recent project examples.">Hubungi tim kami untuk melihat contoh proyek terbaru.</T>}
      />
    );
  }

  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {projects.map((project) => (
        <Link key={project.id} href={`/portfolio#${project.id}`} className={`${cardBase} group flex h-full flex-col overflow-hidden`}>
          <div className="relative aspect-[16/10] overflow-hidden bg-muted">
            {project.cover_image ? (
              <Image src={project.cover_image} alt={`${project.project_name}, ${project.category}`} fill sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw" className="object-cover transition-transform duration-700 group-hover:scale-[1.03]" />
            ) : (
              <div className="flex h-full items-center justify-center">
                <BriefcaseBusiness className="size-8 text-muted-foreground/50" aria-hidden="true" />
              </div>
            )}
          </div>
          <div className="flex flex-1 flex-col p-6">
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-brand-accent">{project.category}</p>
              <ArrowUpRight className="size-4 text-muted-foreground transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-foreground" aria-hidden="true" />
            </div>
            <h3 className="mt-2 text-xl font-bold tracking-tight text-foreground">{project.project_name}</h3>
            {project.description && <p className="mt-2 line-clamp-3 text-[15px] leading-relaxed text-muted-foreground">{project.description}</p>}
          </div>
        </Link>
      ))}
    </div>
  );
}

export function ReviewCards({ reviews }: { reviews: Review[] }) {
  if (!reviews.length) {
    return (
      <EmptyNote
        title={<T en="No reviews to show yet.">Belum ada ulasan yang ditampilkan.</T>}
        text={<T en="Reviewed testimonials will appear here.">Ulasan yang sudah ditinjau akan muncul di sini.</T>}
      />
    );
  }

  return (
    <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
      {reviews.map((review) => (
        <figure key={review.id} className={`${cardBase} flex h-full flex-col p-7`}>
          <div className="flex items-center justify-between">
            <div className="flex gap-0.5" aria-hidden="true">
              {Array.from({ length: review.rating }, (_, star) => (
                <Star key={star} className="size-4 fill-amber-500 text-amber-500" />
              ))}
            </div>
            <span className="sr-only">
              <T en={`${review.rating} out of 5 stars`}>{`${review.rating} dari 5 bintang`}</T>
            </span>
            <Quote className="size-6 text-muted-foreground/30" aria-hidden="true" />
          </div>
          <blockquote className="mt-5 flex-1 text-[15px] leading-relaxed text-foreground/90">&ldquo;{review.description}&rdquo;</blockquote>
          <figcaption className="mt-6 flex items-center gap-3 border-t border-border pt-5">
            <span className="flex size-10 items-center justify-center rounded-full bg-brand-accent/12 text-sm font-bold text-brand-accent" aria-hidden="true">
              {review.customer_name.slice(0, 1).toUpperCase()}
            </span>
            <span>
              <span className="block text-sm font-semibold text-foreground">{review.customer_name}</span>
              <span className="block text-sm text-muted-foreground">{extractServiceName(review.services)}</span>
            </span>
          </figcaption>
        </figure>
      ))}
    </div>
  );
}
