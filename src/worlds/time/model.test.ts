import { describe, expect, it } from 'vitest';
import {
  BLINK_SECONDS,
  BLINKS_IN_DAY,
  blinks,
  CATURYUGA,
  inWords,
  JUNCTIONS,
  KALPA,
  LAST,
  length,
  levelOf,
  logLength,
  MANUS,
  place,
  ROUNDS_PER_MANU,
  units,
  YEAR,
  yugas,
  yugaSpans,
} from './model';

const years = (id: string) => blinks[levelOf(id)]! / YEAR;

describe('units', () => {
  it('builds a day from 15, 30, 30 and 30', () => {
    expect(BLINKS_IN_DAY).toBe(405_000n);
    expect(BLINK_SECONDS).toBeCloseTo(16 / 75, 12);
    expect(length(levelOf('muhurta'))).toBe('48 minutes');
  });

  it('builds a year of 360 days, and a year of the gods from 360 of those', () => {
    expect(YEAR / BLINKS_IN_DAY).toBe(360n);
    expect(years('divine')).toBe(360n);
  });

  it('reaches 4,320,000,000 years in a day of Brahmā', () => {
    expect(years('yugas')).toBe(4_320_000n);
    expect(years('kalpa')).toBe(4_320_000_000n);
    expect(years('night')).toBe(8_640_000_000n);
  });

  it('gives Brahmā a hundred years of such days and nights', () => {
    expect(years('life')).toBe(311_040_000_000_000n);
    expect(length(LAST)).toBe('311.04 trillion years');
    expect(blinks[LAST]).toBe(45_349_632_000_000_000_000_000n);
  });

  it('makes each unit exactly as many of the last as it says', () => {
    for (let i = 1; i <= LAST; i++)
      expect(blinks[i]! / blinks[i - 1]!).toBe(BigInt(units[i]!.holds));
  });
});

describe('yugas', () => {
  it('shortens as 4 : 3 : 2 : 1, twilights included', () => {
    expect(yugas.map((y) => y.divine)).toEqual([4800, 3600, 2400, 1200]);
    expect(yugas.map((y) => y.human)).toEqual([1_728_000, 1_296_000, 864_000, 432_000]);
    expect(CATURYUGA).toBe(4_320_000);
    expect(KALPA).toBe(4_320_000_000);
  });

  it('fills the round without a gap', () => {
    const spans = yugaSpans();
    expect(spans[0]!.from).toBe(0);
    spans.forEach((s, i) => expect(s.to).toBeCloseTo(spans[i + 1]?.from ?? 1, 12));
  });

  it('leaves six rounds over from fourteen Manus, which fifteen junctions fill', () => {
    const left = 1000 - MANUS * ROUNDS_PER_MANU;
    expect(left).toBe(6);
    expect(JUNCTIONS * yugas[0]!.human).toBe(left * CATURYUGA);
  });
});

it('writes large numbers in words', () => {
  expect(inWords(4_320_000_000)).toBe('4.32 billion');
  expect(inWords(360)).toBe('360');
});

describe('placement', () => {
  const nest = { ratio: 0.36, turn: -0.6, offset: [-4, -5] as [number, number], drop: 1 };

  it('puts the wheel being looked at in the middle, full size', () => {
    const p = place(nest, 4, 4);
    expect(p.scale).toBe(1);
    expect(Math.hypot(p.x, p.y, p.z)).toBeCloseTo(0, 10);
  });

  it('puts the smaller wheel at its offset', () => {
    const p = place(nest, 3, 4);
    expect([p.x, -p.z]).toEqual([expect.closeTo(-4, 9), expect.closeTo(-5, 9)]);
    expect(p.scale).toBeCloseTo(0.36, 12);
  });

  it('looks the same from every level', () => {
    const [a, b] = [place(nest, 2, 3.4), place(nest, 7, 8.4)];
    expect(a.x).toBeCloseTo(b.x, 10);
    expect(a.z).toBeCloseTo(b.z, 10);
  });
});

it('reads lengths smoothly between units', () => {
  for (let i = 0; i <= LAST; i++) expect(logLength(i)).toBeCloseTo(Math.log(Number(blinks[i]!)), 9);
  expect(logLength(3.5)).toBeGreaterThan(logLength(3));
});
