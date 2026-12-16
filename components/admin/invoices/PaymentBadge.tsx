import { Badge } from '@/components/ui/badge';
import { isPast, paymentLabel, summarize, type InvoiceRow } from '@/lib/invoices';

type BadgeInvoice = Pick<InvoiceRow, 'price' | 'invoice_adjustments' | 'payments' | 'work_status' | 'due_date'>;

/** How far the client has paid. Says so in words when the due date has passed. */
export default function PaymentBadge({ invoice }: { invoice: BadgeInvoice }) {
  if (invoice.work_status === 'cancelled') return <Badge variant="secondary">Batal</Badge>;
  const summary = summarize(invoice);
  const label = paymentLabel(summary);
  if (summary.settled) return <Badge className="bg-emerald-500/10 text-emerald-700 dark:text-emerald-400">{label}</Badge>;
  if (isPast(invoice.due_date)) return <Badge variant="destructive">{label}, lewat jatuh tempo</Badge>;
  return <Badge variant="outline">{label}</Badge>;
}
