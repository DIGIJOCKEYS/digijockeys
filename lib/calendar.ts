import { clientLabel, formatDate, formatRupiah, summarize, type InvoiceRow } from './invoices.ts';

const REMIND_BEFORE = 24 * 60; // minutes

/** The address of the admin's own script, the only place due dates are sent to. Also a check in supabase/google-calendar.sql. */
export const SCRIPT_URL = /^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]{20,200}\/exec$/;

/** The due dates that belong in the calendar: every invoice that still has to be paid. */
export function calendarItems(invoices: InvoiceRow[], siteUrl: string) {
  return invoices
    .filter((invoice) => invoice.work_status !== 'cancelled' && !summarize(invoice).settled)
    .map((invoice) => {
      const { total, remaining } = summarize(invoice);
      return {
        id: invoice.id,
        time: new Date(invoice.due_date).toISOString(),
        minutes: REMIND_BEFORE,
        title: `Jatuh tempo ${clientLabel(invoice.clients)}, ${formatRupiah(remaining)}`,
        description: [`${invoice.number}, jatuh tempo ${formatDate(invoice.due_date)}`, `Sisa tagihan ${formatRupiah(remaining)} dari ${formatRupiah(total)}`, `${siteUrl}/admin/invoices/${invoice.id}`].join('\n'),
      };
    });
}

/**
 * Runs in the admin's own Google account (script.google.com), so this site never holds a Google password or key.
 * It always receives the whole list and makes its own calendar equal to it: new, changed and paid invoices need no separate message,
 * and a message that got lost is repaired by the next one. It only touches the calendar it made itself.
 */
export const CALENDAR_SCRIPT = `// DigiJockeys: jatuh tempo invoice ke Google Calendar.
var CALENDAR_NAME = 'Jatuh tempo DigiJockeys';

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(30000);
    var items = JSON.parse(e.postData.contents).invoices;
    var store = PropertiesService.getScriptProperties();
    var calendar = openCalendar(store);
    var known = store.getProperties();
    var wanted = {};
    items.forEach(function (item) {
      var key = 'invoice:' + item.id;
      var text = JSON.stringify(item);
      wanted[key] = true;
      if (known[key] && JSON.parse(known[key]).text === text) return;
      if (known[key]) removeEvent(calendar, JSON.parse(known[key]).event);
      var start = new Date(item.time);
      var event = calendar.createEvent(item.title, start, new Date(start.getTime() + 60000), { description: item.description });
      store.setProperty(key, JSON.stringify({ event: event.getId(), text: text }));
      event.removeAllReminders();
      event.addPopupReminder(item.minutes);
    });
    Object.keys(known).forEach(function (key) {
      if (key.indexOf('invoice:') !== 0 || wanted[key]) return;
      removeEvent(calendar, JSON.parse(known[key]).event);
      store.deleteProperty(key);
    });
    return answer({ ok: true, count: items.length });
  } catch (error) {
    return answer({ ok: false, error: String(error) });
  } finally {
    lock.releaseLock();
  }
}

function openCalendar(store) {
  var id = store.getProperty('calendar');
  var calendar = id && CalendarApp.getCalendarById(id);
  if (calendar) return calendar;
  // First run, or the calendar was deleted by hand: start again.
  store.deleteAllProperties();
  calendar = CalendarApp.createCalendar(CALENDAR_NAME, { timeZone: 'Asia/Jakarta' });
  store.setProperty('calendar', calendar.getId());
  return calendar;
}

function removeEvent(calendar, id) {
  try {
    var event = calendar.getEventById(id);
    if (event) event.deleteEvent();
  } catch (error) {
    // Already deleted by hand.
  }
}

function answer(result) {
  return ContentService.createTextOutput(JSON.stringify(result)).setMimeType(ContentService.MimeType.JSON);
}
`;
