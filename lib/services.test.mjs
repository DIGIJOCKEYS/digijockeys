// Run with: npm test
import assert from 'node:assert/strict';
import test from 'node:test';
import { defaultNotes, defaultPackages } from './price-defaults.ts';
import { parseProjectDetails } from './projects.ts';
import { SERVICE_CATEGORIES, getServicePage, groupServices, parseServiceDetails, servicePackages } from './services.ts';

test('services are grouped in the fixed order, and none disappears', () => {
  const groups = groupServices([{ category: 'Lainnya' }, { category: 'Riset & penulisan' }, { category: 'Digital & teknologi' }]);
  assert.deepEqual(groups.map(({ name, services }) => [name, services.length]), [['Digital & teknologi', 1], ['Riset & penulisan', 1], ['Lainnya', 1]]);
  assert.equal(SERVICE_CATEGORIES.length, 3);
});

test('a service shows only the prices of its own packages', () => {
  const names = (service) => { const page = getServicePage(service); return page && servicePackages(page, defaultPackages[page.prices]).map(({ name }) => name); };
  assert.deepEqual(names('Sistem Berbasis Web'), ['Website dengan sistem']);
  assert.deepEqual(names('Aplikasi Internal'), ['Website dengan sistem']);
  assert.equal(names('Jasa Pembuatan Website').length, 3);
  assert.deepEqual(names('Bimbingan Skripsi'), ['Bimbingan skripsi']);
  assert.equal(names('Jasa Edit Video'), null);
});

test('built-in prices fit the fields of the admin', () => {
  for (const item of Object.values(defaultPackages).flat()) {
    assert.ok(item.text.length <= 300 && item.examples.length === item.examples_en.length, item.name);
    for (const { label, value, label_en, value_en } of item.facts) assert.ok(label.length <= 40 && label_en.length <= 40 && value.length <= 60 && value_en.length <= 60, `${item.name}: ${label}`);
  }
  for (const { title, text, title_en, text_en } of Object.values(defaultNotes).flat()) assert.ok(title && text && title_en && text_en);
});

test('details columns survive anything', () => {
  assert.deepEqual(parseServiceDetails({ audience: ' UMKM ', output: 3 }), { audience: 'UMKM', problem: '', output: '', duration: '' });
  const details = parseProjectDetails({ categories: ['Dashboard', 'Bukan kategori'], problem: ' x ', confidential: 'ya' });
  assert.deepEqual([details.categories, details.problem, details.confidential, details.facts], [['Dashboard'], 'x', false, []]);
  assert.deepEqual(parseProjectDetails(JSON.parse(JSON.stringify(details))), details);
});
