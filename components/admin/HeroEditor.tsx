'use client';

import { useEffect, useState, type ReactNode } from 'react';
import Image from 'next/image';
import SiteContentEditor from '@/components/admin/SiteContentEditor';
import { Field, selectClass } from '@/components/admin/invoices/fields';
import HeroSection from '@/components/website/sections/HeroSection';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { HERO_PROJECTS, defaultHero, heroProblem, parseHero, type HeroFact, type HeroPick, type HomeHero } from '@/lib/home-hero';
import { pickHomeProjects, toHeroProjects } from '@/lib/home-projects';
import { logoUrl } from '@/lib/invoices';
import { parseProjectDetails } from '@/lib/projects';
import { createClient } from '@/lib/supabase/client';

const pages = [{ key: 'home', label: 'Hero beranda', href: '/', description: '', defaults: defaultHero }];
const noPick: HeroPick = { slug: '', label: '', label_en: '', photo: 0 };

const imageUrl = (path: string) => (/^(https?:|\/)/.test(path) ? path : logoUrl(path));

/** The published projects, as the website reads them (getProjects in public-data.ts). */
async function readProjects() {
  const { data, error } = await createClient().from('portfolio_projects').select('id,project_name,cover_image,slug,details,portfolio_images(image_path,sort_order)').eq('status', 'published').order('created_at', { ascending: false });
  if (error) throw error;
  return data.map((project) => ({
    project_name: project.project_name as string,
    slug: (project.slug as string | null) ?? (project.id as string),
    details: parseProjectDetails(project.details),
    cover_image: project.cover_image ? imageUrl(project.cover_image) : null,
    portfolio_images: [...project.portfolio_images].sort((a, b) => a.sort_order - b.sort_order).map(({ image_path }) => ({ image_path: imageUrl(image_path) })),
  }));
}
type Project = Awaited<ReturnType<typeof readProjects>>[number];

/** The first screen of the home page: its texts, its three numbers and the projects on the laptop. */
export default function HeroEditor() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    readProjects().then(setProjects, () => setFailed(true));
  }, []);

  return (
    <SiteContentEditor title="Hero beranda" description="Bagian pertama yang dilihat pengunjung. Ganti isinya, lihat pratinjaunya, lalu simpan." pages={pages} parse={parseHero} problem={heroProblem}>
      {({ value, change }) => (
        <div className="space-y-6">
          <section aria-label="Pratinjau" className="space-y-2">
            <p className="text-sm font-medium">Pratinjau</p>
            {/* The real section, only smaller. inert: nothing in it can be clicked. */}
            <div inert className="overflow-hidden rounded-xl border border-border bg-background">
              <div className="-mt-6 [zoom:0.75] sm:-mt-8 sm:[zoom:0.6]"><HeroSection hero={value} projects={toHeroProjects(pickHomeProjects(projects, value.projects))} whatsapp={null} /></div>
            </div>
          </section>
          {failed && <p role="alert" className="text-sm text-destructive">Daftar proyek gagal dimuat. Muat ulang halaman sebelum mengganti proyeknya.</p>}
          <div className="grid items-start gap-6 xl:grid-cols-2">
            <div className="space-y-6">
              <Texts hero={value} change={change} />
              <Facts hero={value} change={change} />
            </div>
            <Projects hero={value} change={change} projects={projects} />
          </div>
        </div>
      )}
    </SiteContentEditor>
  );
}

type PartProps = { hero: HomeHero; change: (hero: HomeHero) => void };

function Part({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        {description && <CardDescription>{description}</CardDescription>}
      </CardHeader>
      <CardContent className="space-y-4">{children}</CardContent>
    </Card>
  );
}

function English({ children }: { children: ReactNode }) {
  return (
    <details>
      <summary className="cursor-pointer text-sm text-muted-foreground hover:text-foreground">Versi Inggris (opsional)</summary>
      <div className="mt-3 space-y-4">
        <p className="text-xs text-muted-foreground">Yang dikosongkan memakai teks Indonesia. Kalau teks Indonesianya diubah, ubah juga di sini.</p>
        {children}
      </div>
    </details>
  );
}

function Texts({ hero, change }: PartProps) {
  const area = (key: 'title' | 'text' | 'title_en' | 'text_en', label: string, maxLength: number) => (
    <Field id={`hero-${key}`} label={label}>
      <Textarea id={`hero-${key}`} rows={2} maxLength={maxLength} value={hero[key]} onChange={(event) => change({ ...hero, [key]: event.target.value })} />
    </Field>
  );
  const note = (key: 'note' | 'note_en', label: string) => (
    <Field id={`hero-${key}`} label={label}>
      <Input id={`hero-${key}`} maxLength={100} value={hero[key]} onChange={(event) => change({ ...hero, [key]: event.target.value })} />
    </Field>
  );
  return (
    <Part title="Tulisan">
      {area('title', 'Judul', 90)}
      {area('text', 'Kalimat penjelas', 220)}
      {note('note', 'Catatan di bawah tombol (opsional)')}
      <English>
        {area('title_en', 'Judul (Inggris)', 90)}
        {area('text_en', 'Kalimat penjelas (Inggris)', 220)}
        {note('note_en', 'Catatan (Inggris)')}
      </English>
    </Part>
  );
}

function Facts({ hero, change }: PartProps) {
  const set = (index: number, next: Partial<HeroFact>) => change({ ...hero, facts: hero.facts.map((fact, position) => (position === index ? { ...fact, ...next } : fact)) });
  return (
    <Part title="Tiga angka" description="Isi hanya angka yang memang benar.">
      {hero.facts.map((fact, index) => (
        <div key={index} className="grid grid-cols-[6rem_minmax(0,1fr)] gap-3">
          <Field id={`fact-${index}`} label={`Angka ${index + 1}`}><Input id={`fact-${index}`} maxLength={9} placeholder="40+" value={fact.value} onChange={(event) => set(index, { value: event.target.value })} /></Field>
          <Field id={`fact-label-${index}`} label="Keterangan"><Input id={`fact-label-${index}`} maxLength={30} value={fact.label} onChange={(event) => set(index, { label: event.target.value })} /></Field>
        </div>
      ))}
      <English>
        {hero.facts.map((fact, index) => (
          <Field key={index} id={`fact-en-${index}`} label={`Keterangan ${index + 1} (Inggris)`}><Input id={`fact-en-${index}`} maxLength={30} value={fact.label_en} onChange={(event) => set(index, { label_en: event.target.value })} /></Field>
        ))}
      </English>
    </Part>
  );
}

function Projects({ hero, change, projects }: PartProps & { projects: Project[] }) {
  const picks = Array.from({ length: HERO_PROJECTS }, (_, index) => hero.projects[index] ?? noPick);
  const set = (index: number, next: Partial<HeroPick>) => change({ ...hero, projects: picks.map((pick, position) => (position === index ? { ...pick, ...next } : pick)) });

  return (
    <Part title="Proyek di layar laptop" description="Urutan ini juga dipakai bagian Karya di beranda. Proyeknya diambil dari menu Portofolio.">
      <div className="divide-y divide-border">
        {picks.map((pick, index) => {
          const project = projects.find(({ slug }) => slug === pick.slug);
          const taken = picks.filter((_, position) => position !== index).map(({ slug }) => slug);
          return (
            <fieldset key={index} className="space-y-4 py-5 first:pt-0 last:pb-0">
              <legend className="sr-only">Proyek {index + 1}</legend>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field id={`pick-${index}`} label={`Proyek ${index + 1}`}>
                  <select id={`pick-${index}`} className={selectClass} value={pick.slug} onChange={(event) => set(index, { ...noPick, slug: event.target.value })}>
                    <option value="">Otomatis (proyek terbaru)</option>
                    {pick.slug && !project && <option value={pick.slug}>Proyek tidak ditemukan</option>}
                    {projects.map(({ slug, project_name }) => <option key={slug} value={slug} disabled={taken.includes(slug)}>{project_name}</option>)}
                  </select>
                </Field>
                {pick.slug && <Field id={`pick-label-${index}`} label="Nama di tombol"><Input id={`pick-label-${index}`} maxLength={24} placeholder={project?.project_name} value={pick.label} onChange={(event) => set(index, { label: event.target.value })} /></Field>}
              </div>
              {project && project.portfolio_images.length > 1 && (
                <div role="group" aria-label={`Gambar proyek ${index + 1}`} className="flex flex-wrap gap-2">
                  {project.portfolio_images.map(({ image_path }, photo) => (
                    <button key={image_path} type="button" aria-pressed={photo === pick.photo} aria-label={`Pakai gambar ${photo + 1}`} onClick={() => set(index, { photo })} className={`relative h-12 w-20 overflow-hidden rounded-md border bg-muted outline-none focus-visible:ring-3 focus-visible:ring-ring/50 ${photo === pick.photo ? 'border-foreground ring-2 ring-foreground' : 'border-border opacity-70 hover:opacity-100'}`}>
                      <Image src={image_path} alt="" fill sizes="80px" className="object-cover object-left-top" />
                    </button>
                  ))}
                </div>
              )}
              {pick.slug && <English><Field id={`pick-en-${index}`} label="Nama di tombol (Inggris)"><Input id={`pick-en-${index}`} maxLength={24} value={pick.label_en} onChange={(event) => set(index, { label_en: event.target.value })} /></Field></English>}
            </fieldset>
          );
        })}
      </div>
    </Part>
  );
}
