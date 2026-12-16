'use client';

import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';

export type DayPoint = { day: string; visits: number; clicks: number };
type Series = { key: string; label: string; color: string };
type Row = { day: string } & Record<string, number | string>;

export const SERIES = {
  visits: { label: 'Kunjungan', color: 'var(--chart-visits)' },
  clicks: { label: 'Klik', color: 'var(--chart-clicks)' },
} as const;

const nf = new Intl.NumberFormat('id-ID');
export const formatNumber = (value: number) => nf.format(value);

/** "2026-12-11" -> "11 Dec" (no time zone shift: the day comes from the server already in Jakarta time). */
export function shortDay(day: string) {
  const [year, month, date] = day.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, date)).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', timeZone: 'UTC' });
}

/** A rounded-up axis maximum with 4 even steps (0, 5, 10, 15, 20 …). */
function niceMax(value: number) {
  if (value <= 4) return 4;
  const step = Math.pow(10, Math.floor(Math.log10(value / 4)));
  const nice = [1, 2, 2.5, 5, 10].map((m) => m * step).find((s) => s * 4 >= value) ?? step * 10;
  return nice * 4;
}

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return [ref, width] as const;
}

export function Legend({ items }: { items: { label: string; color: string; shape?: 'line' | 'box' }[] }) {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
      {items.map((item) => (
        <li key={item.label} className="inline-flex items-center gap-1.5">
          <span aria-hidden="true" className={item.shape === 'box' ? 'size-2.5 rounded-sm' : 'h-0.5 w-3.5 rounded-full'} style={{ background: item.color }} />
          {item.label}
        </li>
      ))}
    </ul>
  );
}

function Tooltip({ x, width, children }: { x: number; width: number; children: ReactNode }) {
  // Keep the box inside the chart: flip to the left of the crosshair on the right half.
  const left = x > width / 2;
  return (
    <div
      role="status"
      className="pointer-events-none absolute top-0 z-10 min-w-36 rounded-lg border border-border bg-popover px-3 py-2 text-sm shadow-md"
      style={left ? { right: width - x + 12 } : { left: x + 12 }}
    >
      {children}
    </div>
  );
}

function TooltipRow({ color, label, value }: { color?: string; label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <span className="inline-flex items-center gap-1.5 text-muted-foreground">
        {color && <span aria-hidden="true" className="h-0.5 w-3 rounded-full" style={{ background: color }} />}
        {label}
      </span>
      <strong className="tabular-nums text-foreground">{value}</strong>
    </div>
  );
}

const PAD = { top: 12, right: 12, bottom: 28, left: 40 };

const defaultSeries: Series[] = [
  { key: 'visits', ...SERIES.visits },
  { key: 'clicks', ...SERIES.clicks },
];

/** Values per day: 2px lines on one shared axis, with a crosshair tooltip (pointer and arrow keys). Visits and clicks by default. */
export function TrendChart({ data, series = defaultSeries, height = 260, label = 'Kunjungan dan klik per hari' }: { data: Row[]; series?: Series[]; height?: number; label?: string }) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [active, setActive] = useState<number | null>(null);
  const plotW = Math.max(width - PAD.left - PAD.right, 1);
  const plotH = height - PAD.top - PAD.bottom;
  const value = (row: Row, key: string) => Number(row[key] ?? 0);
  const max = niceMax(Math.max(0, ...data.flatMap((d) => series.map((s) => value(d, s.key)))));
  const x = (index: number) => PAD.left + (data.length <= 1 ? plotW / 2 : (index / (data.length - 1)) * plotW);
  const y = (value: number) => PAD.top + plotH - (value / max) * plotH;
  const path = (key: string) => data.map((d, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(value(d, key)).toFixed(1)}`).join('');
  const ticks = [0, 1, 2, 3, 4].map((step) => (max / 4) * step);
  const labelEvery = Math.max(1, Math.ceil(data.length / Math.max(2, Math.floor(plotW / 70))));

  const pick = (clientX: number, element: Element) => {
    const box = element.getBoundingClientRect();
    const ratio = (clientX - box.left - PAD.left) / plotW;
    setActive(Math.min(data.length - 1, Math.max(0, Math.round(ratio * (data.length - 1)))));
  };
  const onKey = (event: KeyboardEvent) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    setActive((current) => {
      const start = current ?? (event.key === 'ArrowLeft' ? data.length : -1);
      return Math.min(data.length - 1, Math.max(0, start + (event.key === 'ArrowRight' ? 1 : -1)));
    });
  };

  const point = active === null ? null : data[active];

  return (
    <div ref={ref} className="relative w-full" style={{ height }}>
      {width > 0 && (
        <svg
          width={width}
          height={height}
          className="block touch-pan-y outline-none focus-visible:rounded-md focus-visible:ring-2 focus-visible:ring-ring"
          tabIndex={0}
          role="img"
          aria-label={`${label}. Tekan panah kiri dan kanan untuk membaca tiap hari.`}
          onPointerMove={(event) => pick(event.clientX, event.currentTarget)}
          onPointerDown={(event) => pick(event.clientX, event.currentTarget)}
          onPointerLeave={() => setActive(null)}
          onKeyDown={onKey}
          onBlur={() => setActive(null)}
        >
          {ticks.map((tick) => (
            <g key={tick}>
              <line x1={PAD.left} x2={width - PAD.right} y1={y(tick)} y2={y(tick)} className="stroke-border" strokeDasharray={tick ? '2 4' : undefined} />
              <text x={PAD.left - 8} y={y(tick)} dy="0.32em" textAnchor="end" className="fill-muted-foreground text-[11px] tabular-nums">
                {formatNumber(tick)}
              </text>
            </g>
          ))}
          {data.map((d, i) =>
            (i % labelEvery === 0 && data.length - 1 - i >= labelEvery * 0.6) || i === data.length - 1 ? (
              <text key={d.day} x={x(i)} y={height - 8} textAnchor={i === 0 ? 'start' : i === data.length - 1 ? 'end' : 'middle'} className="fill-muted-foreground text-[11px]">
                {shortDay(d.day)}
              </text>
            ) : null
          )}
          {series.map((s) => (
            <path key={s.key} d={path(s.key)} fill="none" stroke={s.color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
          ))}
          {point && active !== null && (
            <g>
              <line x1={x(active)} x2={x(active)} y1={PAD.top} y2={PAD.top + plotH} className="stroke-muted-foreground/50" />
              {series.map((s) => (
                <circle key={s.key} cx={x(active)} cy={y(value(point, s.key))} r={4.5} fill={s.color} className="stroke-card" strokeWidth={2} />
              ))}
            </g>
          )}
        </svg>
      )}
      {point && active !== null && (
        <Tooltip x={x(active)} width={width}>
          <p className="mb-1 font-medium text-foreground">{shortDay(point.day)}</p>
          {series.map((s) => (
            <TooltipRow key={s.key} color={s.color} label={s.label} value={formatNumber(value(point, s.key))} />
          ))}
        </Tooltip>
      )}
    </div>
  );
}

type Column = { key: string; tick: string; title: string; value: number; rows: [label: string, value: number][] };

/** One series as columns, each hoverable and focusable. Up to 12 columns also have their number on top. */
export function ColumnChart({ columns, label, color = SERIES.visits.color, height = 220 }: { columns: Column[]; label: string; color?: string; height?: number }) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [active, setActive] = useState<number | null>(null);
  const max = niceMax(Math.max(0, ...columns.map((column) => column.value)));
  const padTop = PAD.top + 8; // room for the number on the highest column
  const plotW = Math.max(width - PAD.left - PAD.right, 1);
  const plotH = height - padTop - PAD.bottom;
  const slot = plotW / columns.length;
  const barW = Math.min(40, Math.max(2, slot - 2)); // 2px surface gap between columns
  const y = (value: number) => padTop + plotH - (value / max) * plotH;
  const radius = Math.min(4, barW / 2);
  // Names under the columns that would touch are left out, counted back from the last one.
  const tickEvery = Math.ceil((Math.max(...columns.map((column) => column.tick.length)) * 6.5 + 4) / slot);
  const current = active === null ? null : columns[active];

  return (
    <div ref={ref} className="relative w-full" style={{ height }} onPointerLeave={() => setActive(null)}>
      {width > 0 && (
        <svg width={width} height={height} className="block" role="group" aria-label={label}>
          {[0, 2, 4].map((step) => (
            <g key={step}>
              <line x1={PAD.left} x2={width - PAD.right} y1={y((max / 4) * step)} y2={y((max / 4) * step)} className="stroke-border" strokeDasharray={step ? '2 4' : undefined} />
              <text x={PAD.left - 8} y={y((max / 4) * step)} dy="0.32em" textAnchor="end" className="fill-muted-foreground text-[11px] tabular-nums">
                {formatNumber((max / 4) * step)}
              </text>
            </g>
          ))}
          {columns.map((column, index) => {
            const top = y(column.value);
            const h = padTop + plotH - top;
            const middle = PAD.left + (index + 0.5) * slot;
            const r = Math.min(radius, h);
            return (
              <g key={column.key} tabIndex={0} role="img" aria-label={`${column.title}: ${column.rows.map(([name, value]) => `${formatNumber(value)} ${name.toLowerCase()}`).join(', ')}`} className="outline-none" onPointerEnter={() => setActive(index)} onFocus={() => setActive(index)} onBlur={() => setActive(null)}>
                {/* the hit area is the whole column slot, not just the painted bar */}
                <rect x={middle - slot / 2} y={padTop} width={slot} height={plotH} fill="transparent" />
                {column.value > 0 && (
                  <path
                    d={`M${middle - barW / 2},${top + r}a${radius},${r} 0 0 1 ${radius},-${r}h${barW - 2 * radius}a${radius},${r} 0 0 1 ${radius},${r}V${padTop + plotH}H${middle - barW / 2}Z`}
                    fill={color}
                    opacity={active === null || active === index ? 1 : 0.45}
                  />
                )}
                {columns.length <= 12 && column.value > 0 && (
                  <text x={middle} y={top - 6} textAnchor="middle" className="fill-foreground text-[11px] font-medium tabular-nums">
                    {formatNumber(column.value)}
                  </text>
                )}
                {(columns.length - 1 - index) % tickEvery === 0 && (
                  <text x={middle} y={height - 8} textAnchor="middle" className="fill-muted-foreground text-[11px]">
                    {column.tick}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      )}
      {current && active !== null && (
        <Tooltip x={PAD.left + (active + 0.5) * slot} width={width}>
          <p className="mb-1 font-medium text-foreground">{current.title}</p>
          {current.rows.map(([name, value]) => (
            <TooltipRow key={name} label={name} value={formatNumber(value)} />
          ))}
        </Tooltip>
      )}
    </div>
  );
}

/** Activity per hour of the day (Jakarta time). */
export function HourChart({ hours }: { hours: { hour: number; visits: number; clicks: number }[] }) {
  const hourLabel = (hour: number) => `${String(hour % 24).padStart(2, '0')}.00`;
  const columns = Array.from({ length: 24 }, (_, hour): Column => {
    const { visits = 0, clicks = 0 } = hours.find((row) => row.hour === hour) ?? {};
    return { key: String(hour), tick: hourLabel(hour), title: `${hourLabel(hour)}–${hourLabel(hour + 1)} WIB`, value: visits + clicks, rows: [['Kunjungan', visits], ['Klik', clicks]] };
  });
  const busiest = columns.reduce((best, column) => (column.value > best.value ? column : best));

  return (
    <div className="space-y-2">
      <p className="text-sm text-muted-foreground">
        {busiest.value > 0 ? (
          <>
            Jam paling ramai: <strong className="text-foreground">{busiest.title}</strong>
          </>
        ) : (
          'Belum ada aktivitas di periode ini.'
        )}
      </p>
      <ColumnChart columns={columns} label="Aktivitas per jam dalam sehari" height={180} />
    </div>
  );
}

type BarRow = { id: string; label: ReactNode; value: number; note?: ReactNode; icon?: ReactNode };

/** Ranked horizontal bars, one hue (magnitude); the value and share are always written out, never hover-only. */
export function BarList({ rows, total, empty, color = SERIES.visits.color, format = formatNumber }: { rows: BarRow[]; total: number; empty: string; color?: string; format?: (value: number) => string }) {
  const max = Math.max(1, ...rows.map((row) => row.value));
  if (!rows.length || total === 0) return <p className="py-6 text-center text-sm text-muted-foreground">{empty}</p>;
  return (
    <ul className="space-y-4">
      {rows.map((row) => (
        <li key={row.id}>
          <div className="flex items-center justify-between gap-3 text-sm">
            <span className="flex min-w-0 items-center gap-2 font-medium">
              {row.icon}
              <span className="truncate">{row.label}</span>
            </span>
            <span className="flex shrink-0 items-baseline gap-2 tabular-nums">
              <strong>{format(row.value)}</strong>
              <span className="w-10 text-right text-muted-foreground">{Math.round((row.value / total) * 100)}%</span>
            </span>
          </div>
          <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-muted">
            <div className="h-full rounded-full transition-[width] duration-500" style={{ width: `${(row.value / max) * 100}%`, background: color }} />
          </div>
          {row.note && <div className="mt-1 text-xs text-muted-foreground">{row.note}</div>}
        </li>
      ))}
    </ul>
  );
}

/** A tiny trend line for a table row; the number beside it carries the value, so it needs no axis. */
export function Sparkline({ values, label, width = 96, height = 28 }: { values: number[]; label: string; width?: number; height?: number }) {
  const max = Math.max(1, ...values);
  const step = values.length > 1 ? width / (values.length - 1) : 0;
  const points = values.map((v, i) => `${(i * step).toFixed(1)},${(height - 2 - (v / max) * (height - 4)).toFixed(1)}`).join(' ');
  return (
    <svg width={width} height={height} role="img" aria-label={label} className="block overflow-visible">
      <line x1={0} x2={width} y1={height - 2} y2={height - 2} className="stroke-border" />
      <polyline points={points} fill="none" stroke={SERIES.clicks.color} strokeWidth={1.5} strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}
