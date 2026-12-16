import { fromInput, toInput } from './invoices.ts';

export const clickViews = [
  { key: 'today', label: 'Hari ini' },
  { key: 'days', label: '7 hari' },
  { key: 'weeks', label: 'Per minggu' },
  { key: 'months', label: 'Per bulan' },
  { key: 'years', label: 'Per tahun' },
] as const;
export type ClickView = (typeof clickViews)[number]['key'];
/** One column of the chart. `tick` is the short name under it, `title` the full one. */
export type ClickColumn = { key: string; tick: string; title: string; value: number };

// All days are Jakarta days, written as "2026-12-17".
const shiftDay = (day: string, days: number) => new Date(Date.parse(day) + days * 86_400_000).toISOString().slice(0, 10);
const shiftMonth = (day: string, months: number) => new Date(Date.UTC(Number(day.slice(0, 4)), Number(day.slice(5, 7)) - 1 + months, 1)).toISOString().slice(0, 10);
const mondayOf = (day: string) => shiftDay(day, -((new Date(day).getUTCDay() + 6) % 7));
const name = (day: string, options: Intl.DateTimeFormatOptions) => new Date(day).toLocaleDateString('id-ID', { ...options, timeZone: 'UTC' });
const number = (value: number) => value.toLocaleString('id-ID');
const list = <Item>(length: number, make: (index: number) => Item) => Array.from({ length }, (_, index) => make(index));

/** The first moment a view needs, or null for everything. */
export function clicksSince(view: ClickView, now: number) {
  const today = toInput(now).slice(0, 10);
  const first = { today, days: shiftDay(today, -6), weeks: shiftDay(mondayOf(today), -49), months: shiftMonth(today, -11), years: null }[view];
  return first && fromInput(`${first}T00:00`);
}

/** Click times counted per hour, day, week (Monday to Sunday), month or year, oldest first. The last column is now, except for the hours of today. */
export function clickColumns(view: ClickView, times: string[], now: number): ClickColumn[] {
  const local = times.map((time) => toInput(time));
  const today = toInput(now).slice(0, 10);
  const keyOf = { today: (time: string) => time.slice(0, 13), days: (time: string) => time.slice(0, 10), weeks: (time: string) => mondayOf(time.slice(0, 10)), months: (time: string) => time.slice(0, 7), years: (time: string) => time.slice(0, 4) }[view];
  const counts = new Map<string, number>();
  for (const time of local) counts.set(keyOf(time), (counts.get(keyOf(time)) ?? 0) + 1);

  const columns = {
    today: () =>
      list(24, (hour) => {
        const tick = String(hour).padStart(2, '0');
        return { key: `${today}T${tick}`, tick: `${tick}.00`, title: `${tick}.00 sampai ${tick}.59` };
      }),
    days: () =>
      list(7, (index) => {
        const day = shiftDay(today, index - 6);
        return { key: day, tick: name(day, { weekday: 'short' }), title: name(day, { weekday: 'long', day: 'numeric', month: 'short' }) };
      }),
    weeks: () =>
      list(8, (index) => {
        const monday = shiftDay(mondayOf(today), (index - 7) * 7);
        const short: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' };
        return { key: monday, tick: name(monday, short), title: `${name(monday, short)} sampai ${name(shiftDay(monday, 6), short)}` };
      }),
    months: () =>
      list(12, (index) => {
        const month = shiftMonth(today, index - 11);
        return { key: month.slice(0, 7), tick: name(month, { month: 'short' }), title: name(month, { month: 'long', year: 'numeric' }) };
      }),
    years: () => {
      const year = Number(today.slice(0, 4));
      const first = local.reduce((earliest, time) => Math.min(earliest, Number(time.slice(0, 4))), year);
      return list(year - first + 1, (index) => ({ key: String(first + index), tick: String(first + index), title: `Tahun ${first + index}` }));
    },
  }[view]();
  return columns.map((column) => ({ ...column, value: counts.get(column.key) ?? 0 }));
}

/** The answer in one line: "Minggu ini 12 klik, minggu lalu 8 klik." */
export function clickSummary(view: ClickView, columns: ClickColumn[]) {
  const total = columns.reduce((sum, column) => sum + column.value, 0);
  if (view === 'today') return `Hari ini ${number(total)} klik.`;
  if (view === 'days') return `${number(total)} klik dalam 7 hari terakhir.`;
  const unit = { weeks: 'Minggu', months: 'Bulan', years: 'Tahun' }[view];
  const [before, current] = [columns.at(-2), columns.at(-1)];
  return `${unit} ini ${number(current?.value ?? 0)} klik${before ? `, ${unit.toLowerCase()} lalu ${number(before.value)} klik` : ''}.`;
}
