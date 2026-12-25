import { clamp, lerp } from '../../stage/tween';

type Spot = [x: number, z: number];

export const HILL: Spot = [0.5, -3.4];
export const KITCHEN: Spot = [-4.5, 2.1];
export const LAKE: Spot = [4.5, 2.5];
export const LAKE_SIZE: Spot = [2.75, 1.7];
export const IRON: Spot = [0.3, 4.5];
/** Where the fire burns, inside the hill, and the ledge it burns on. */
export const HEARTH: Spot = [0.5, -2.6];
export const LEDGE = 1;

const fract = (x: number) => x - Math.floor(x);
const smooth = (t: number) => t * t * (3 - 2 * t);
const hash = (x: number, y: number) => fract(Math.sin(x * 127.1 + y * 311.7) * 43758.5453);

function noise(x: number, y: number) {
  const [i, j] = [Math.floor(x), Math.floor(y)];
  const [u, v] = [smooth(x - i), smooth(y - j)];
  return lerp(lerp(hash(i, j), hash(i + 1, j), u), lerp(hash(i, j + 1), hash(i + 1, j + 1), u), v);
}

/** One rounded peak with ribs running down from its top. */
function peak(x: number, z: number, [px, pz]: Spot, tall: number, wide: number, seed: number) {
  const [dx, dz] = [x - px, z - pz];
  const a = Math.atan2(dz, dx);
  const rib = noise(Math.cos(a) * 2.4 + seed, Math.sin(a) * 2.4 + seed) - 0.5;
  // A blunt top, a little off centre, so it reads as rock and not as a cone.
  const d = Math.hypot(dx, dz, 0.35) / (wide * (1 + rib * 0.5));
  return d >= 1 ? 0 : tall * Math.pow(1 - Math.pow(d, 1.5), 1.35);
}

const lakeReach = (x: number, z: number) =>
  Math.hypot((x - LAKE[0]) / LAKE_SIZE[0], (z - LAKE[1]) / LAKE_SIZE[1]);

export function heightAt(x: number, z: number) {
  const hill = Math.max(
    peak(x, z, HILL, 5.4, 4.7, 3),
    peak(x, z, [-3.3, -5.1], 3.1, 3.7, 9),
    peak(x, z, [4.4, -5.4], 2.7, 3.6, 17),
    peak(x, z, [-7.2, -4.2], 1.8, 3.1, 23),
    peak(x, z, [7.9, -4.4], 1.7, 3, 31),
  );
  const crag =
    ((noise(x * 1.7 + 4, z * 1.7) - 0.5) * 0.75 + (noise(x * 4.1, z * 4.1 + 6) - 0.5) * 0.3) *
    clamp(hill / 1.2);
  const roll = noise(x * 0.5 + 8, z * 0.5) * 0.3 + noise(x * 1.6, z * 1.6 + 5) * 0.08;
  // The house needs level ground, and the lake needs a bed.
  const level = clamp((Math.hypot(x - KITCHEN[0], z - KITCHEN[1]) - 2) / 1.2);
  const shore = lakeReach(x, z);
  const bed = shore < 1.35 ? lerp(-0.42, 0.06, smooth(clamp((shore - 0.75) / 0.6))) : null;
  const land = lerp(0.12, roll, smooth(level)) + hill + crag;
  return bed === null ? land : Math.min(land, lerp(bed, land, smooth(clamp((shore - 1) / 0.35))));
}

/** Open ground where a tree can stand: off the paths between the four places. */
export function open(x: number, z: number) {
  if (Math.hypot(x - KITCHEN[0], z - KITCHEN[1]) < 2.5 || lakeReach(x, z) < 1.3) return false;
  if (Math.hypot(x - IRON[0], z - IRON[1]) < 1.3) return false;
  // Keep the hill clear in front and behind, where the fire will show.
  return !(Math.abs(x - HILL[0]) < 2 && z < 3.4);
}
