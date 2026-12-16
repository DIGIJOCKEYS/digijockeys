// Run with: npm test
import assert from 'node:assert/strict';
import test from 'node:test';
import { clientLabel, formatDate, fromInput, formatRupiah, formatWhatsApp, invoiceMessage, lastUpdate, linkExpiry, parseRupiah, paymentLabel, receiptMessage, receiptOf, summarize, terbilang, toInput } from './invoices.ts';

const payment = (number, amount, paid_on, invoice_total) => ({ id: String(number), number, amount, paid_on, invoice_total, proof_path: null, created_at: paid_on });
const bank = { id: 'b', bank_name: 'Bank A', account_number: '123', account_holder: 'Pemilik', logo_path: null, is_active: true };
const invoice = {
  id: 'i', number: 'INV-202612-001', price: 1_000_000, invoice_date: '2026-12-16T03:00:00+00:00', target_date: null, due_date: '2026-12-30T03:00:00+00:00', work_status: 'in_progress',
  revision: null, client_note: null, share_token: 't', private_note: 'rahasia', clients: { id: 'c', name: null, whatsapp: '6281200000000' }, invoice_items: [],
  invoice_bank_accounts: [{ sort_order: 1, bank_accounts: bank }],
  invoice_adjustments: [{ id: 'a', description: 'Galeri', amount: 300_000, adjusted_on: '2026-12-20T03:00:00+00:00', created_at: '2026-12-20T03:00:00+00:00' }],
  payments: [payment(2, 300_000, '2026-12-20T03:00:00+00:00', 1_300_000), payment(1, 200_000, '2026-12-16T03:00:00+00:00', 1_000_000)],
};

test('the agreed examples: 0, 200k, 500k and all of 1 million', () => {
  const label = (amount) => paymentLabel(summarize({ price: 1_000_000, invoice_adjustments: [], payments: amount ? [{ amount }] : [] }));
  assert.deepEqual([0, 200_000, 500_000, 1_000_000].map(label), ['Belum bayar', 'Dibayar 20%', 'DP 50%', 'Lunas']);
  assert.equal(label(999_999), 'Dibayar 99%');
  assert.equal(label(1), 'Dibayar 1%');
});

test('extra cost and discount change the total', () => {
  assert.deepEqual(summarize(invoice), { total: 1_300_000, paid: 500_000, remaining: 800_000, percent: 38, settled: false });
  const discounted = { ...invoice, invoice_adjustments: [{ amount: -500_000 }] };
  assert.equal(summarize(discounted).settled, true);
});

test('an old receipt keeps the total of its own moment', () => {
  const first = receiptOf(invoice.payments, 1);
  assert.deepEqual([first.total, first.paid, first.remaining, first.percent, first.history.length], [1_000_000, 200_000, 800_000, 20, 1]);
  const second = receiptOf(invoice.payments, 2);
  assert.deepEqual([second.total, second.paid, second.remaining], [1_300_000, 500_000, 800_000]);
  assert.equal(receiptOf(invoice.payments, 9), null);
});

test('rupiah, dates and phone numbers', () => {
  assert.equal(formatRupiah(1_300_000), 'Rp1.300.000');
  assert.equal(formatRupiah(-50_000), '−Rp50.000');
  assert.equal(parseRupiah('Rp 1.300.000'), 1_300_000);
  assert.equal(parseRupiah(''), 0);
  assert.equal(formatDate('2026-08-05T18:05:00+00:00'), '6 Agu 2026, 01.05 WIB');
  assert.equal(formatWhatsApp('6281200000000'), '0812-0000-0000');
  assert.equal(formatWhatsApp('6512345678'), '+6512345678');
  assert.equal(clientLabel(invoice.clients), '0812-0000-0000');
  assert.equal(toInput('2026-12-31T17:00:00+00:00'), '2027-01-01T00:00');
  assert.equal(toInput(fromInput('2026-12-16T14:30')), '2026-12-16T14:30');
  assert.equal(lastUpdate(invoice), '2026-12-20T03:00:00+00:00');
  assert.equal(lastUpdate({ payments: [], invoice_adjustments: [] }), null);
});

test('terbilang', () => {
  const cases = { 0: 'Nol', 11: 'Sebelas', 15: 'Lima belas', 21: 'Dua puluh satu', 100: 'Seratus', 1_000: 'Seribu', 1_100: 'Seribu seratus', 11_000: 'Sebelas ribu', 115_000: 'Seratus lima belas ribu', 300_000: 'Tiga ratus ribu', 1_000_000: 'Satu juta', 1_250_500: 'Satu juta dua ratus lima puluh ribu lima ratus', 2_000_000_000: 'Dua miliar' };
  for (const [value, text] of Object.entries(cases)) assert.equal(terbilang(Number(value)), `${text} rupiah`);
});

const link = 'https://contoh.test/invoice/t';

test('chat messages have the link and never contain the private note', () => {
  const text = invoiceMessage(invoice, link);
  assert.match(text, /Sisa: Rp800\.000/);
  assert.match(text, /Bank A 123 a\.n\. Pemilik/);
  assert.ok(text.includes(link));
  assert.doesNotMatch(text, /rahasia/);
  const settled = { ...invoice, payments: [...invoice.payments, payment(3, 800_000, '2026-12-28T03:00:00+00:00', 1_300_000)] };
  assert.match(invoiceMessage(settled, link), /LUNAS/);
  assert.doesNotMatch(invoiceMessage(settled, link), /Bank A/);
  assert.match(receiptMessage(settled, 3, link), /INV-202612-001\/3[\s\S]*LUNAS[\s\S]*contoh\.test/);
});

test('the link ends one day after the invoice is settled, and lives on when something is open', () => {
  assert.equal(linkExpiry(invoice), null);
  const settled = { ...invoice, payments: [...invoice.payments, payment(3, 800_000, '2026-12-28T03:00:00+00:00', 1_300_000)] };
  assert.equal(linkExpiry(settled), '2026-12-29T03:00:00.000Z');
  assert.doesNotMatch(invoiceMessage(settled, null), /Lihat dan unduh/);
});
