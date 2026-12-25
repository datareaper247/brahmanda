/**
 * Patterns of heavy (guru) and light (laghu) syllables: Piṅgala's list of them, the two
 * conversions between a pattern and its row, and the two ways of counting.
 */
export type Syllable = 'G' | 'L';
export type Pattern = Syllable[];
export type Count = 'syllables' | 'duration';

export const LONGEST = 8;

/** A light syllable lasts one mātrā, a heavy one two. */
export const mora = (s: Syllable) => (s === 'G' ? 2 : 1);
export const duration = (p: Pattern) => p.reduce((sum, s) => sum + mora(s), 0);
export const lights = (p: Pattern) => p.filter((s) => s === 'L').length;

/**
 * Naṣṭa, sūtras 8.24–25: the pattern in a given row, counting from 1. If the number
 * halves, write a light one. If not, add one, halve it, and write a heavy one.
 */
export function patternAt(row: number, length: number): Pattern {
  const pattern: Pattern = [];
  let n = row;
  for (let i = 0; i < length; i++) {
    const even = n % 2 === 0;
    pattern.push(even ? 'L' : 'G');
    n = even ? n / 2 : (n + 1) / 2;
  }
  return pattern;
}

/** Uddiṣṭa, sūtras 8.26–27: start with 1, go backwards doubling, and take one off at a guru. */
export function rowOf(pattern: Pattern) {
  let n = 1;
  for (const s of [...pattern].reverse()) n = n * 2 - (s === 'G' ? 1 : 0);
  return n;
}

/** Every pattern of `n` syllables, in Piṅgala's order. */
export const bySyllables = (n: number): Pattern[] =>
  Array.from({ length: 2 ** n }, (_, i) => patternAt(i + 1, n));

/**
 * Every pattern lasting `m` mātrās: those of m − 2 with a heavy syllable after them, then
 * those of m − 1 with a light one. The counts add up the way Virahāṅka says they do.
 */
export function byDuration(m: number): Pattern[] {
  if (m === 0) return [[]];
  if (m < 0) return [];
  return [
    ...byDuration(m - 2).map((p): Pattern => [...p, 'G']),
    ...byDuration(m - 1).map((p): Pattern => [...p, 'L']),
  ];
}

export const patterns = (count: Count, n: number) =>
  count === 'syllables' ? bySyllables(n) : byDuration(n);

/** The meru, built as Halāyudha says: ones at the ends, each other cell the sum of two above. */
export function meru(rows: number): number[][] {
  const table = [[1]];
  while (table.length < rows) {
    const above = table[table.length - 1]!;
    table.push([1, ...above.slice(1).map((x, i) => x + above[i]!), 1]);
  }
  return table;
}

/** A cell of the meru: patterns of `length` syllables, `light` of them light. */
export interface Cell {
  length: number;
  light: number;
}

export const cellOf = (p: Pattern): Cell => ({ length: p.length, light: lights(p) });

/** The cells whose patterns are being listed. They add up to the length of the list. */
export function counted(count: Count, n: number): Cell[] {
  if (count === 'syllables')
    return Array.from({ length: n + 1 }, (_, light) => ({ length: n, light }));
  return Array.from({ length: Math.floor(n / 2) + 1 }, (_, heavy) => ({
    length: n - heavy,
    light: n - 2 * heavy,
  }));
}

/**
 * The list laid round a wheel, a spoke to a row. Rows next to each other often end alike,
 * so they share a petal. The last syllable is innermost and the first is on the rim.
 */
export interface Petal {
  heavy: boolean;
  /** Fractions of the circle. */
  start: number;
  end: number;
  /** Rings, or mātrās when counting by duration, from the centre outward. */
  inner: number;
  outer: number;
}

export function wheel(count: Count, n: number): Petal[] {
  const petals: Petal[] = [];
  const size = (left: number): number =>
    count === 'syllables'
      ? 2 ** left
      : left < 0
        ? 0
        : left < 2
          ? 1
          : size(left - 1) + size(left - 2);
  const total = size(n);
  const grow = (first: number, left: number) => {
    let at = first;
    for (const s of ['G', 'L'] as const) {
      const step = count === 'syllables' ? 1 : mora(s);
      if (step > left) continue;
      const rows = size(left - step);
      petals.push({
        heavy: s === 'G',
        start: at / total,
        end: (at + rows) / total,
        inner: n - left,
        outer: n - left + step,
      });
      grow(at, left - step);
      at += rows;
    }
  };
  grow(0, n);
  return petals;
}

/**
 * A Gāyatrī verse to Indra from the Ṛgveda, three lines of eight, as scanned in the source
 * cited. The last syllable of the third line is short and counts as heavy before the pause.
 */
export const verse: { syllables: string[]; pattern: Pattern }[] = [
  { syllables: ['in', 'dra', 'mid', 'gā', 'thi', 'no', 'bṛ', 'had'], pattern: scan('GLGGLGLL') },
  { syllables: ['in', 'dra', 'mar', 'ke', 'bhi', 'rar', 'ki', 'ṇaḥ'], pattern: scan('GLGGLGLG') },
  { syllables: ['in', 'draṃ', 'vā', 'ṇī', 'ra', 'nū', 'ṣa', 'ta'], pattern: scan('GGGGLGLG') },
];

function scan(text: string): Pattern {
  return [...text] as Pattern;
}
