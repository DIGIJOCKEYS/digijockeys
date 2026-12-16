export type WorkStatus = 'waiting' | 'in_progress' | 'done' | 'cancelled';

export type Client = { id: string; name: string | null; whatsapp: string | null };
export type BankAccount = { id: string; bank_name: string; account_number: string; account_holder: string; logo_path: string | null; is_active: boolean };
export type InvoiceItem = { service_id: string | null; service_name: string; points: string[]; sort_order: number };
/** amount above 0 is extra cost, below 0 a discount. */
export type Adjustment = { id: string; description: string; amount: number; adjusted_on: string; created_at: string };
/** invoice_total is the total at the time of paying, so an old receipt never changes. */
export type Payment = { id: string; number: number; amount: number; paid_on: string; invoice_total: number; proof_path: string | null; created_at: string };

type Amounts = { price: number; invoice_adjustments: Array<{ amount: number }>; payments: Array<{ amount: number }> };

export type InvoiceRow = Amounts & {
  id: string;
  number: string;
  invoice_date: string;
  target_date: string | null;
  due_date: string;
  work_status: WorkStatus;
  clients: Client;
  invoice_items: Array<{ service_name: string }>;
};

export type Invoice = Omit<InvoiceRow, 'invoice_adjustments' | 'payments' | 'invoice_items'> & {
  revision: string | null;
  client_note: string | null;
  share_token: string;
  private_note: string | null;
  invoice_items: InvoiceItem[];
  invoice_bank_accounts: Array<{ sort_order: number; bank_accounts: BankAccount }>;
  invoice_adjustments: Adjustment[];
  payments: Payment[];
};

/** What the client's link shows. The document only uses this, so it can never show the private note. */
export type SharedInvoice = Pick<Invoice, 'number' | 'price' | 'invoice_date' | 'target_date' | 'due_date' | 'work_status' | 'revision' | 'client_note'> & {
  clients: Omit<Client, 'id'>;
  invoice_items: Array<Omit<InvoiceItem, 'service_id'>>;
  invoice_bank_accounts: Array<{ sort_order: number; bank_accounts: Pick<BankAccount, 'bank_name' | 'account_number' | 'account_holder' | 'logo_path'> }>;
  invoice_adjustments: Array<Omit<Adjustment, 'id' | 'created_at'>>;
  payments: Array<Omit<Payment, 'id' | 'proof_path' | 'created_at'>>;
};

export const BANK_COLUMNS = 'id,bank_name,account_number,account_holder,logo_path,is_active';
export const INVOICE_ROW_COLUMNS =
  'id,number,price,invoice_date,target_date,due_date,work_status,clients(id,name,whatsapp),invoice_items(service_name),invoice_adjustments(amount),payments(amount)';
export const INVOICE_COLUMNS =
  'id,number,price,invoice_date,target_date,due_date,work_status,revision,client_note,private_note,share_token,clients(id,name,whatsapp),invoice_items(service_id,service_name,points,sort_order),invoice_bank_accounts(sort_order,bank_accounts(id,bank_name,account_number,account_holder,logo_path,is_active)),invoice_adjustments(id,description,amount,adjusted_on,created_at),payments(id,number,amount,paid_on,invoice_total,proof_path,created_at)';

export const MAX_AMOUNT = 10_000_000_000;

export const workStatuses: Array<{ value: WorkStatus; label: string }> = [
  { value: 'waiting', label: 'Menunggu' },
  { value: 'in_progress', label: 'Dikerjakan' },
  { value: 'done', label: 'Selesai' },
  { value: 'cancelled', label: 'Batal' },
];
export const workStatusLabel = (status: WorkStatus) => workStatuses.find((item) => item.value === status)?.label ?? status;

const sum = (rows: Array<{ amount: number }>) => rows.reduce((total, row) => total + row.amount, 0);

/** Whole percent. Never 100 before everything is paid, never 0 once something is. */
export function paidPercent(paid: number, total: number) {
  if (paid <= 0) return 0;
  return paid >= total ? 100 : Math.max(1, Math.floor((paid * 100) / total));
}

export function summarize(invoice: Amounts) {
  const total = invoice.price + sum(invoice.invoice_adjustments);
  const paid = sum(invoice.payments);
  return { total, paid, remaining: total - paid, percent: paidPercent(paid, total), settled: paid >= total };
}

/** "Belum bayar", "Dibayar 20%", "DP 50%" or "Lunas". */
export function paymentLabel({ percent }: { percent: number }) {
  if (percent === 0) return 'Belum bayar';
  if (percent === 100) return 'Lunas';
  return percent === 50 ? 'DP 50%' : `Dibayar ${percent}%`;
}

/** 1300000 -> "Rp1.300.000" */
export const formatRupiah = (value: number) => `${value < 0 ? '−' : ''}Rp${Math.abs(value).toString().replace(/\B(?=(\d{3})+$)/g, '.')}`;

/** What is typed in a money field: "1.300.000", "Rp 1300000" -> 1300000. Empty gives 0. */
export const parseRupiah = (text: string) => Number(text.replace(/\D/g, '').slice(0, 12));

const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

// Every date has a time, always shown and typed in Jakarta time (WIB has no daylight saving).
const WIB = 7 * 60 * 60 * 1000;

/** A stored time as the value of a date and time field: "2026-12-16T14:30". */
export const toInput = (time: string | number) => new Date(new Date(time).getTime() + WIB).toISOString().slice(0, 16);

/** What was typed in a date and time field, as a time to store. */
export const fromInput = (value: string) => `${value}:00+07:00`;

/** The current time for a date and time field. */
export const nowInput = () => toInput(Date.now());

/** "2026-12-16T07:30:00Z" -> "16 Des 2026, 14.30 WIB" */
export function formatDate(time: string) {
  const [date, clock] = toInput(time).split('T');
  const [year, month, day] = date.split('-').map(Number);
  return `${day} ${months[month - 1]} ${year}, ${clock.replace(':', '.')} WIB`;
}

export const isPast = (time: string) => Date.parse(time) <= Date.now();

const byTime = (a: string, b: string) => Date.parse(a) - Date.parse(b);

/** Price changes, oldest first. */
export const sortAdjustments = <Row extends { adjusted_on: string }>(rows: Row[]) => [...rows].sort((a, b) => byTime(a.adjusted_on, b.adjusted_on));

/** "6281200000000" -> "0812-0000-0000". Numbers from other countries get a plus. */
export function formatWhatsApp(number: string) {
  if (!number.startsWith('62')) return `+${number}`;
  return `0${number.slice(2)}`.replace(/^(\d{4})(\d{4})(\d+)$/, '$1-$2-$3');
}

export const clientLabel = (client: Omit<Client, 'id'>) => client.name || (client.whatsapp ? formatWhatsApp(client.whatsapp) : '-');

/**
 * When the client's link stops working: one day after the payment that settled the invoice was recorded. Null while something is open.
 * The database decides (shared_invoice in supabase/invoices.sql); this is the same rule, to tell the admin.
 */
export function linkExpiry(invoice: Pick<Invoice, 'price' | 'payments' | 'invoice_adjustments'>) {
  if (!summarize(invoice).settled) return null;
  const last = Math.max(...[...invoice.payments, ...invoice.invoice_adjustments].map((row) => Date.parse(row.created_at)));
  return new Date(last + 24 * 60 * 60 * 1000).toISOString();
}

export type InvoiceContact = { whatsapp: string; email: string };

/** The address line of the documents, from the site settings. */
export const toContact = (settings: { whatsapp?: string | null; email?: string | null } | null): InvoiceContact => ({
  whatsapp: formatWhatsApp((settings?.whatsapp || '6282241826598').replace(/\D/g, '').replace(/^0/, '62')),
  email: settings?.email || 'digijockeys@gmail.com',
});

/** The address of a file in the public site-media bucket. */
export const logoUrl = (path: string) => `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/site-media/${path}`;

/** The time of the latest payment or price change, shown as "Diperbarui …". Null when nothing happened yet. */
export function lastUpdate(invoice: { payments: Array<{ paid_on: string }>; invoice_adjustments: Array<{ adjusted_on: string }> }) {
  return [...invoice.payments.map((row) => row.paid_on), ...invoice.invoice_adjustments.map((row) => row.adjusted_on)].sort(byTime).at(-1) ?? null;
}

/** What receipt number n says: the payments up to then and the total of that moment. */
export function receiptOf(payments: SharedInvoice['payments'], number: number) {
  const history = payments.filter((row) => row.number <= number).sort((a, b) => a.number - b.number);
  const payment = history.at(-1);
  if (!payment || payment.number !== number) return null;
  const total = payment.invoice_total;
  const paid = sum(history);
  return { payment, history, total, paid, remaining: total - paid, percent: paidPercent(paid, total) };
}

const digits = ['', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan', 'sepuluh', 'sebelas'];

function words(value: number): string {
  if (value < 12) return digits[value];
  if (value < 20) return `${digits[value - 10]} belas`;
  const [size, name] = ([[1e12, 'triliun'], [1e9, 'miliar'], [1e6, 'juta'], [1000, 'ribu'], [100, 'ratus'], [10, 'puluh']] as const).find(([unit]) => value >= unit)!;
  const count = Math.floor(value / size);
  const head = count === 1 && (size === 1000 || size === 100) ? `se${name}` : `${words(count)} ${name}`;
  return `${head} ${words(value % size)}`.trim();
}

/** 300000 -> "Tiga ratus ribu rupiah" */
export function terbilang(value: number) {
  const text = value === 0 ? 'nol' : words(value);
  return `${text[0].toUpperCase()}${text.slice(1)} rupiah`;
}

/** Nothing once the link no longer works. */
const linkLines = (link: string | null) => (!link ? [] : ['', 'Lihat dan unduh di sini:', link, 'Link ini aktif sampai 1 hari setelah lunas.']);

/** The chat text that goes with an invoice. */
export function invoiceMessage(invoice: SharedInvoice, link: string | null) {
  const { total, paid, remaining, percent, settled } = summarize(invoice);
  const lines = [`Halo${invoice.clients.name ? ` ${invoice.clients.name}` : ''}, berikut invoice ${invoice.number} dari DigiJockeys.`, '', `Total: ${formatRupiah(total)}`];
  if (invoice.work_status === 'cancelled') lines.push('Status: pesanan dibatalkan');
  else if (settled) lines.push('Status: LUNAS');
  else {
    if (paid) lines.push(`Sudah dibayar: ${formatRupiah(paid)} (${percent}%)`, `Sisa: ${formatRupiah(remaining)}`);
    lines.push(`Jatuh tempo: ${formatDate(invoice.due_date)}`);
    const banks = [...invoice.invoice_bank_accounts].sort((a, b) => a.sort_order - b.sort_order).map(({ bank_accounts: bank }) => `• ${bank.bank_name} ${bank.account_number} a.n. ${bank.account_holder}`);
    if (banks.length) lines.push('', 'Pembayaran ke:', ...banks);
  }
  return [...lines, ...linkLines(link), '', 'Terima kasih.'].join('\n');
}

/** The chat text that goes with a receipt. */
export function receiptMessage(invoice: SharedInvoice, number: number, link: string | null) {
  const receipt = receiptOf(invoice.payments, number);
  if (!receipt) return invoiceMessage(invoice, link);
  return [
    `Halo${invoice.clients.name ? ` ${invoice.clients.name}` : ''}, pembayaran ${formatRupiah(receipt.payment.amount)} sudah kami terima pada ${formatDate(receipt.payment.paid_on)}.`,
    '',
    `Kwitansi: ${invoice.number}/${number}`,
    receipt.remaining ? `Sisa tagihan: ${formatRupiah(receipt.remaining)}` : 'Status: LUNAS',
    ...linkLines(link),
    '',
    'Terima kasih.',
  ].join('\n');
}
