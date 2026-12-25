import { seeded } from '../../stage/random';
import { clamp, ease } from '../../stage/tween';

/** The four distances, from nearest to farthest. */
export const views = ['lotus', 'sleeper', 'egg', 'countless'] as const;
export const LAST = views.length - 1;
export const viewNames = ['Brahmā’s lotus', 'The sleeper', 'One egg', 'Beyond count'];
export const viewAt = (at: number) => Math.round(clamp(at, 0, LAST));

export type Point = [x: number, y: number, z: number];

/** Where the camera looks. Every distance is composed around this point. */
export const FOCUS: Point = [0, 1.75, 0];
/** Where our own egg rests once it is one among all the others. */
export const OURS: Point = [2.35, 3.95, 0.6];

/** How large the inner scene is drawn, and which of its points sits at the focus. */
const stops: { scale: number; anchor: Point }[] = [
  { scale: 2.05, anchor: [0.25, 3.72, 0] },
  { scale: 1, anchor: [-0.1, 2.08, 0] },
  { scale: 0.36, anchor: [0, 2.05, 0] },
  { scale: 0.022, anchor: [0, 2.05, 0] },
];

export interface Zoom {
  scale: number;
  position: Point;
}

const mix = (a: number, b: number, k: number) => a + (b - a) * k;

/**
 * Stepping back is a zoom, so scale changes by equal ratios. The anchor moves in step with
 * the inverse of the scale, which keeps it from swinging across the screen on the way.
 */
export function zoom(at: number): Zoom {
  const t = clamp(at, 0, LAST);
  const i = Math.min(LAST - 1, Math.floor(t));
  const k = ease(t - i);
  const a = stops[i]!;
  const b = stops[i + 1]!;
  const scale = a.scale * Math.pow(b.scale / a.scale, k);
  const w = (1 / scale - 1 / a.scale) / (1 / b.scale - 1 / a.scale);
  const to = i === LAST - 1 ? OURS : FOCUS;
  const position = [0, 1, 2].map(
    (n) => mix(FOCUS[n]!, to[n]!, k) - mix(a.anchor[n]!, b.anchor[n]!, w) * scale,
  ) as Point;
  return { scale, position };
}

export interface Covering {
  name: string;
  native: string;
}
const covering = (name: string, native: string): Covering => ({ name, native });
const water = covering('Water', 'अप्');
const air = covering('Air', 'वायु');
const fire = covering('Fire', 'तेजस्');
const ahankara = covering('Ahaṃkāra', 'अहंकार');

/** Innermost first, as Wilson's translation of the Viṣṇu Purāṇa names them in its two places. */
export const coverings: Record<'1.2' | '2.7', Covering[]> = {
  '1.2': [
    water,
    air,
    fire,
    covering('Ether', 'आकाश'),
    ahankara,
    covering('Intelligence', 'महत्'),
    covering('The unmanifest', 'अव्यक्त'),
  ],
  '2.7': [
    water,
    fire,
    air,
    covering('“Mind”, in Wilson', 'नभस्'),
    ahankara,
    covering('Intellect', 'महत्'),
    covering('Pradhāna', 'प्रधान'),
  ],
};
export type Account = keyof typeof coverings;

/** Radius of the egg and of each covering's outer edge, at the distance where the egg is seen. */
export const EGG = 1.8;
export const STEP = 0.34;
export const shellRadius = (i: number) => EGG + STEP * (i + 1);

/** How much of the world is out, given how far he has breathed out. */
export const alive = (breath: number) => ease(clamp((breath - 0.03) / 0.45));

export function breathName(breath: number) {
  if (breath <= 0.02) return 'Breathed in';
  if (breath >= 0.98) return 'Breathed out';
  return breath < 0.5 ? 'Drawing in' : 'Breathing out';
}

/** A grid of opacity, as read back from a painted canvas. */
export interface Mask {
  width: number;
  height: number;
  alpha(x: number, y: number): number;
}

/**
 * Picks pores: points that lie on the painted body, evenly by area. Coordinates come back
 * as fractions of the canvas, x from the left and y from the top.
 */
export function pores(mask: Mask, count: number, seed = 547) {
  const random = seeded(seed);
  const found: [number, number][] = [];
  for (let tries = 0; found.length < count && tries < count * 60; tries++) {
    const x = random();
    const y = random();
    if (mask.alpha(Math.floor(x * mask.width), Math.floor(y * mask.height)) > 0.5)
      found.push([x, y]);
  }
  return found;
}

export interface Universe {
  /** Index of the pore it comes out of. */
  pore: number;
  /** Where it has drifted to when the breath is fully out. */
  to: Point;
  size: number;
  /** Breath at which it starts to leave. */
  delay: number;
  tint: number;
}

/** The space the sleeper's figure fills, far out. Universes that stay go round it. */
export const BODY = { x: 0, y: 1.6, across: 4.1, up: 2.2 };

/**
 * Universes drifting out from the pores into a great arch above and around the body, so that
 * the sleeper is left clear: most of them small and far, a few near and large.
 */
export function universes(pore: Point[], count: number, seed = 1011): Universe[] {
  const random = seeded(seed);
  return Array.from({ length: count }, (_, i) => {
    const from = pore[i % pore.length]!;
    // Mostly the side of the sky its own pore faces, with plenty of wandering.
    const turn = Math.atan2((from[1] - BODY.y) * 1.6 + 1.3, from[0]) + (random() - 0.5) * 2.4;
    const beyond = Math.pow(random(), 1.25);
    const to: Point = [
      BODY.x + Math.cos(turn) * (BODY.across + beyond * 5.5),
      BODY.y + Math.sin(turn) * (BODY.up + beyond * 4),
      -0.3 + (random() - 0.65) * (1 + beyond * 6),
    ];
    // Nothing goes under the water.
    to[1] = Math.max(to[1], 0.15 + random() * 0.6);
    // A third are only on their way, and join the pores to the arch.
    if (i % 3 === 0) {
      const part = 0.12 + random() * 0.85;
      to.forEach((x, n) => (to[n] = from[n]! + (x - from[n]!) * part));
      to[2] = from[2] - 0.2 - random() * 0.8;
    }
    return {
      pore: i % pore.length,
      to,
      size: (0.02 + 0.17 * Math.pow(random(), 7)) * (i % 3 === 0 ? 0.45 : 1),
      delay: random() * 0.55,
      tint: random(),
    };
  });
}

/** Years in Brahmā's life by the Viṣṇu Purāṇa's count, as the Time world works it out. */
export const BRAHMA_LIFE_YEARS = 311_040_000_000_000;
