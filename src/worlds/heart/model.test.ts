import { describe, expect, it } from 'vitest';
import { BREATH_SECONDS, fullness, held, isMoment } from './model';

describe('heart', () => {
  it('breathes in and out again without jumps', () => {
    expect(fullness(0)).toBe(0);
    expect(fullness(BREATH_SECONDS * 0.45)).toBe(1);
    for (let t = 0; t < BREATH_SECONDS * 2; t += 0.05)
      expect(Math.abs(fullness(t + 0.05) - fullness(t))).toBeLessThan(0.03);
  });

  it('holds what Chāndogya 8.1.3 names, inside the circle', () => {
    expect(held.map((h) => h.name)).toEqual(
      expect.arrayContaining([
        'Heaven',
        'Earth',
        'Fire',
        'Air',
        'Sun',
        'Moon',
        'Lightning',
        'Stars',
      ]),
    );
    for (const { at } of held) expect(Math.hypot(...at)).toBeLessThan(1);
  });

  it('knows its moments', () => {
    expect(isMoment('sky')).toBe(true);
    expect(isMoment('nope')).toBe(false);
  });
});
