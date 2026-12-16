import { Card, CardContent } from '@/components/ui/card';

/** One number with its name, and the chart colour it belongs to. */
export default function Figure({ label, value, note, color }: { label: string; value: string; note?: string; color?: string }) {
  return (
    <Card size="sm">
      <CardContent className="space-y-1">
        <p className="flex items-center gap-2 text-muted-foreground">{color && <span aria-hidden="true" className="size-2.5 rounded-sm" style={{ background: color }} />}{label}</p>
        <p className="text-2xl font-semibold tracking-tight wrap-anywhere">{value}</p>
        {note && <p className="text-xs text-muted-foreground">{note}</p>}
      </CardContent>
    </Card>
  );
}
