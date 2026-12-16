// Run with: npm test
import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';
import { CALENDAR_SCRIPT, SCRIPT_URL, calendarItems } from './calendar.ts';

const invoice = (id, price, paid, work_status = 'in_progress') => ({
  id, number: `INV-${id}`, price, work_status, invoice_date: '2026-12-16T03:00:00+00:00', target_date: null, due_date: '2026-12-30T16:59:00+00:00',
  clients: { id: 'c', name: 'Klien', whatsapp: null }, invoice_items: [], invoice_adjustments: [], payments: paid ? [{ amount: paid }] : [],
});

/** Just enough of Google's services to run the script. */
function fakeGoogle() {
  const calendars = new Map();
  const properties = new Map();
  let ids = 0;
  const context = vm.createContext({
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    PropertiesService: { getScriptProperties: () => ({
      getProperty: (key) => properties.get(key) ?? null,
      getProperties: () => Object.fromEntries(properties),
      setProperty: (key, value) => properties.set(key, value),
      deleteProperty: (key) => properties.delete(key),
      deleteAllProperties: () => properties.clear(),
    }) },
    CalendarApp: {
      getCalendarById: (id) => calendars.get(id) ?? null,
      createCalendar: (name) => {
        const events = new Map();
        const calendar = {
          name, events, getId: () => id,
          createEvent(title, start, end, options) {
            const event = { title, start, end, ...options, reminders: ['default'], getId: () => key, deleteEvent: () => events.delete(key), removeAllReminders() { this.reminders = []; }, addPopupReminder(minutes) { this.reminders.push(minutes); } };
            const key = `e${++ids}`;
            events.set(key, event);
            return event;
          },
          getEventById: (key) => events.get(key) ?? null,
        };
        const id = `cal${++ids}`;
        calendars.set(id, calendar);
        return calendar;
      },
    },
    ContentService: { MimeType: { JSON: 'json' }, createTextOutput: (text) => ({ setMimeType: () => text }) },
  });
  vm.runInContext(CALENDAR_SCRIPT, context);
  const send = (invoices) => JSON.parse(context.doPost({ postData: { contents: JSON.stringify({ invoices: calendarItems(invoices, 'https://contoh.id') }) } }));
  const events = () => [...[...calendars.values()].at(-1).events.values()];
  return { send, events, calendars };
}

test('only invoices that still have to be paid are sent', () => {
  const items = calendarItems([invoice('a', 1_000_000, 200_000), invoice('b', 500_000, 500_000), invoice('c', 500_000, 0, 'cancelled')], 'https://contoh.id');
  assert.equal(items.length, 1);
  assert.equal(items[0].title, 'Jatuh tempo Klien, Rp800.000');
  assert.equal(items[0].time, '2026-12-30T16:59:00.000Z');
  assert.match(items[0].description, /30 Des 2026, 23\.59 WIB\nSisa tagihan Rp800\.000 dari Rp1\.000\.000\nhttps:\/\/contoh\.id\/admin\/invoices\/a$/);
});

test('the script keeps the calendar equal to the list', () => {
  const { send, events, calendars } = fakeGoogle();
  assert.deepEqual(send([invoice('a', 100, 0), invoice('b', 200, 0)]), { ok: true, count: 2 });
  assert.deepEqual(events().map((event) => [event.title, event.reminders]), [['Jatuh tempo Klien, Rp100', [1440]], ['Jatuh tempo Klien, Rp200', [1440]]]);
  const [first] = events();

  send([invoice('a', 100, 0), invoice('b', 200, 50)]); // a is untouched, b was partly paid
  assert.equal(events().length, 2);
  assert.equal(events()[0], first);
  assert.equal(events()[1].title, 'Jatuh tempo Klien, Rp150');

  send([invoice('a', 100, 100), invoice('b', 200, 50)]); // a is paid
  assert.deepEqual(events().map((event) => event.title), ['Jatuh tempo Klien, Rp150']);

  events()[0].deleteEvent(); // by hand
  assert.equal(send([invoice('b', 200, 100)]).ok, true);
  assert.equal(events().length, 1);

  calendars.clear(); // the whole calendar was deleted by hand
  send([invoice('b', 200, 100)]);
  assert.equal(events().length, 1);
  assert.equal(calendars.size, 1);

  send([]); // disconnected
  assert.equal(events().length, 0);
});

test('due dates only go to a Google script address', () => {
  const id = 'AKfycb'.padEnd(60, 'x');
  assert.match(`https://script.google.com/macros/s/${id}/exec`, SCRIPT_URL);
  for (const url of [`https://script.google.com/macros/s/${id}/dev`, `https://script.google.com.contoh.id/macros/s/${id}/exec`, `http://script.google.com/macros/s/${id}/exec`, `https://script.google.com/macros/s/${id}/exec?x=1`]) assert.doesNotMatch(url, SCRIPT_URL);
});
