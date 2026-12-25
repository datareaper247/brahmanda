import { BufferAttribute, BufferGeometry, LatheGeometry, Vector2 } from 'three';
import { onCircle } from '../shared/enamel';
import { yugas, yugaSpans } from './model';

const lathe = (profile: [number, number][], segments: number) =>
  new LatheGeometry(
    profile.map(([r, y]) => new Vector2(r, y)),
    segments,
  );

/** A shallow dome, wound to face up, with its middle `height` above its edge. */
export function dome(radius: number, height: number) {
  const steps = 10;
  return lathe(
    Array.from({ length: steps + 1 }, (_, i) => {
      const t = 1 - i / steps;
      return [Math.max(radius * t, 1e-4), height * (1 - t * t)];
    }),
    96,
  );
}

/** The edge of a wheel, rolled over and undercut like the foot of a bronze lamp. */
export const rim = (outer: number, segments: number) =>
  lathe(
    [
      [outer - 1.1, -0.5],
      [outer - 0.5, -0.42],
      [outer - 0.22, -0.22],
      [outer - 0.3, -0.12],
      [outer - 0.02, -0.02],
      [outer + 0.05, 0.1],
      [outer, 0.24],
      [outer - 0.1, 0.32],
      [outer - 0.2, 0.28],
    ],
    segments,
  );

/** A lotus bud, standing on its base. */
export const bud = () =>
  lathe(
    [
      [0.001, 0],
      [0.09, 0.02],
      [0.1, 0.08],
      [0.17, 0.2],
      [0.18, 0.28],
      [0.12, 0.42],
      [0.04, 0.54],
      [0.001, 0.62],
    ],
    10,
  );

export const bowl = () =>
  lathe(
    [
      [0.001, 0.02],
      [0.3, 0.06],
      [0.62, 0.26],
      [0.8, 0.56],
      [0.84, 0.74],
      [0.9, 0.78],
      [0.86, 0.8],
      [0.78, 0.74],
      [0.72, 0.54],
      [0.56, 0.3],
      [0.28, 0.12],
      [0.001, 0.09],
    ],
    48,
  );

/** Meru in small: wider at the summit than the foot. */
export const peak = () =>
  lathe(
    [
      [0.2, 0.2],
      [0.24, 0.5],
      [0.27, 0.9],
      [0.34, 1.3],
      [0.42, 1.55],
      [0.44, 1.6],
      [0.2, 1.62],
      [0.2, 1.7],
      [0.12, 1.86],
      [0.05, 1.98],
      [0.001, 2.2],
    ],
    12,
  );

export const lamp = () =>
  lathe(
    [
      [0.16, 0],
      [0.06, 0.08],
      [0.05, 0.34],
      [0.2, 0.42],
      [0.22, 0.5],
      [0.12, 0.52],
      [0.16, 0.66],
      [0.09, 0.86],
      [0.001, 1.08],
    ],
    14,
  );

/** Height of one storey of the yuga walls. */
export const STOREY = 0.44;

/**
 * Four curved walls whose lengths and heights both run 4 : 3 : 2 : 1. `aPlace` is
 * (share of the yuga, share of the face, which yuga, 0 for a side or 1 for the top).
 */
export function yugaWalls(inner: number, outer: number, base: number, segments: number) {
  const position: number[] = [];
  const normal: number[] = [];
  const info: number[] = [];
  const index: number[] = [];
  const gap = 0.6;

  yugaSpans().forEach(({ from, to }, yuga) => {
    const top = base + yugas[yuga]!.thousands * STOREY;
    const [a0, a1] = [from * 360 + gap, to * 360 - gap];
    const steps = Math.max(6, Math.round((to - from) * segments));
    const angle = (i: number) => a0 + ((a1 - a0) * i) / steps;
    const point = (degrees: number, r: number, y: number, out: number[], place: number[]) => {
      position.push(...onCircle(degrees, r, y));
      normal.push(...out);
      info.push(...place);
    };
    const strip = (make: (i: number, far: 0 | 1) => void) => {
      const start = position.length / 3;
      for (let i = 0; i <= steps; i++) {
        make(i, 0);
        make(i, 1);
        if (i === steps) break;
        const k = start + i * 2;
        index.push(k, k + 2, k + 1, k + 1, k + 2, k + 3);
      }
    };
    for (const [r, sign] of [
      [outer, 1],
      [inner, -1],
    ] as const)
      strip((i, far) =>
        point(angle(i), r, far ? top : base, onCircle(angle(i), sign), [i / steps, far, yuga, 0]),
      );
    strip((i, far) =>
      point(angle(i), far ? outer : inner, top, [0, 1, 0], [i / steps, far, yuga, 1]),
    );
    for (const end of [0, 1]) {
      const degrees = end ? a1 : a0;
      const out = onCircle(degrees + (end ? 90 : -90), 1);
      const start = position.length / 3;
      for (const [r, y] of [
        [inner, base],
        [outer, base],
        [inner, top],
        [outer, top],
      ] as const)
        point(degrees, r, y, out, [end ? 0.95 : 0.05, r === inner ? 0 : 1, yuga, 1]);
      index.push(start, start + 1, start + 2, start + 1, start + 3, start + 2);
    }
  });

  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(position), 3));
  geometry.setAttribute('normal', new BufferAttribute(new Float32Array(normal), 3));
  geometry.setAttribute('aPlace', new BufferAttribute(new Float32Array(info), 4));
  geometry.setIndex(index);
  return geometry;
}
