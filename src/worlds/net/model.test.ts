import { describe, expect, it } from 'vitest';
import { arrange, petalAngle, petalHalfAngle } from './model';

const REALMS = 9;
const knots = Array.from({ length: 180 }, (_, i) => ({ id: String(i), realm: i % REALMS }));
const ties = Array.from({ length: 260 }, (_, i) => ({ from: i % 180, to: (i * 7 + 3) % 180 }));

describe('the net', () => {
  const spots = arrange(knots, ties, REALMS);

  it('keeps every knot in its own petal', () => {
    spots.forEach(([x, z], i) => {
      const off = Math.atan2(z, x) - petalAngle(knots[i]!.realm, REALMS);
      const turn = Math.abs(Math.atan2(Math.sin(off), Math.cos(off)));
      expect(turn).toBeLessThanOrEqual(petalHalfAngle(Math.hypot(x, z), REALMS) + 1e-6);
    });
  });

  it('leaves room to point at each one', () => {
    let nearest = Infinity;
    spots.forEach((a, i) =>
      spots.slice(i + 1).forEach((b) => {
        nearest = Math.min(nearest, Math.hypot(a[0] - b[0], a[1] - b[1]));
      }),
    );
    expect(nearest).toBeGreaterThan(0.2);
  });

  it('comes out the same every time', () => {
    expect(arrange(knots, ties, REALMS)).toEqual(spots);
  });

  it('gives petals that never overlap', () => {
    for (let r = 1.5; r < 6.6; r += 0.1)
      expect(petalHalfAngle(r, REALMS)).toBeLessThan(Math.PI / REALMS);
  });
});
