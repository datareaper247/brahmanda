import { describe, expect, it } from 'vitest';
import {
  ABOVE,
  BELOW,
  CONTINENT,
  coneWidth,
  GROUND_WIDTH,
  ORDINARY_SLOPE,
  OUTERMOST,
  quarters,
  ranges,
  ROOT_WIDTH,
  TOP_WIDTH,
  widthAt,
} from './model';
import { reliefAt, surfacePoint } from './terrain';

describe('Meru', () => {
  it('meets the stated widths at both ends', () => {
    expect(widthAt(ABOVE)).toBe(TOP_WIDTH);
    expect(widthAt(-BELOW)).toBe(ROOT_WIDTH);
  });

  it('is 18,560 yojanas wide where it leaves the ground', () => {
    expect(GROUND_WIDTH).toBeCloseTo(18_560);
  });

  it('only ever widens on the way up', () => {
    for (let h = -BELOW; h < ABOVE; h += 1000)
      expect(widthAt(h + 1000)).toBeGreaterThan(widthAt(h));
  });

  it('is carved inward, so the relief never exceeds the stated width', () => {
    for (let i = 0; i < 400; i++) {
      const angle = i * 2.399;
      const height = -BELOW + (i / 399) * (ABOVE + BELOW);
      const [x, , z] = surfacePoint(angle, height, reliefAt(angle, height).depth);
      expect(Math.hypot(x, z) * 2).toBeLessThanOrEqual(widthAt(height) / 10_000 + 1e-9);
    }
  });
});

describe('Jambūdvīpa', () => {
  it('is filled exactly by the stated regions and ranges', () => {
    expect(OUTERMOST).toBe(CONTINENT / 2);
  });

  it('mirrors north and south', () => {
    const [south, north] = [ranges.slice(0, 3), ranges.slice(3)];
    expect(south.map((r) => r.near)).toEqual(north.map((r) => r.near));
  });

  it('has one buttress on each side of Meru', () => {
    const sum = quarters.reduce<[number, number]>(
      ([x, z], q) => [x + q.direction[0], z + q.direction[1]],
      [0, 0],
    );
    expect(sum).toEqual([0, 0]);
    expect(new Set(quarters.map((q) => q.direction.join())).size).toBe(4);
  });
});

it('would need more than the whole continent if its sides sloped like an ordinary mountain', () => {
  expect(coneWidth(45)).toBeCloseTo(2 * ABOVE);
  expect(coneWidth(ORDINARY_SLOPE)).toBeGreaterThan(2.9 * CONTINENT);
  expect(coneWidth(ORDINARY_SLOPE)).toBeLessThan(3 * CONTINENT);
});
