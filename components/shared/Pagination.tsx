import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface PaginationProps {
  page: number; // 1-based
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
  label: string; // what is being paged, for screen readers
  disabled?: boolean;
}

/** "Menampilkan 11–20 dari 34" with previous/next buttons, for the footer of an admin list. */
export default function Pagination({ page, pageSize, total, onPageChange, label, disabled = false }: PaginationProps) {
  if (total === 0) return null;
  const pages = Math.ceil(total / pageSize);
  const first = (page - 1) * pageSize + 1;
  return (
    <nav aria-label={label} className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-3 sm:px-6">
      <p className="text-sm tabular-nums text-muted-foreground" aria-live="polite">
        {`Menampilkan ${first}–${Math.min(page * pageSize, total)} dari ${total}`}
      </p>
      <div className="flex items-center gap-2">
        <Button variant="outline" size="sm" disabled={disabled || page <= 1} onClick={() => onPageChange(page - 1)}>
          <ChevronLeft className="size-4" />
          <span>Sebelumnya</span>
        </Button>
        <span className="text-sm tabular-nums text-muted-foreground">{`Halaman ${page} dari ${pages}`}</span>
        <Button variant="outline" size="sm" disabled={disabled || page >= pages} onClick={() => onPageChange(page + 1)}>
          <span>Berikutnya</span>
          <ChevronRight className="size-4" />
        </Button>
      </div>
    </nav>
  );
}
