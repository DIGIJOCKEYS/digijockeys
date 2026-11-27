/**
 * Minimal cron scheduling for the Calendar page.
 *
 * The collector publishes each job's raw schedule string (a five-field cron
 * expression, or an "every 2h" interval). Rather than pulling in a cron library
 * for one page, this expands the fields we actually accept and iterates
 * minute-by-minute over a bounded window. Anything unrecognised returns no runs
 * at all — the calendar then shows the job in the list with "schedule not parsed"
 * instead of inventing dates.
 */

export type ParsedSchedule =
  | { kind: "cron"; minutes: number[]; hours: number[]; daysOfMonth: number[]; months: number[]; daysOfWeek: number[] }
  | { kind: "interval"; everyMs: number }
  | { kind: "unparsed"; raw: string };

const FIELD_BOUNDS: [number, number][] = [
  [0, 59], // minute
  [0, 23], // hour
  [1, 31], // day of month
  [1, 12], // month
  [0, 6], // day of week (0 = Sunday)
];

function expandField(field: string, min: number, max: number): number[] | null {
  const values = new Set<number>();
  for (const part of field.split(",")) {
    const trimmed = part.trim();
    if (!trimmed) return null;

    const stepMatch = /^(\*|\d+(?:-\d+)?)\/(\d+)$/.exec(trimmed);
    if (stepMatch) {
      const step = Number(stepMatch[2]);
      if (!Number.isInteger(step) || step <= 0) return null;
      let start = min;
      let end = max;
      if (stepMatch[1] !== "*") {
        const range = stepMatch[1].split("-").map(Number);
        start = range[0];
        end = range.length > 1 ? range[1] : max;
      }
      for (let value = start; value <= end; value += step) values.add(value);
      continue;
    }

    const rangeMatch = /^(\d+)-(\d+)$/.exec(trimmed);
    if (rangeMatch) {
      const start = Number(rangeMatch[1]);
      const end = Number(rangeMatch[2]);
      if (start > end) return null;
      for (let value = start; value <= end; value += 1) values.add(value);
      continue;
    }

    if (trimmed === "*") {
      for (let value = min; value <= max; value += 1) values.add(value);
      continue;
    }

    if (/^\d+$/.test(trimmed)) {
      values.add(Number(trimmed));
      continue;
    }

    return null;
  }

  for (const value of values) {
    if (value < min || value > max) return null;
  }
  return [...values].sort((a, b) => a - b);
}

export function parseSchedule(raw: string | null | undefined): ParsedSchedule {
  const text = (raw ?? "").trim();
  if (!text) return { kind: "unparsed", raw: text };

  // "every 30m", "every 2h", "every 45s", "every 1d"
  const interval = /^every\s+(\d+)\s*(s|m|h|d)$/i.exec(text);
  if (interval) {
    const amount = Number(interval[1]);
    const unit = interval[2].toLowerCase();
    const multiplier = unit === "s" ? 1_000 : unit === "m" ? 60_000 : unit === "h" ? 3_600_000 : 86_400_000;
    if (amount <= 0) return { kind: "unparsed", raw: text };
    return { kind: "interval", everyMs: amount * multiplier };
  }

  const fields = text.split(/\s+/);
  if (fields.length !== 5) return { kind: "unparsed", raw: text };

  const expanded: number[][] = [];
  for (let index = 0; index < 5; index += 1) {
    const [min, max] = FIELD_BOUNDS[index];
    const values = expandField(fields[index], min, max);
    if (!values) return { kind: "unparsed", raw: text };
    expanded.push(values);
  }

  const [minutes, hours, daysOfMonth, months, daysOfWeek] = expanded;
  return { kind: "cron", minutes, hours, daysOfMonth, months, daysOfWeek };
}

/**
 * Every run between `from` and `to`.
 *
 * Cron day-of-month and day-of-week are ORed when both are restricted (POSIX
 * behaviour), which is why the condition below is written as a union.
 */
export function nextRuns(
  schedule: ParsedSchedule,
  from: Date,
  to: Date,
  limit = 200,
): Date[] {
  const runs: Date[] = [];

  if (schedule.kind === "interval") {
    const step = schedule.everyMs;
    let cursor = from.getTime();
    // Snap to the next boundary so repeated calls do not drift.
    cursor = Math.ceil(cursor / step) * step;
    while (cursor <= to.getTime() && runs.length < limit) {
      runs.push(new Date(cursor));
      cursor += step;
    }
    return runs;
  }

  if (schedule.kind === "unparsed") return runs;

  const { minutes, hours, daysOfMonth, months, daysOfWeek } = schedule;
  const domRestricted = daysOfMonth.length < 31;
  const dowRestricted = daysOfWeek.length < 7;

  const cursor = new Date(from.getTime());
  cursor.setSeconds(0, 0);
  if (cursor.getTime() < from.getTime()) cursor.setMinutes(cursor.getMinutes() + 1);

  // Two years of minutes is the hard ceiling; the caller's window is far smaller.
  const hardStop = Math.min(to.getTime(), from.getTime() + 2 * 365 * 86_400_000);

  while (cursor.getTime() <= hardStop && runs.length < limit) {
    const month = cursor.getMonth() + 1;
    const day = cursor.getDate();
    const weekday = cursor.getDay();

    const dayMatches = domRestricted || dowRestricted
      ? (domRestricted && daysOfMonth.includes(day)) ||
        (dowRestricted && daysOfWeek.includes(weekday))
      : true;

    if (
      months.includes(month) &&
      dayMatches &&
      hours.includes(cursor.getHours()) &&
      minutes.includes(cursor.getMinutes())
    ) {
      runs.push(new Date(cursor.getTime()));
    }

    cursor.setMinutes(cursor.getMinutes() + 1);
  }

  return runs;
}
