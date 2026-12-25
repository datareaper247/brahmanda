import { describe, expect, it } from 'vitest';
import {
  alive,
  BODY,
  breathName,
  coverings,
  EGG,
  FOCUS,
  LAST,
  OURS,
  pores,
  shellRadius,
  universes,
  zoom,
} from './model';
import type { Point } from './model';

describe('stepping back', () => {
  it('only ever makes the inner scene smaller', () => {
    for (let at = 0.05; at <= LAST; at += 0.05)
      expect(zoom(at).scale).toBeLessThan(zoom(at - 0.05).scale + 1e-9);
  });

  it('does not jump between one distance and the next', () => {
    for (let i = 1; i < LAST; i++) {
      const [a, b] = [zoom(i - 1e-6), zoom(i + 1e-6)];
      expect(a.scale).toBeCloseTo(b.scale, 4);
      a.position.forEach((x, n) => expect(x).toBeCloseTo(b.position[n]!, 4));
    }
  });

  it('ends with our egg at its own place among the others', () => {
    const { scale, position } = zoom(LAST);
    const centre = [0, 2.05, 0].map((c, n) => position[n]! + c * scale);
    centre.forEach((x, n) => expect(x).toBeCloseTo(OURS[n]!, 6));
  });

  it('keeps the egg at the focus where it is looked at', () => {
    const { scale, position } = zoom(2);
    expect(position[1] + 2.05 * scale).toBeCloseTo(FOCUS[1], 6);
  });
});

describe('the coverings', () => {
  it('are seven in both places, water first', () => {
    for (const list of Object.values(coverings)) {
      expect(list).toHaveLength(7);
      expect(list[0]!.name).toBe('Water');
    }
  });

  it('lie outside the egg and outside one another', () => {
    expect(shellRadius(0)).toBeGreaterThan(EGG);
    for (let i = 1; i < 7; i++) expect(shellRadius(i)).toBeGreaterThan(shellRadius(i - 1));
  });
});

describe('the breath', () => {
  it('withdraws everything when drawn in, and lets it all out again', () => {
    expect(alive(0)).toBe(0);
    expect(alive(1)).toBe(1);
    expect(breathName(0)).toBe('Breathed in');
    expect(breathName(1)).toBe('Breathed out');
  });
});

describe('pores and universes', () => {
  const half = { width: 100, height: 100, alpha: (x: number) => (x < 50 ? 1 : 0) };
  const found = pores(half, 200);

  it('puts every pore on the body', () => {
    expect(found).toHaveLength(200);
    for (const [x] of found) expect(x).toBeLessThan(0.5);
  });

  it('gives up on an empty body rather than looping', () => {
    expect(pores({ ...half, alpha: () => 0 }, 20)).toEqual([]);
  });

  it('sends the same universes out each visit, none under the water', () => {
    const at = found.map(([x, y]): Point => [x, y, 0]);
    const all = universes(at, 500);
    expect(universes(at, 500)).toEqual(all);
    for (const u of all) {
      expect(u.to[1]).toBeGreaterThan(0);
      expect(u.delay + 0.45).toBeLessThanOrEqual(1);
    }
  });
});

describe('the sleeper far out', () => {
  it('is left clear of the universes that have gone out', () => {
    const at: Point[] = [
      [-2, 2, 0],
      [0, 1, 0],
      [2.5, 0.8, 0],
    ];
    for (const [i, { to }] of universes(at, 600).entries()) {
      // Every third one is still on its way out.
      if (i % 3 === 0) continue;
      const x = (to[0] - BODY.x) / BODY.across;
      const y = (to[1] - BODY.y) / BODY.up;
      // Those lifted off the water at the ends are already far to the side.
      if (to[1] > 1) expect(x * x + y * y).toBeGreaterThan(0.99);
    }
  });
});
