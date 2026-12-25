import { clamp } from '../../stage/tween';
import type { Shot } from '../types';

export const moments = ['sit', 'breath', 'lotus', 'sky'] as const;
export type Moment = (typeof moments)[number];
export const isMoment = (value: unknown): value is Moment => moments.includes(value as Moment);

/** The figure's canvas in pixels, and how many pixels make one scene unit. */
export const CANVAS = { width: 1600, height: 1500, unit: 250, ground: 1400 };
/** A point on the figure's canvas, in the scene. */
export const onFigure = (x: number, y: number, z = 0): [number, number, number] => [
  (x - CANVAS.width / 2) / CANVAS.unit,
  (CANVAS.ground - y) / CANVAS.unit,
  z,
];
export const HEART = onFigure(800, 800);

/** How wide the small space is drawn, shut and fully open. */
export const SPACE = { small: 0.1, open: 2.7 };

export const shots: Record<Moment, Shot> = {
  sit: { position: [0, 2.75, 8.6], target: [0, 2.45, 0] },
  breath: { position: [0.25, 3.4, 5.4], target: [0, 3.05, 0] },
  lotus: { position: [0, HEART[1], 3.1], target: HEART },
  sky: { position: [0, HEART[1], 10.4], target: HEART },
};

/** One breath, in seconds. The pace is ours; the text asks only that it be gentle. */
export const BREATH_SECONDS = 11;

/** How full the breath is, 0 to 1, at a time in seconds: in, a rest, out, a rest. */
export function fullness(seconds: number) {
  const t = (((seconds % BREATH_SECONDS) + BREATH_SECONDS) % BREATH_SECONDS) / BREATH_SECONDS;
  const smooth = (x: number) => {
    const k = clamp(x);
    return k * k * (3 - 2 * k);
  };
  if (t < 0.4) return smooth(t / 0.4);
  if (t < 0.5) return 1;
  if (t < 0.92) return 1 - smooth((t - 0.5) / 0.42);
  return 0;
}

/** What Chāndogya 8.1.3 says is held inside the small space, and where we put each. */
export const held: { name: string; at: [number, number] }[] = [
  { name: 'Heaven', at: [0, 0.82] },
  { name: 'Earth', at: [-0.5, -0.56] },
  { name: 'Sun', at: [-0.47, 0.34] },
  { name: 'Moon', at: [0.5, 0.39] },
  { name: 'Fire', at: [0.02, -0.33] },
  { name: 'Air', at: [-0.56, -0.08] },
  { name: 'Lightning', at: [0.57, -0.08] },
  { name: 'Stars', at: [0.02, 0.34] },
];
