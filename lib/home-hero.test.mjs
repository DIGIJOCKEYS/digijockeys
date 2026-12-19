// Run with: npm test
import assert from 'node:assert/strict';
import test from 'node:test';
import { defaultHero, heroProblem, parseHero, splitFact } from './home-hero.ts';
import { pickHomeProjects } from './home-projects.ts';

test('the built-in hero is valid and survives saving', () => {
  assert.equal(heroProblem(defaultHero), null);
  assert.deepEqual(parseHero(JSON.parse(JSON.stringify(defaultHero))), defaultHero);
});

test('a hero that cannot be shown is refused, so the built-in one stays', () => {
  for (const broken of [null, 'x', {}, { ...defaultHero, title: ' ' }, { ...defaultHero, facts: [] }, { ...defaultHero, facts: defaultHero.facts.map((fact) => ({ ...fact, value: 'banyak' })) }]) assert.equal(parseHero(broken), null);
  assert.deepEqual(splitFact('40+'), { number: 40, suffix: '+' });
  assert.equal(splitFact('1.000'), null);
});

test('empty and double projects are dropped, and the admin order is kept', () => {
  const pick = (slug, label = '') => ({ slug, label, label_en: '', photo: 1 });
  const { projects } = parseHero({ ...defaultHero, projects: [pick('b', 'Bee'), pick(''), pick('b'), pick('a')] });
  assert.deepEqual(projects.map(({ slug }) => slug), ['b', 'a']);
  const site = ['a', 'b', 'c'].map((slug) => ({ slug, cover_image: 'cover', portfolio_images: [{ image_path: '1' }, { image_path: '2' }] }));
  assert.deepEqual(pickHomeProjects(site, projects).map(({ slug, label, screen }) => [slug, label?.en ?? null, screen]), [['b', 'Bee', '2'], ['a', null, '2'], ['c', null, '1']]);
});
