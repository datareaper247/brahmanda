import { describe, expect, it } from 'vitest';
import { entry } from '../atlas';
import { worlds } from '../worlds';
import { families, ties, tradition, traditions } from '.';
import { questions } from './types';

const words = (s: string) => s.split(/\s+/).length;

it('has no two traditions with one id', () => {
  expect(new Set(traditions.map((t) => t.id)).size).toBe(traditions.length);
});

describe.each(traditions.map((t) => [t.id, t] as const))('%s', (_, t) => {
  it('belongs somewhere real', () => {
    const ids = families.map((f) => f.id);
    for (const f of [t.family, ...(t.also ?? [])]) expect(ids).toContain(f);
    if (t.within) expect(tradition(t.within), t.within).toBeDefined();
    if (t.until !== undefined) expect(t.until).toBeGreaterThan(t.from);
  });

  it('answers most of the questions, each from a source', () => {
    const given = Object.entries(t.answers);
    expect(given.length).toBeGreaterThanOrEqual(5);
    for (const [q, a] of given) {
      expect(Object.keys(questions)).toContain(q);
      expect(a.sources.length, q).toBeGreaterThan(0);
      for (const i of a.sources) expect(t.sources[i], `${q}: source ${i}`).toBeDefined();
      expect(words(a.text), q).toBeLessThanOrEqual(70);
    }
  });

  it('links only to things that exist', () => {
    for (const id of t.entries) expect(entry(id), id).toBeDefined();
    for (const x of [...t.teachers, ...t.texts])
      if (x.entry) expect(entry(x.entry), x.entry).toBeDefined();
    for (const id of t.worlds ?? [])
      expect(
        worlds.some((w) => w.id === id),
        id,
      ).toBe(true);
    for (const s of t.sources) expect(s.url).toMatch(/^https:\/\//);
  });

  it('keeps its line short', () => expect(words(t.line)).toBeLessThanOrEqual(22));
});

it('ties real traditions together, with a source', () => {
  for (const tie of ties) {
    expect(tradition(tie.from), tie.from).toBeDefined();
    expect(tradition(tie.to), tie.to).toBeDefined();
    expect(tie.from).not.toBe(tie.to);
    expect(tie.sources.length, tie.note).toBeGreaterThan(0);
  }
});
