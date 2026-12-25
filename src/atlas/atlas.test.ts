import { describe, expect, it } from 'vitest';
import { worlds } from '../worlds';
import { entries, linksOf, realms, relations, sayings, threads, works } from '.';
import { relationWords } from './types';

const ids = new Set(entries.map((e) => e.id));

describe('entries', () => {
  it('have unique ids and known realms and worlds', () => {
    expect(ids.size).toBe(entries.length);
    const realmIds = realms.map((r) => r.id);
    const worldIds = worlds.map((w) => w.id);
    for (const e of entries) {
      expect(e.id).toMatch(/^[a-z0-9-]+$/);
      expect(realmIds, e.id).toContain(e.realm);
      if (e.world) expect(worldIds, e.id).toContain(e.world);
    }
  });

  it('each cite something, over https', () => {
    for (const e of entries) {
      expect(e.sources.length, e.id).toBeGreaterThan(0);
      for (const s of e.sources) expect(s.url, e.id).toMatch(/^https:\/\//);
      if (e.passage) expect(e.passage.url, e.id).toMatch(/^https:\/\//);
    }
  });

  it('are each tied to the net', () => {
    for (const e of entries) expect(linksOf(e.id).length, e.id).toBeGreaterThan(0);
  });
});

describe('relations', () => {
  it('join two different entries with a known word, once', () => {
    const seen = new Set<string>();
    for (const { from, to, type } of relations) {
      const key = `${from} ${type} ${to}`;
      expect(ids, key).toContain(from);
      expect(ids, key).toContain(to);
      expect(from).not.toBe(to);
      expect(Object.keys(relationWords)).toContain(type);
      expect(seen, key).not.toContain(key);
      seen.add(key);
    }
  });
});

it('threads only visit entries that exist', () => {
  for (const t of threads) {
    expect(t.steps.length).toBeGreaterThan(3);
    for (const s of t.steps) expect(ids, `${t.id}: ${s.entry}`).toContain(s.entry);
  }
});

it('sayings are answered from sources', () => {
  for (const s of sayings) {
    expect(s.sources.length, s.id).toBeGreaterThan(0);
    for (const id of s.entries ?? []) expect(ids, s.id).toContain(id);
  }
});

it('the library links over https and states a licence', () => {
  for (const w of works) {
    expect(w.url).toMatch(/^https:\/\//);
    expect(w.licence, w.id).not.toBe('');
  }
});
