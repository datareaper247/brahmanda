import { describe, expect, it } from 'vitest';
import {
  byDuration,
  bySyllables,
  cellOf,
  counted,
  duration,
  LONGEST,
  meru,
  patternAt,
  patterns,
  rowOf,
  verse,
  wheel,
} from './model';
import type { Count } from './model';

const lengths = Array.from({ length: LONGEST }, (_, i) => i + 1);
const written = (list: string[][]) => list.map((p) => p.join(''));

describe('Piṅgala’s list', () => {
  it('starts all heavy, ends all light, and changes the first syllable fastest', () => {
    expect(written(bySyllables(2))).toEqual(['GG', 'LG', 'GL', 'LL']);
    expect(written(bySyllables(3))).toEqual([
      'GGG',
      'LGG',
      'GLG',
      'LLG',
      'GGL',
      'LGL',
      'GLL',
      'LLL',
    ]);
  });

  it('has 2^n different rows', () => {
    for (const n of lengths) expect(new Set(written(bySyllables(n))).size).toBe(2 ** n);
  });

  it('gives back the row a pattern was found in', () => {
    for (const n of lengths) {
      for (let row = 1; row <= 2 ** n; row++) expect(rowOf(patternAt(row, n))).toBe(row);
    }
  });

  it('agrees with the worked examples: row 5 of three is GGL, and GLG is row 3', () => {
    expect(patternAt(5, 3).join('')).toBe('GGL');
    expect(rowOf(['G', 'L', 'G'])).toBe(3);
  });
});

describe('counting by duration', () => {
  it('gives Hemacandra’s 1, 2, 3, 5, 8, 13, 21, 34', () => {
    expect(lengths.map((m) => byDuration(m).length)).toEqual([1, 2, 3, 5, 8, 13, 21, 34]);
  });

  it('lists only patterns that last as long as asked, each once', () => {
    for (const m of lengths) {
      expect(byDuration(m).every((p) => duration(p) === m)).toBe(true);
      expect(new Set(written(byDuration(m))).size).toBe(byDuration(m).length);
    }
  });

  it('puts six mātrās in the order of the table Singh prints', () => {
    const six = byDuration(6);
    expect(six[3]!.join('')).toBe('GLLG');
    const heavy = (k: number) =>
      six.flatMap((p, i) => (p.filter((s) => s === 'G').length === k ? [i + 1] : []));
    expect([3, 2, 1, 0].map(heavy)).toEqual([[1], [2, 3, 4, 6, 7, 9], [5, 8, 10, 11, 12], [13]]);
  });
});

describe('the meru', () => {
  const table = meru(LONGEST + 1);

  it('ends with 1 8 28 56 70 56 28 8 1, and each row adds up to 2^n', () => {
    expect(table[8]).toEqual([1, 8, 28, 56, 70, 56, 28, 8, 1]);
    table.forEach((row, n) => expect(row.reduce((a, b) => a + b)).toBe(2 ** n));
  });

  it.each(['syllables', 'duration'] as Count[])('sorts the patterns by %s', (count) => {
    for (const n of lengths) {
      const list = patterns(count, n);
      const cells = counted(count, n);
      for (const c of cells) {
        const here = list.map(cellOf).filter((x) => x.length === c.length && x.light === c.light);
        expect(here).toHaveLength(table[c.length]![c.light]!);
      }
      expect(cells.reduce((sum, c) => sum + table[c.length]![c.light]!, 0)).toBe(list.length);
    }
  });
});

describe('the wheel', () => {
  it.each(['syllables', 'duration'] as Count[])('reads the same as the list, by %s', (count) => {
    for (const n of lengths) {
      const list = patterns(count, n);
      const petals = wheel(count, n);
      list.forEach((pattern, i) => {
        const at = (i + 0.5) / list.length;
        const spoke = petals
          .filter((p) => p.start < at && at < p.end)
          .sort((a, b) => b.outer - a.outer);
        expect(spoke.map((p) => (p.heavy ? 'G' : 'L'))).toEqual(pattern);
        expect(spoke[0]!.outer).toBe(n);
        expect(spoke.at(-1)!.inner).toBe(0);
      });
    }
  });
});

it('gives the verse three lines of eight', () => {
  expect(verse).toHaveLength(3);
  for (const line of verse) {
    expect(line.syllables).toHaveLength(8);
    expect(line.pattern).toHaveLength(8);
  }
  expect(verse.map((l) => rowOf(l.pattern))).toEqual([211, 83, 81]);
});
