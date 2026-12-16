// Run with: npm test
import assert from 'node:assert/strict';
import test from 'node:test';
import { clickColumns, clicksSince, clickSummary } from './clicks.ts';

const now = Date.parse('2026-12-16T18:30:00Z'); // Thursday 17 December, 01.30 WIB
const times = [
  '2026-12-16T17:10:00+00:00', // today, 00.10 WIB
  '2026-12-16T16:59:00+00:00', // still Wednesday in WIB
  '2026-12-13T17:00:00+00:00', // Monday 00.00, this week
  '2026-12-13T16:59:00+00:00', // Sunday, last week
  '2026-11-30T17:00:00+00:00', // 1 December
  '2026-11-30T16:59:00+00:00', // November
  '2025-12-31T17:00:00+00:00', // 1 January 2026
  '2025-12-31T16:59:00+00:00', // 2025
];
const values = (view, list = times) => clickColumns(view, list, now).map((column) => column.value);

test('clicks fall in the right WIB hour, day, week, month and year', () => {
  assert.deepEqual(values('today'), [1, ...Array(23).fill(0)]);
  assert.deepEqual(values('days'), [0, 0, 1, 1, 0, 1, 1]);
  assert.deepEqual(values('weeks'), [0, 0, 0, 0, 0, 2, 1, 3]);
  assert.deepEqual(values('months'), [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 5]);
  assert.deepEqual(values('years'), [1, 7]);
  assert.deepEqual(values('years', []), [0]);
});

test('the columns have names people use', () => {
  assert.deepEqual(clickColumns('weeks', [], now).at(-1), { key: '2026-12-14', tick: '14 Des', title: '14 Des sampai 20 Des', value: 0 });
  assert.equal(clickColumns('months', [], now)[0].title, 'Januari 2026');
  assert.equal(clickColumns('days', [], now).at(-1).tick, 'Kam');
});

test('reading starts where the first column starts', () => {
  assert.equal(clicksSince('today', now), '2026-12-17T00:00:00+07:00');
  assert.equal(clicksSince('days', now), '2026-12-11T00:00:00+07:00');
  assert.equal(clicksSince('weeks', now), '2026-10-26T00:00:00+07:00');
  assert.equal(clicksSince('months', now), '2026-01-01T00:00:00+07:00');
  assert.equal(clicksSince('years', now), null);
});

test('the summary says this period and the one before', () => {
  assert.equal(clickSummary('weeks', clickColumns('weeks', times, now)), 'Minggu ini 3 klik, minggu lalu 1 klik.');
  assert.equal(clickSummary('years', clickColumns('years', [], now)), 'Tahun ini 0 klik.');
  assert.equal(clickSummary('days', clickColumns('days', times, now)), '4 klik dalam 7 hari terakhir.');
  assert.equal(clickSummary('today', [{ value: 1234 }]), 'Hari ini 1.234 klik.');
});
