'use client';

import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { EmptyNote, ProjectCards, type Project } from '@/components/website/sections/ContentSections';
import { useLang } from '@/components/website/i18n';

const ALL = '__all__';
// Up to this many projects fit on the page at once, so a filter would only be in the way.
const FILTER_FROM = 7;

export default function PortfolioGallery({ projects }: { projects: Project[] }) {
  const { t } = useLang();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState(ALL);
  const categories = useMemo(() => [ALL, ...new Set(projects.map((project) => project.category).filter(Boolean))], [projects]);
  const visible = useMemo(
    () =>
      projects.filter(
        (project) =>
          (category === ALL || project.category === category) &&
          `${project.project_name} ${project.category} ${project.description ?? ''}`.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase())
      ),
    [projects, query, category]
  );

  if (projects.length < FILTER_FROM) return <ProjectCards projects={projects} />;

  return (
    <>
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div role="group" aria-label={t('Jenis proyek', 'Project type')} className="flex flex-wrap gap-2">
          {categories.map((item) => (
            <Button
              key={item}
              type="button"
              variant={category === item ? 'default' : 'outline'}
              aria-pressed={category === item}
              className="h-11 rounded-full px-5 text-sm font-semibold"
              onClick={() => setCategory(item)}
            >
              {item === ALL ? t('Semua', 'All') : item}
            </Button>
          ))}
        </div>
        <div className="relative w-full sm:max-w-xs">
          <Search className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input
            type="search"
            aria-label={t('Cari proyek', 'Search projects')}
            placeholder={t('Cari nama atau jenis proyek', 'Search by name or type')}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="h-11 rounded-full bg-card pl-10 text-base sm:text-sm"
          />
        </div>
      </div>
      {visible.length ? (
        <ProjectCards key={`${category}|${query}`} projects={visible} />
      ) : (
        <EmptyNote title={t('Belum ada proyek yang cocok', 'No matching projects')} text={t('Coba kata kunci atau jenis proyek lain.', 'Try another keyword or type.')} />
      )}
    </>
  );
}
