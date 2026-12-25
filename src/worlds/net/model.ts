import { seeded } from '../../stage/random';
import { clamp } from '../../stage/tween';

export interface Knot {
  id: string;
  realm: number;
}
export interface Tie {
  from: number;
  to: number;
}
export type Spot = [x: number, z: number];

const INNER = 1.5;
const OUTER = 6.6;

/** Half the angle a petal spans at a given radius: narrow at the base, full, then a point. */
export function petalHalfAngle(radius: number, realms: number) {
  const t = clamp((radius - INNER) / (OUTER - INNER));
  const full = (Math.PI / realms) * 0.86;
  return full * Math.pow(Math.max(0, Math.sin(Math.PI * (0.15 + 0.85 * t))), 0.6);
}

/** Angle of a petal's middle, clockwise from the back. */
export const petalAngle = (realm: number, realms: number) =>
  (realm / realms) * Math.PI * 2 - Math.PI / 2;

/** Keep a spot inside its own petal. */
function confine([x, z]: Spot, realm: number, realms: number): Spot {
  const middle = petalAngle(realm, realms);
  const r = clamp(Math.hypot(x, z), INNER + 0.25, OUTER - 0.55);
  let off = Math.atan2(z, x) - middle;
  off = Math.atan2(Math.sin(off), Math.cos(off));
  const half = Math.max(0, petalHalfAngle(r, realms) - 0.22 / r);
  const a = middle + clamp(off, -half, half);
  return [Math.cos(a) * r, Math.sin(a) * r];
}

/**
 * Spread the knots through their petals: related ones pull together, all of them push
 * apart, and none may leave its realm. Deterministic, so the net is the same every visit.
 */
export function arrange(knots: Knot[], ties: Tie[], realms: number, rounds = 220): Spot[] {
  const random = seeded(108);
  const spots = knots.map(({ realm }) => {
    const a = petalAngle(realm, realms) + (random() - 0.5) * 0.4;
    const r = INNER + 0.6 + random() * (OUTER - INNER - 1.2);
    return confine([Math.cos(a) * r, Math.sin(a) * r], realm, realms);
  });
  const push = spots.map((): Spot => [0, 0]);
  for (let round = 0; round < rounds; round++) {
    const heat = 0.22 * (1 - round / rounds) + 0.01;
    for (const p of push) p[0] = p[1] = 0;
    for (let i = 0; i < spots.length; i++) {
      for (let j = i + 1; j < spots.length; j++) {
        const dx = spots[i]![0] - spots[j]![0];
        const dz = spots[i]![1] - spots[j]![1];
        const d2 = dx * dx + dz * dz + 0.002;
        if (d2 > 2.4) continue;
        const f = 0.09 / d2;
        push[i]![0] += dx * f;
        push[i]![1] += dz * f;
        push[j]![0] -= dx * f;
        push[j]![1] -= dz * f;
      }
    }
    for (const { from, to } of ties) {
      const dx = spots[to]![0] - spots[from]![0];
      const dz = spots[to]![1] - spots[from]![1];
      push[from]![0] += dx * 0.02;
      push[from]![1] += dz * 0.02;
      push[to]![0] -= dx * 0.02;
      push[to]![1] -= dz * 0.02;
    }
    spots.forEach((spot, i) => {
      const [px, pz] = push[i]!;
      const size = Math.hypot(px, pz) || 1;
      const step = Math.min(size, 1) * heat;
      spots[i] = confine(
        [spot[0] + (px / size) * step, spot[1] + (pz / size) * step],
        knots[i]!.realm,
        realms,
      );
    });
    separate(spots, knots, realms);
  }
  for (let i = 0; i < 60; i++) separate(spots, knots, realms);
  return spots;
}

const ROOM = 0.42;

/** Push apart any two knots that are closer than a fingertip. */
function separate(spots: Spot[], knots: Knot[], realms: number) {
  for (let i = 0; i < spots.length; i++) {
    for (let j = i + 1; j < spots.length; j++) {
      const a = spots[i]!;
      const b = spots[j]!;
      const d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (d >= ROOM) continue;
      // Knots on the same spot have no direction to part in, so pick one from their order.
      const angle = d > 1e-6 ? Math.atan2(a[1] - b[1], a[0] - b[0]) : i * 2.4 + j;
      const half = (ROOM - d) / 2;
      const x = Math.cos(angle) * half;
      const z = Math.sin(angle) * half;
      spots[i] = confine([a[0] + x, a[1] + z], knots[i]!.realm, realms);
      spots[j] = confine([b[0] - x, b[1] - z], knots[j]!.realm, realms);
    }
  }
}

/** The net sags like cloth held at the rim. */
export const heightAt = (x: number, z: number) => 0.024 * (x * x + z * z) - 0.35;
