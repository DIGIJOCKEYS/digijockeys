// Run with: npm test
import assert from 'node:assert/strict';
import test from 'node:test';
import { pickHomeProjects } from './home-projects.ts';
import { projectStory } from './project-story.ts';
import { formatLocalNumber, getWhatsAppUrl, pageMessage } from './social.ts';

const project = (slug, photos = ['a', 'b', 'c']) => ({ slug, cover_image: 'cover', portfolio_images: photos.map((image_path) => ({ image_path })) });

test('home projects keep the chosen order, whatever the database order', () => {
  const picked = pickHomeProjects(['new', 'sistem-antrian', 'nescafe-coffee-operations-inventory', 'permintaan-email-opd'].map((slug) => project(slug)));
  assert.deepEqual(picked.map(({ slug, screen }) => [slug, screen]), [['permintaan-email-opd', 'a'], ['nescafe-coffee-operations-inventory', 'c'], ['sistem-antrian', 'a']]);
});

test('a removed project is replaced, and missing photos fall back', () => {
  const picked = pickHomeProjects([project('new', []), project('nescafe-coffee-operations-inventory', ['a'])]);
  assert.deepEqual(picked.map(({ slug, screen }) => [slug, screen]), [['nescafe-coffee-operations-inventory', 'a'], ['new', 'cover']]);
  assert.deepEqual(pickHomeProjects([]), []);
});

test('the WhatsApp message follows the page', () => {
  assert.match(pageMessage('/services/pembuatan-cv-ats'), /konsultasi pembuatan CV ATS\.\n\nPosisi yang dilamar:\nDibutuhkan tanggal:$/);
  assert.match(pageMessage('/services/pembuatan-website', 'Landing page'), /pembuatan website, paket Landing page\.\n/);
  assert.match(pageMessage('/portfolio/sistem-antrian'), /portofolionya/);
  assert.match(pageMessage('/'), /ingin konsultasi\.\n\nLayanan yang dibutuhkan:/);
  assert.match(getWhatsAppUrl('0822-1', pageMessage('/')), /^https:\/\/wa\.me\/628221\?text=Halo%20/);
});

test('a phone number is shown in groups of four', () => {
  assert.equal(formatLocalNumber('6281234567890'), '0812-3456-7890');
  assert.equal(formatLocalNumber('+62 812-3456-789'), '0812-3456-789');
  assert.equal(formatLocalNumber(null), null);
});

test('a project description splits into lead, rest and note', () => {
  assert.deepEqual(projectStory('Satu kalimat. Kalimat dua. Kalimat tiga.\n\nCatatan: data contoh.'), { lead: 'Satu kalimat.', rest: 'Kalimat dua. Kalimat tiga.', note: 'Catatan: data contoh.' });
  assert.deepEqual(projectStory('Versi 2.0 dibuat'), { lead: 'Versi 2.0 dibuat', rest: '', note: '' });
  assert.deepEqual(projectStory(null), { lead: '', rest: '', note: '' });
});
