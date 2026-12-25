import { describe, expect, it } from 'vitest';
import {
  beadsLit,
  beatAt,
  LAVANA_MUHURTAS,
  MUHURTAS_IN_YEAR,
  reading,
  REVATI_MINUTES,
  REVATI_SHARE,
  REVATI_YEARS,
  spent,
  stories,
  storyOf,
} from './model';

describe('arithmetic', () => {
  it('counts twenty-seven rounds of four yugas', () => {
    expect(REVATI_YEARS).toBe(116_640_000);
    expect(REVATI_SHARE).toBeCloseTo(0.027, 12);
    expect(REVATI_MINUTES).toBeCloseTo(19.44, 10);
  });

  it('puts sixty years inside a muhūrta', () => {
    expect(MUHURTAS_IN_YEAR).toBe(10_800);
    expect(LAVANA_MUHURTAS).toBe(648_000);
  });
});

describe.each(stories.map((s) => [s.id, s] as const))('%s', (_, story) => {
  it('has beats in order, starting at nothing and ending complete', () => {
    expect(story.beats[0]).toMatchObject({ at: 0, here: 0, there: 0 });
    for (let i = 1; i < story.beats.length; i++) {
      const [a, b] = [story.beats[i - 1]!, story.beats[i]!];
      expect(b.at).toBeGreaterThan(a.at);
      expect(b.here).toBeGreaterThanOrEqual(a.here);
      expect(b.there).toBeGreaterThanOrEqual(a.there);
    }
    expect(story.beats.at(-1)!.at).toBeLessThanOrEqual(1);
    expect(spent(story, 1).here).toBe(1);
  });

  it('never runs backwards as it is scrubbed', () => {
    let last = spent(story, 0);
    for (let at = 0; at <= 1.0001; at += 0.01) {
      const now = spent(story, at);
      expect(now.here).toBeGreaterThanOrEqual(last.here - 1e-9);
      expect(now.there).toBeGreaterThanOrEqual(last.there - 1e-9);
      expect(now.here).toBeLessThanOrEqual(1);
      last = now;
    }
  });

  it('gives each clock words to show', () => {
    for (const side of [story.here, story.there])
      for (const done of [0, 0.3, 1]) {
        const { big, small } = reading(side.tally, done);
        expect(big.length).toBeGreaterThan(0);
        expect(small.length).toBeGreaterThan(0);
      }
  });
});

it('reads the ends of the Revatī story', () => {
  const s = storyOf('revati');
  expect(reading(s.here.tally, 1).big).toBe('116.64 million years');
  expect(beatAt(s, 0).at).toBe(0);
  expect(beatAt(s, 1)).toBe(s.beats.at(-1));
});

it('lights every bead exactly at the end', () => {
  for (const s of stories)
    for (const { tally } of [s.here, s.there])
      if (tally.kind === 'counted') expect(beadsLit(tally, 1)).toBe(tally.n);
});

it('falls back to the first story', () => {
  expect(storyOf('nope')).toBe(stories[0]);
});
