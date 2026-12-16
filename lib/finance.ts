import { clientLabel, summarize, toInput, type Client, type WorkStatus } from './invoices.ts';

export type EntryKind = 'income' | 'expense';
/** Money that does not come from an invoice. Only an expense has a category. */
export type CashEntry = { id: string; kind: EntryKind; amount: number; description: string; category: string | null; occurred_on: string; proof_path: string | null };
export type FinanceInvoice = {
  id: string;
  number: string;
  price: number;
  work_status: WorkStatus;
  clients: Client;
  invoice_adjustments: Array<{ amount: number }>;
  payments: Array<{ id: string; number: number; amount: number; paid_on: string }>;
};
export type FinanceData = { invoices: FinanceInvoice[]; entries: CashEntry[] };

export const ENTRY_COLUMNS = 'id,kind,amount,description,category,occurred_on,proof_path';
export const FINANCE_INVOICE_COLUMNS = 'id,number,price,work_status,clients(id,name,whatsapp),invoice_adjustments(amount),payments(id,number,amount,paid_on)';

const defaultCategories = ['Domain & hosting', 'Langganan aplikasi', 'Iklan', 'Alat', 'Bayar freelancer', 'Lainnya'];

/** The starting categories, then the ones the admin made up. */
export function categoriesOf(entries: CashEntry[]) {
  const own = [...new Set(entries.flatMap((entry) => entry.category ?? []))].filter((category) => !defaultCategories.includes(category));
  return [...defaultCategories, ...own.sort((a, b) => a.localeCompare(b, 'id'))];
}

/** The typed category, in the spelling that is already in use: "iklan" -> "Iklan". */
export function matchCategory(typed: string, categories: string[]) {
  const name = typed.trim().replace(/\s+/g, ' ');
  return categories.find((category) => category.toLowerCase() === name.toLowerCase()) ?? name;
}

/** One line of the report. A line from an invoice has invoiceId, a typed one has entry. */
export type Movement = { id: string; kind: EntryKind; amount: number; time: string; title: string; note: string; invoiceId?: string; entry?: CashEntry };

/** All money in and out, newest first. A payment counts on the day it was received, also when the order was cancelled later. */
export function movementsOf({ invoices, entries }: FinanceData): Movement[] {
  const payments = invoices.flatMap((invoice) =>
    invoice.payments.map((payment): Movement => ({
      id: payment.id, kind: 'income', amount: payment.amount, time: payment.paid_on, title: clientLabel(invoice.clients), note: `${invoice.number}, pembayaran ${payment.number}`, invoiceId: invoice.id,
    }))
  );
  const typed = entries.map((entry): Movement => ({ id: entry.id, kind: entry.kind, amount: entry.amount, time: entry.occurred_on, title: entry.description, note: entry.category ?? 'Pemasukan lain', entry }));
  return [...payments, ...typed].sort((a, b) => Date.parse(b.time) - Date.parse(a.time));
}

/** First and last day, both included, in Jakarta time: "2026-12-01" to "2026-12-31". */
export type Period = { from: string; to: string };

export function monthPeriod(year: number, month: number): Period {
  const start = new Date(Date.UTC(year, month - 1, 1));
  const end = new Date(Date.UTC(year, month, 0));
  return { from: start.toISOString().slice(0, 10), to: end.toISOString().slice(0, 10) };
}
export const yearPeriod = (year: number): Period => ({ from: `${year}-01-01`, to: `${year}-12-31` });

const dayOf = (time: string) => toInput(time).slice(0, 10);
export const inPeriod = (rows: Movement[], { from, to }: Period) => rows.filter((row) => dayOf(row.time) >= from && dayOf(row.time) <= to);

export function totalsOf(rows: Movement[]) {
  const sum = (kind: EntryKind) => rows.reduce((total, row) => (row.kind === kind ? total + row.amount : total), 0);
  const income = sum('income');
  const expense = sum('expense');
  return { income, expense, balance: income - expense };
}

/** What the money went to, biggest first. */
export function expensesByCategory(rows: Movement[]) {
  const totals = new Map<string, number>();
  for (const { kind, note, amount } of rows) if (kind === 'expense') totals.set(note, (totals.get(note) ?? 0) + amount);
  return [...totals].map(([category, amount]) => ({ category, amount })).sort((a, b) => b.amount - a.amount);
}

/** January to December of one year. */
export const monthsOf = (rows: Movement[], year: number) =>
  Array.from({ length: 12 }, (_, index) => ({ month: index + 1, ...totalsOf(inPeriod(rows, monthPeriod(year, index + 1))) }));

/** The months of one year, newest first. Months after `today` ("2026-12-17") only show when they hold money. */
export const latestMonthsOf = (rows: Movement[], year: number, today: string) =>
  monthsOf(rows, year).filter((row) => monthPeriod(year, row.month).from <= today || row.income || row.expense).reverse();

/** What clients still owe. Not money in yet, so it is never part of the totals. */
export function unpaidOf(invoices: FinanceInvoice[]) {
  const open = invoices.filter((invoice) => invoice.work_status !== 'cancelled').map((invoice) => summarize(invoice).remaining).filter((remaining) => remaining > 0);
  return { count: open.length, amount: open.reduce((total, remaining) => total + remaining, 0) };
}

const utc = (day: string, options: Intl.DateTimeFormatOptions) => new Date(`${day}T00:00:00Z`).toLocaleDateString('id-ID', { ...options, timeZone: 'UTC' });

/** "Desember 2026" */
export const monthLabel = (year: number, month: number) => utc(monthPeriod(year, month).from, { month: 'long', year: 'numeric' });
export const shortMonth = (month: number) => utc(monthPeriod(2026, month).from, { month: 'short' });
/** "1 Des 2026 sampai 16 Des 2026" */
export const rangeLabel = ({ from, to }: Period) => {
  const [start, end] = [from, to].map((day) => utc(day, { day: 'numeric', month: 'short', year: 'numeric' }));
  return start === end ? start : `${start} sampai ${end}`;
};
