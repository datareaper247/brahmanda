import { expect, test } from 'vitest';
import { reviewFor } from './review';

test('a report identifies the passage and leaves search text out of the public URL', () => {
  const note = reviewFor('#/e/salt?find=a+private+search', 'passage');
  const url = new URL(note.report);
  expect(url.origin + url.pathname).toBe('https://github.com/datareaper247/brahmanda/issues/new');
  expect(url.searchParams.get('template')).toBe('correction.yml');
  const site = 'https://datareaper247.github.io/brahmanda/';
  expect(url.searchParams.get('where')).toBe(site + '#/e/salt · passage');
  expect(note.label).toBe('Not yet reviewed');
  expect(note.report).not.toContain('private');
  const compare = reviewFor('#/compare/advaita+nyaya?find=private&q=self');
  const target = new URL(compare.report).searchParams.get('where');
  expect(target).toBe(site + '#/compare/advaita+nyaya?q=self');
  expect(compare.report).not.toContain('private');
});

test('public labels need evidence and reader checks need at least three readers', () => {
  const status = { status: 'reader-checked', date: '2026-01-02', issue: 42, readers: 3 } as const;
  const path = 'rigveda/#/10/129/3';
  const checked = reviewFor(path, undefined, status);
  expect(checked.label).toBe('Reader checked · 3 readers · 2026-01-02');
  expect(checked.log).toMatch(/\/issues\/42$/);
  for (const invalid of [{ readers: 2 }, { issue: 0 }, { date: '2026-02-31' }]) {
    expect(reviewFor(path, undefined, { ...status, ...invalid }).label).toBe('Not yet reviewed');
  }
  for (const state of ['disputed', 'corrected'] as const) {
    const note = reviewFor(path, undefined, { status: state, issue: 123 });
    expect(note.label.toLowerCase()).toBe(state);
    expect(note.log).toMatch(/\/issues\/123$/);
  }
  expect(reviewFor(path).label).toBe('Not yet reviewed');
});
