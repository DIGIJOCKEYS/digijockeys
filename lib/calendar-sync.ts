import { notify } from '@/components/shared/ActionToast';
import { calendarItems } from '@/lib/calendar';
import { INVOICE_ROW_COLUMNS, type InvoiceRow } from '@/lib/invoices';
import { siteUrl } from '@/lib/seo';
import { createClient } from '@/lib/supabase/client';
import { readAll } from '@/lib/supabase/read-all';

/** The address of the admin's calendar script, or null when the calendar is not connected. */
export async function readCalendarUrl(): Promise<string | null> {
  const { data, error } = await createClient().from('admin_settings').select('calendar_url').eq('id', 1).maybeSingle();
  if (error) throw error;
  return data?.calendar_url ?? null;
}

/** Makes the calendar equal to `invoices`. Throws when Google did not confirm it. */
async function send(url: string, invoices: InvoiceRow[]) {
  // Plain text, because Google's scripts do not answer the permission request browsers make before sending JSON.
  const response = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ invoices: calendarItems(invoices, siteUrl) }), signal: AbortSignal.timeout(60_000) });
  const result = await response.json();
  if (!result.ok) throw new Error(result.error);
  return result.count as number;
}

/** Sends every open due date and gives how many there are. */
export const sendDueDates = async (url: string) => send(url, await readAll<InvoiceRow>('invoices', INVOICE_ROW_COLUMNS));
export const clearDueDates = (url: string) => send(url, []);

let queue: Promise<unknown> = Promise.resolve();

/**
 * Call after anything that changes an invoice. Does nothing when the calendar is not connected.
 * One at a time, and each reads the invoices itself, so an older list never lands last.
 */
export function syncCalendar() {
  queue = queue.then(async () => {
    try {
      const url = await readCalendarUrl();
      if (url) await sendDueDates(url);
    } catch (error) {
      console.error('The calendar was not updated:', error);
      notify('Calendar not updated.', 'error');
    }
  });
}
