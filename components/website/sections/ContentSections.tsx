import Image from 'next/image';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { ArrowLeft, ArrowRight, BriefcaseBusiness, Star } from 'lucide-react';
import { Reveal } from '@/components/website/Motion';
import LoadMoreGrid from '@/components/website/LoadMoreGrid';
import { T } from '@/components/website/i18n';
import { projectStory } from '@/lib/project-story';
import { extractServiceName } from '@/lib/supabase/client-utils';
import type { getProjects, getServices, getTestimonials } from '@/lib/supabase/public-data';

type Service = Awaited<ReturnType<typeof getServices>>[number] & { href: string | null; from: { id: string; en: string } | null };
export type Project = Awaited<ReturnType<typeof getProjects>>[number];
export type Review = Awaited<ReturnType<typeof getTestimonials>>[number];

export const cardBase = 'card-hover-border rounded-3xl border border-border bg-card';
const gridThree = 'grid gap-5 sm:grid-cols-2 md:grid-cols-3';

/** Top of every inner page: the page's single h1. `back` links a detail page to its list. */
export function PageIntro({ title, text, back }: { title: ReactNode; text: ReactNode; back?: { href: string; id: string; en: string } }) {
  return (
    <header className="border-b border-border pb-10 pt-24 sm:pb-14 sm:pt-32">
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

/** Every service at once: a picture beside the text on phones, above it on larger screens. */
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
    <ul className="grid gap-3 sm:grid-cols-2 sm:gap-5 md:grid-cols-3">
      {services.map((service) => (
        <li key={service.id}>
          <Link href={service.href ?? '/contact'} className={`${cardBase} group flex h-full overflow-hidden sm:flex-col`}>
            <CoverImage src={service.cover_image} alt="" className="w-28 shrink-0 sm:aspect-[16/10] sm:w-full" />
            <div className="flex min-w-0 flex-1 flex-col p-4 sm:p-6">
              <h2 className="text-base font-bold leading-snug tracking-tight text-foreground sm:text-xl">{service.name}</h2>
              <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-muted-foreground sm:mt-2 sm:line-clamp-3 sm:text-[15px]">
                {service.description || <T en="Contact us for details on this service.">Hubungi kami untuk detail layanan ini.</T>}
              </p>
              <span className="mt-auto flex items-center justify-between gap-3 pt-2.5 text-sm font-semibold text-foreground sm:pt-6 sm:text-[15px]">
                {service.from ? <T en={service.from.en}>{service.from.id}</T> : <T en="Ask for the price">Tanya harga</T>}
                <ArrowRight className="size-4 shrink-0 transition-transform duration-300 group-hover:translate-x-1" aria-hidden="true" />
              </span>
            </div>
          </Link>
        </li>
      ))}
    </ul>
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
    <LoadMoreGrid className={gridThree}>
      {projects.map((project) => (
        <Link key={project.id} href={`/portfolio/${project.slug}`} className={`${cardBase} group flex h-full flex-col overflow-hidden`}>
          <CoverImage src={project.cover_image} alt={`Tampilan ${project.details.type || 'proyek'} ${project.project_name}`} />
          <div className="flex flex-1 flex-col p-5 sm:p-6">
            <h3 className="text-xl font-bold tracking-tight text-foreground"><T en={project.details.title_en || project.project_name}>{project.project_name}</T></h3>
            {project.details.type && <p className="mt-1 text-sm text-muted-foreground"><T en={project.details.type_en || project.details.type}>{project.details.type}</T></p>}
            <p className="mt-3 line-clamp-4 text-[15px] leading-relaxed text-muted-foreground">
              <T en={projectStory(project.details.description_en || project.description).lead}>{projectStory(project.description).lead}</T>
            </p>
            <span className="mt-auto inline-flex items-center gap-2 pt-6 text-sm font-semibold text-foreground">
              <span className="link-draw"><T en="See project details">Lihat detail proyek</T></span>
              <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-1" aria-hidden="true" />
            </span>
          </div>
        </Link>
      ))}
    </LoadMoreGrid>
  );
}

export function ReviewCard({ review, compact = false }: { review: Review; compact?: boolean }) {
  return (
    <figure className={`flex h-full flex-col rounded-3xl border border-border bg-card ${compact ? 'p-5' : 'p-7'}`}>
      <div className="flex gap-0.5" aria-hidden="true">
        {Array.from({ length: review.rating }, (_, star) => (
          <Star key={star} className="size-4 fill-amber-500 text-amber-500" />
        ))}
      </div>
      <span className="sr-only">
        <T en={`${review.rating} out of 5 stars`}>{`${review.rating} dari 5 bintang`}</T>
      </span>
      <blockquote className={`flex-1 leading-relaxed text-foreground/90 ${compact ? 'mt-3 text-sm' : 'mt-5 text-[15px]'}`}>{review.description}</blockquote>
      <figcaption className={`border-t border-border ${compact ? 'mt-4 pt-3' : 'mt-6 pt-5'}`}>
        <span className="block text-sm font-semibold text-foreground">{review.customer_name}</span>
        {review.services && <span className="block text-sm text-muted-foreground">{extractServiceName(review.services)}</span>}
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
