'use client';

import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { EmptyNote, ProjectCards, type Project } from '@/components/website/sections/ContentSections';
import { useLang } from '@/components/website/i18n';
import { PROJECT_CATEGORIES } from '@/lib/projects';

const ALL = '';
// Up to this many projects fit on the page at once, so a search box would only be in the way.
const SEARCH_FROM = 7;

export default function PortfolioGallery({ projects }: { projects: Project[] }) {
  const { t } = useLang();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<string>(ALL);
  // Only categories that have a project, in the fixed order.
  const categories = PROJECT_CATEGORIES.filter(({ id }) => projects.some(({ details }) => details.categories.includes(id)));
  const searchable = projects.length >= SEARCH_FROM;
  const visible = useMemo(
    () =>
      projects.filter(
        ({ project_name, description, details }) =>
          (category === ALL || details.categories.includes(category)) &&
          `${project_name} ${details.type} ${details.technologies.join(' ')} ${description ?? ''}`.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase())
      ),
    [projects, query, category]
  );

  if (categories.length < 2 && !searchable) return <ProjectCards projects={projects} />;

  return (
    <>
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div role="group" aria-label={t('Jenis proyek', 'Project type')} className="flex flex-wrap gap-2">
          {[{ id: ALL, en: 'All' }, ...categories].map(({ id, en }) => (
            <Button
              key={id}
              type="button"
              variant={category === id ? 'default' : 'outline'}
              aria-pressed={category === id}
              className="h-11 rounded-full px-4 text-sm font-semibold"
              onClick={() => setCategory(id)}
            >
              {t(id || 'Semua', en)}
            </Button>
          ))}
        </div>
        {searchable && <div className="relative w-full sm:max-w-xs">
          <Search className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input
            type="search"
            aria-label={t('Cari proyek', 'Search projects')}
            placeholder={t('Cari nama atau jenis proyek', 'Search by name or type')}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="h-11 rounded-full bg-card pl-10 text-base sm:text-sm"
          />
        </div>}
      </div>
      <p role="status" className="sr-only">{t(`${visible.length} proyek ditampilkan`, `${visible.length} projects shown`)}</p>
      {visible.length ? (
        <ProjectCards key={`${category}|${query}`} projects={visible} />
      ) : (
        <EmptyNote title={t('Belum ada proyek yang cocok', 'No matching projects')} text={t('Coba kata kunci atau jenis proyek lain.', 'Try another keyword or type.')} />
      )}
    </>
  );
}
