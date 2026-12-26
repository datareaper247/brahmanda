import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { select } from './data';
import type { Hymn, Row } from './data';

const read = <T>(name: string) => JSON.parse(readFileSync(`public/rigveda/${name}`, 'utf8')) as T;
const index = read<Row[]>('index.json');
const books = Array.from({ length: 10 }, (_, i) => read<Hymn[]>(`book-${i + 1}.json`));

describe('the Ṛgveda data', () => {
  it('has every hymn and verse of the Śākala text', () => {
    expect(books.map((b) => b.length)).toEqual([191, 43, 62, 58, 87, 75, 104, 103, 114, 191]);
    expect(books.flat().reduce((n, h) => n + h.v.length, 0)).toBe(10552);
    expect(index.length).toBe(1028);
  });

  it('has Sanskrit for every verse', () => {
    for (const h of books.flat()) {
      for (const v of h.v) {
        expect(v.d, `hymn ${h.h}`).toMatch(/[\u0900-\u097f]/);
        expect(v.p.length).toBeGreaterThan(0);
      }
    }
  });

  it('carries no leftover markup or scanning slips', () => {
    for (const v of books.flat().flatMap((h) => h.v)) {
      expect(v.d).not.toMatch(/[a-z*$!%]/i);
      expect(v.e ?? '').not.toMatch(/[{}<>|]|\]owing| 1 [a-z]|&#/);
    }
  });

  it('lacks English only where Griffith left verses out', () => {
    const missing = books.flatMap((hymns, b) =>
      hymns.flatMap((h) =>
        h.paired ? [] : h.v.flatMap((v, i) => (v.e ? [] : [`${b + 1}.${h.h}.${i + 1}`])),
      ),
    );
    expect(missing).toHaveLength(13);
  });
});

describe('select', () => {
  it('finds a hymn by reference', () => {
    expect(select(index, { find: '10.129' }).map((r) => [r[0], r[1]])).toEqual([[10, 129]]);
  });

  it('ignores accents in words', () => {
    expect(select(index, { find: 'agnim ile' }).length).toBeGreaterThan(0);
  });

  it('combines book, deity and metre', () => {
    const rows = select(index, { book: 3, deity: 'Agni', metre: 'Triṣṭubh' });
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.every((r) => r[0] === 3 && r[3] === 'Agni')).toBe(true);
  });
});
