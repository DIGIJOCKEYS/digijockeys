import type { ReactNode } from 'react';
import Image from 'next/image';
import { Search } from 'lucide-react';
import { statusLabels } from '@/components/admin/status';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';

export function StatusBadge({ status }: { status: string }) {
  const live = status === 'Published' || status === 'Active';
  return <Badge variant="secondary" className={live ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400' : undefined}>{statusLabels[status] ?? status}</Badge>;
}

interface ListFiltersProps {
  /** The first one means everything. */
  statuses: string[];
  items: Array<{ status: string }>;
  status: string;
  onStatus: (status: string) => void;
  search: string;
  onSearch: (search: string) => void;
  placeholder: string;
  /** An extra filter beside the search. */
  children?: ReactNode;
}

/** Status buttons with how many each holds, and a search box. */
export function ListFilters({ statuses, items, status, onStatus, search, onSearch, placeholder, children }: ListFiltersProps) {
  return (
    <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
      <div role="group" aria-label="Saring menurut status" className="flex flex-wrap gap-1.5">
        {statuses.map((item, index) => (
          <Button key={item} size="sm" variant={status === item ? 'default' : 'outline'} aria-pressed={status === item} onClick={() => onStatus(item)}>
            {statusLabels[item] ?? 'Semua'}
            <span className="tabular-nums opacity-70">{index ? items.filter((row) => row.status === item).length : items.length}</span>
          </Button>
        ))}
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        {children}
        <div className="relative sm:w-72">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input type="search" aria-label={placeholder} placeholder={placeholder} className="pl-8" value={search} onChange={(event) => onSearch(event.target.value)} />
        </div>
      </div>
    </div>
  );
}

export function List({ children }: { children: ReactNode }) {
  return (
    <Card className="py-0">
      <CardContent className="p-0"><ul className="divide-y divide-border">{children}</ul></CardContent>
    </Card>
  );
}

interface ListRowProps {
  number: number;
  image?: string | null;
  title: string;
  status: string;
  /** Small facts after the title, for example the category and the date. */
  meta: Array<ReactNode | null>;
  text?: string;
  /** Shows the whole text instead of one line. */
  fullText?: boolean;
  /** The buttons. */
  children: ReactNode;
}

/** One item of an admin list. The buttons drop below the text on a phone, so nothing scrolls sideways. */
export function ListRow({ number, image, title, status, meta, text, fullText, children }: ListRowProps) {
  return (
    <li className="flex flex-col gap-2 px-4 py-4 sm:flex-row sm:items-center sm:gap-4 sm:px-6">
      <div className="flex min-w-0 flex-1 gap-4">
        <span className="w-6 shrink-0 text-right text-muted-foreground tabular-nums">{number}</span>
        {image !== undefined && (
          <span className="relative h-12 w-[4.5rem] shrink-0 overflow-hidden rounded-lg border border-border bg-muted">
            {image && <Image src={image} alt="" fill sizes="72px" unoptimized className="object-cover object-left-top" />}
          </span>
        )}
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1"><p className="font-semibold wrap-anywhere">{title}</p><StatusBadge status={status} /></div>
          {text && <p className={`text-sm text-muted-foreground ${fullText ? 'max-w-prose whitespace-pre-wrap wrap-anywhere' : 'line-clamp-1'}`}>{text}</p>}
          <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">{meta.map((item, index) => item && <span key={index} className="inline-flex items-center gap-1">{item}</span>)}</div>
        </div>
      </div>
      <div className="flex shrink-0 items-center justify-end gap-1">{children}</div>
    </li>
  );
}
