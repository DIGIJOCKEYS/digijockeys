import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, BriefcaseBusiness, Phone, Star, Quote, Sparkles } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Reveal } from '@/components/website/Motion';
import { extractServiceName } from '@/lib/supabase/client-utils';
import type { getProjects, getServices, getTestimonials, getProofs, SiteSettings } from '@/lib/supabase/public-data';

type Service = Awaited<ReturnType<typeof getServices>>[number];
type Project = Awaited<ReturnType<typeof getProjects>>[number];
type Review = Awaited<ReturnType<typeof getTestimonials>>[number];
type Proof = Awaited<ReturnType<typeof getProofs>>[number];

const cardBase = 'card-hover-border border border-border bg-card';

export function PageIntro({ eyebrow, title, text }: { eyebrow: string; title: string; text: string }) {
  return (
    <header className="border-b border-border px-4 pb-16 pt-24 sm:px-6 sm:pb-20 sm:pt-32">
      <Reveal className="mx-auto w-full max-w-6xl text-center">
        <p className="text-xs font-semibold uppercase tracking-widest text-primary">
          {eyebrow}
        </p>
        <h1 className="mx-auto mt-4 w-full max-w-4xl text-balance text-3xl font-bold leading-tight tracking-tight text-foreground sm:text-4xl lg:text-5xl">
          {title}
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-base text-muted-foreground sm:text-lg">
          {text}
        </p>
      </Reveal>
    </header>
  );
}

export function ServiceCards({ services }: { services: Service[] }) {
  if (!services.length) {
    return (
      <div className="rounded-2xl border border-dashed border-border bg-card p-12 text-center text-muted-foreground">
        <BriefcaseBusiness className="mx-auto size-10 text-muted-foreground/60" />
        <p className="mt-3 font-semibold">Layanan sedang dipersiapkan.</p>
        <p className="mt-1 text-sm">Silakan hubungi kami untuk informasi katalog layanan lengkap.</p>
      </div>
    );
  }

  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {services.map((service, index) => (
        <Reveal key={service.id} delay={index * 0.05} className="h-full">
          <Card className={`${cardBase} group flex h-full flex-col overflow-hidden rounded-2xl`}>
            {service.cover_image ? (
              <div className="relative aspect-[16/10] overflow-hidden bg-muted">
                <Image
                  src={service.cover_image}
                  alt={service.name}
                  fill
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                  className="object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <Badge variant="secondary" className="absolute bottom-3 left-3 rounded-full border border-border bg-background/90 px-2.5 py-0.5 text-xs font-medium">
                  {service.category}
                </Badge>
              </div>
            ) : (
              <div className="flex aspect-[16/9] items-center justify-center bg-muted">
                <BriefcaseBusiness className="size-8 text-muted-foreground/50" />
              </div>
            )}
            <CardHeader className="flex-1 gap-2 p-5">
              {!service.cover_image && (
                <Badge variant="secondary" className="w-fit rounded-full border border-border px-2.5 py-0.5 text-xs font-medium">
                  {service.category}
                </Badge>
              )}
              <CardTitle className="text-lg font-bold tracking-tight text-foreground">{service.name}</CardTitle>
              <CardDescription className="line-clamp-3 text-sm leading-relaxed text-muted-foreground">
                {service.description || 'Hubungi kami untuk detail layanan ini.'}
              </CardDescription>
            </CardHeader>
            <div className="border-t border-border p-5 pt-0">
              <Button
                render={<Link href="/contact" />}
                variant="ghost"
                className="w-full rounded-lg text-xs font-semibold text-primary hover:bg-primary/5"
              >
                Konsultasikan Layanan Ini <ArrowRight className="size-3.5" />
              </Button>
            </div>
          </Card>
        </Reveal>
      ))}
    </div>
  );
}

export function ProjectCards({ projects }: { projects: Project[] }) {
  if (!projects.length) {
    return (
      <div className="rounded-2xl border border-dashed border-border bg-card p-12 text-center text-muted-foreground">
        <p className="font-semibold">Portofolio pilihan kami sedang dikurasi.</p>
        <p className="mt-1 text-sm">Hubungi tim kami untuk melihat contoh proyek terbaru.</p>
      </div>
    );
  }

  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {projects.map((project, index) => (
        <Reveal key={project.id} delay={index * 0.05} className="h-full">
          <Link href={`/portfolio#${project.id}`} className="group block h-full">
            <Card className={`${cardBase} flex h-full flex-col overflow-hidden rounded-2xl`}>
              {project.cover_image ? (
                <div className="relative aspect-[16/10] overflow-hidden bg-muted">
                  <Image
                    src={project.cover_image}
                    alt={`${project.project_name}, ${project.category}`}
                    fill
                    sizes="(max-width: 768px) 100vw, 33vw"
                    className="object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <Badge variant="secondary" className="absolute bottom-3 left-3 rounded-full border border-border bg-background/90 px-2.5 py-0.5 text-xs font-medium">
                    {project.category}
                  </Badge>
                </div>
              ) : (
                <div className="flex aspect-[16/10] items-center justify-center bg-muted">
                  <BriefcaseBusiness className="size-8 text-muted-foreground/50" />
                </div>
              )}
              <CardHeader className="flex-1 gap-2 p-5">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs font-semibold uppercase tracking-wider text-primary">{project.category}</span>
                  <ArrowRight className="size-4 -translate-x-1 text-primary opacity-0 transition-all group-hover:translate-x-0 group-hover:opacity-100" />
                </div>
                <CardTitle className="text-lg font-bold tracking-tight text-foreground">{project.project_name}</CardTitle>
                {project.description && (
                  <CardDescription className="line-clamp-3 text-sm leading-relaxed text-muted-foreground">
                    {project.description}
                  </CardDescription>
                )}
              </CardHeader>
            </Card>
          </Link>
        </Reveal>
      ))}
    </div>
  );
}

export function ReviewCards({ reviews }: { reviews: Review[] }) {
  if (!reviews || reviews.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-border bg-card p-12 text-center text-muted-foreground">
        <p className="font-semibold text-foreground">Belum ada ulasan yang ditampilkan.</p>
        <p className="mt-1 text-sm">Ulasan yang sudah ditinjau akan muncul di sini.</p>
      </div>
    );
  }

  return (
    <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
      {reviews.map((review, index) => {
        const serviceName = extractServiceName(review.services);
        return (
          <Reveal key={review.id} delay={index * 0.05} className="h-full">
            <Card className={`${cardBase} flex h-full flex-col justify-between rounded-2xl p-5`}>
              <CardContent className="flex h-full flex-col justify-between p-0">
                <div>
                  <div className="flex items-center justify-between">
                    <div className="flex gap-0.5 text-amber-500" aria-label={`${review.rating} dari 5 bintang`}>
                      {Array.from({ length: review.rating }, (_, star) => (
                        <Star key={star} className="size-3.5 fill-amber-500 text-amber-500" />
                      ))}
                    </div>
                    <Quote className="size-6 text-muted-foreground/20" />
                  </div>
                  <blockquote className="mt-3 text-sm leading-relaxed text-foreground/85">
                    &ldquo;{review.description}&rdquo;
                  </blockquote>
                </div>
                <div className="mt-5 flex items-center justify-between border-t border-border pt-4">
                  <div>
                    <p className="text-sm font-semibold text-foreground">{review.customer_name}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">{serviceName}</p>
                  </div>
                  <span className="flex size-8 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                    {review.customer_name.slice(0, 1).toUpperCase()}
                  </span>
                </div>
              </CardContent>
            </Card>
          </Reveal>
        );
      })}
    </div>
  );
}

export function ProofCards({ proofs }: { proofs: Proof[] }) {
  if (!proofs.length) return null;

  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {proofs.map((proof, index) => (
        <Reveal key={proof.id} delay={index * 0.04} className="h-full">
          <Card className={`${cardBase} flex h-full flex-col overflow-hidden rounded-2xl`}>
            <div className="relative aspect-[16/10] bg-muted">
              <Image
                src={proof.image_path}
                alt={proof.description || 'Dokumentasi pekerjaan pelanggan'}
                fill
                sizes="(max-width: 768px) 100vw, 33vw"
                className="object-cover"
              />
            </div>
            <CardContent className="flex flex-1 flex-col justify-between p-5">
              <p className="text-sm leading-relaxed text-foreground/85">
                {proof.description || `Bukti pengerjaan & serah terima ${extractServiceName(proof.services)} terverifikasi.`}
              </p>
              <p className="mt-4 border-t border-border pt-3 text-xs font-semibold text-primary">
                {extractServiceName(proof.services)} {proof.proof_date ? `· ${new Date(`${proof.proof_date}T00:00:00`).toLocaleDateString('id-ID')}` : ''}
              </p>
            </CardContent>
          </Card>
        </Reveal>
      ))}
    </div>
  );
}

export function ContactDetails({ settings }: { settings: SiteSettings }) {
  const contacts: { label: string; value: string; href: string; icon?: string; Icon?: typeof Phone }[] = [];
  if (settings.email) contacts.push({ label: 'Email', value: settings.email, href: `mailto:${settings.email}`, icon: '/icon/email.svg' });
  if (settings.phone_number) contacts.push({ label: 'Telepon', value: settings.phone_number, href: `tel:${settings.phone_number}`, Icon: Phone });
  if (settings.instagram) contacts.push({ label: 'Instagram', value: settings.instagram, href: settings.instagram.startsWith('http') ? settings.instagram : `https://instagram.com/${settings.instagram.replace(/^@/, '')}`, icon: '/icon/instagram.svg' });

  return (
    <div className="grid gap-3">
      {contacts.map(({ label, value, href, icon, Icon }, index) => (
        <Reveal key={label} delay={index * 0.05}>
          <Card className={`${cardBase} rounded-xl`}>
            <CardContent className="flex items-center gap-4 p-4">
              <span className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                {icon ? <Image src={icon} alt="" width={20} height={20} /> : Icon && <Icon className="size-4" />}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-xs text-muted-foreground">{label}</p>
                <a className="mt-0.5 block truncate text-sm font-semibold text-foreground hover:text-primary" href={href} target={label === 'Instagram' ? '_blank' : undefined} rel={label === 'Instagram' ? 'noreferrer' : undefined}>
                  {value}
                </a>
              </div>
              <ArrowRight className="size-3.5 text-muted-foreground" />
            </CardContent>
          </Card>
        </Reveal>
      ))}
    </div>
  );
}

export function CallToAction() {
  return (
    <section className="px-4 py-20 sm:px-6 sm:py-28">
      <Reveal className="mx-auto max-w-6xl">
        <div className="rounded-2xl border border-border bg-card px-6 py-14 text-center sm:px-12 sm:py-20">
          <p className="text-xs font-semibold uppercase tracking-widest text-primary">
            <Sparkles className="mb-0.5 mr-1.5 inline size-3.5" />
            Let&apos;s Work Together
          </p>
          <h2 className="mt-4 text-balance text-3xl font-bold tracking-tight text-foreground sm:text-4xl lg:text-5xl">
            Punya Ide? Mari Wujudkan Bersama.
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-base text-muted-foreground sm:text-lg">
            Ceritakan apa yang sedang Anda rencanakan.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Button render={<Link href="/contact" />} size="lg" className="h-11 rounded-xl bg-primary px-7 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90">
              Mulai Konsultasi <ArrowRight className="size-4" />
            </Button>
            <Button render={<Link href="/services" />} size="lg" variant="outline" className="h-11 rounded-xl border-border px-7 text-sm font-semibold text-foreground transition-colors hover:border-primary/40 hover:text-primary">
              Lihat Layanan Kami
            </Button>
          </div>
          <div className="mt-10 border-t border-border pt-6">
            <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground">DigiJockeys</p>
            <p className="mt-1 text-sm text-muted-foreground">Digital Creative & Academic Solutions.</p>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
