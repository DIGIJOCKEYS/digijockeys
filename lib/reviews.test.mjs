// Run with: npm test
import assert from 'node:assert/strict';
import test from 'node:test';
import { reviewErrors, reviewPath, reviewRequest, serviceSlug } from './reviews.ts';

test('a review link names its service', () => {
  assert.equal(serviceSlug('Jasa Pengetikan & Format Dokumen'), 'jasa-pengetikan-format-dokumen');
  assert.equal(reviewPath('Jasa Pembuatan CV ATS'), '/ulasan?layanan=jasa-pembuatan-cv-ats');
  assert.equal(reviewPath(null), '/ulasan');
  assert.match(reviewRequest('Bimbingan Skripsi'), /^https?:\/\/\S+\/ulasan\?layanan=bimbingan-skripsi$/m);
});

test('a review needs a name, a service, stars and some text', () => {
  assert.deepEqual(Object.keys(reviewErrors({ name: ' ', service: '', rating: 0, text: '  ok ' })), ['name', 'service', 'rating', 'text']);
  assert.deepEqual(reviewErrors({ name: 'Rina', service: 'x', rating: 5, text: 'Bagus' }), {});
});
