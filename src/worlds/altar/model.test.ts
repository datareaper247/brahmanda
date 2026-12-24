import { describe, expect, it } from 'vitest';
import {
  area,
  AREA,
  cord,
  core,
  EAST,
  ground,
  LENGTH,
  markAt,
  piece,
  placed,
  slack,
  TRAVEL,
  WEST,
} from './model';
import type { Point } from './model';

const distance = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const sides = (p: Point[]) => p.map((a, i) => distance(a, p[(i + 1) % p.length]!));

describe('the mahāvedi', () => {
  it('has the stated sides and the stated area', () => {
    expect(distance(ground[3]!, ground[0]!)).toBe(WEST);
    expect(distance(ground[1]!, ground[2]!)).toBe(EAST);
    expect(area(ground)).toBe(AREA);
    expect(AREA).toBe(1000 - 28);
  });

  it('loses nothing in the cut', () => {
    expect(area(core) + area(piece)).toBe(AREA);
    expect(area(piece)).toBe((LENGTH * 3) / 2);
  });

  it('moves the piece without changing its shape', () => {
    sides(placed).forEach((side, i) => expect(side).toBeCloseTo(sides(piece)[i]!));
  });

  it('becomes a 36 by 27 rectangle', () => {
    const all = [...core, ...placed];
    const [xs, zs] = [all.map((p) => p[0]), all.map((p) => p[1])];
    const width = Math.max(...xs) - Math.min(...xs);
    const height = Math.max(...zs) - Math.min(...zs);
    expect([width, height]).toEqual([LENGTH, TRAVEL]);
    // The parts fill the bounding box completely, so together they are the rectangle.
    expect(area(core) + area(placed)).toBe(width * height);
  });

  it('shares the slanted edge between the remainder and the turned piece', () => {
    const slant = [core[2]!, core[3]!];
    slant.forEach((p) => expect(placed.some((q) => distance(p, q) === 0)).toBe(true));
  });
});

describe('the cord', () => {
  it('is 54 long, and taut exactly at the corner', () => {
    expect(cord.total).toBe(54);
    expect(cord.rest).toBe(39);
    expect(slack(1)).toEqual([0, 0]);
    expect(markAt(1)).toEqual(ground[0]);
    for (const part of slack(0.6)) expect(part).toBeGreaterThan(0);
  });

  it('makes a right angle', () => {
    expect(15 ** 2 + 36 ** 2).toBe(39 ** 2);
  });
});
