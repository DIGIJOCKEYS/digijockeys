// Run with: npm test
import assert from 'node:assert/strict';
import test from 'node:test';
import { categoriesOf, expensesByCategory, inPeriod, latestMonthsOf, matchCategory, monthLabel, monthPeriod, monthsOf, movementsOf, rangeLabel, shortMonth, totalsOf, unpaidOf, yearPeriod } from './finance.ts';

const invoice = (id, work_status, price, payments, extra = 0) => ({
  id, number: `INV-${id}`, price, work_status, clients: { id: 'c', name: 'Klien', whatsapp: null }, invoice_adjustments: extra ? [{ amount: extra }] : [],
  payments: payments.map(([amount, paid_on], index) => ({ id: `${id}-${index}`, number: index + 1, amount, paid_on })),
});
const entry = (id, kind, amount, category, occurred_on) => ({ id, kind, amount, category, description: id, occurred_on, proof_path: null });

const data = {
  invoices: [
    invoice('a', 'in_progress', 1_000_000, [[200_000, '2026-12-16T03:00:00+00:00'], [300_000, '2026-12-31T17:30:00+00:00']], 300_000), // the second one is 1 January, 00.30 WIB
    invoice('b', 'cancelled', 500_000, [[100_000, '2026-12-10T03:00:00+00:00']]),
    invoice('c', 'done', 400_000, [[400_000, '2026-11-30T16:59:00+00:00']]), // still November in WIB
  ],
  entries: [
    entry('domain', 'expense', 150_000, 'Domain & hosting', '2026-12-05T03:00:00+00:00'),
    entry('ads', 'expense', 250_000, 'Iklan', '2026-12-06T03:00:00+00:00'),
    entry('hosting', 'expense', 50_000, 'Domain & hosting', '2026-12-07T03:00:00+00:00'),
    entry('gift', 'income', 75_000, null, '2026-12-08T03:00:00+00:00'),
  ],
};
const rows = movementsOf(data);

test('money in counts on the WIB day it was received, with the deposit of a cancelled order', () => {
  assert.equal(rows.length, 8);
  assert.equal(rows[0].id, 'a-1');
  assert.deepEqual(totalsOf(inPeriod(rows, monthPeriod(2026, 12))), { income: 375_000, expense: 450_000, balance: -75_000 });
  assert.deepEqual(totalsOf(inPeriod(rows, yearPeriod(2027))), { income: 300_000, expense: 0, balance: 300_000 });
  assert.equal(totalsOf(inPeriod(rows, { from: '2026-12-16', to: '2026-12-16' })).income, 200_000);
});

test('expenses per category, biggest first', () => {
  assert.deepEqual(expensesByCategory(rows), [{ category: 'Iklan', amount: 250_000 }, { category: 'Domain & hosting', amount: 200_000 }]);
});

test('the twelve months add up to the year', () => {
  const months = monthsOf(rows, 2026);
  assert.equal(months.length, 12);
  assert.equal(months[10].income, 400_000);
  assert.equal(months.reduce((total, month) => total + month.balance, 0), totalsOf(inPeriod(rows, yearPeriod(2026))).balance);
});

test('months run newest first and empty future months stay away', () => {
  const list = (today) => latestMonthsOf(rows, 2026, today).map((row) => row.month);
  assert.deepEqual(list('2026-12-17'), [12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1]);
  assert.ok(list('2026-02-01').includes(11)); // holds money
  assert.ok(!list('2026-02-01').includes(3));
});

test('unpaid skips cancelled and settled invoices and includes extra cost', () => {
  assert.deepEqual(unpaidOf(data.invoices), { count: 1, amount: 800_000 });
});

test('periods and labels', () => {
  assert.deepEqual(monthPeriod(2028, 2), { from: '2028-02-01', to: '2028-02-29' });
  assert.equal(monthLabel(2026, 12), 'Desember 2026');
  assert.equal(shortMonth(8), 'Agu');
  assert.equal(rangeLabel({ from: '2026-12-01', to: '2026-12-16' }), '1 Des 2026 sampai 16 Des 2026');
});

test('an own category is offered again and never doubled by its spelling', () => {
  const categories = categoriesOf([...data.entries, entry('x', 'expense', 1, 'Transport', '2026-12-01T00:00:00Z')]);
  assert.equal(categories.at(-1), 'Transport');
  assert.equal(matchCategory('  transport ', categories), 'Transport');
  assert.equal(matchCategory('Kuota  internet', categories), 'Kuota internet');
});
