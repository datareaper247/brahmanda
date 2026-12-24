import { BufferAttribute, BufferGeometry } from 'three';
import { clamp, lerp } from '../../stage/tween';
import { ABOVE, BELOW, SCALE, widthAt } from './model';

const fract = (x: number) => x - Math.floor(x);
const smooth = (t: number) => t * t * (3 - 2 * t);
const smoothstep = (a: number, b: number, x: number) => smooth(clamp((x - a) / (b - a)));

function hash(x: number, y: number, z: number) {
  return fract(Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453);
}

export function noise(x: number, y: number, z: number) {
  const [i, j, k] = [Math.floor(x), Math.floor(y), Math.floor(z)];
  const [u, v, w] = [smooth(x - i), smooth(y - j), smooth(z - k)];
  const plane = (c: number) =>
    lerp(
      lerp(hash(i, j, c), hash(i + 1, j, c), u),
      lerp(hash(i, j + 1, c), hash(i + 1, j + 1, c), u),
      v,
    );
  return lerp(plane(k), plane(k + 1), w);
}

const ROWS = 15;
const CRAGS = 9;
const MAX_DEPTH = 0.26;

interface Relief {
  depth: number;
  edge: number;
  tone: number;
}

/**
 * Stacked crags, each a pointed petal overlapping the one above, the way hill
 * country is built up in miniature painting. Returns the share of the radius
 * carved away, how close the point is to the edge of its crag, and a shade from
 * 0 to 1 that belongs to the crag as a whole.
 */
export function reliefAt(angle: number, height: number): Relief {
  const [c, s, h] = [Math.cos(angle), Math.sin(angle), height * SCALE];
  const bend = noise(c * 2.2 + 9, h * 0.9, s * 2.2 + 4) - 0.5;
  const sway = noise(c * 5 + 2, h * 2.2, s * 5 + 7) - 0.5;
  const across = (angle / (Math.PI * 2)) * CRAGS + bend * 1.5 + sway * 0.7;
  const up = ((height + BELOW) / (ABOVE + BELOW)) * ROWS + bend * 2.4 + sway * 0.9;

  const gully = Math.pow(1 - Math.abs(noise(c * 3 + 20, h * 0.35, s * 3 + 20) * 2 - 1), 3);

  // Search upward from the lowest crag that could cover this point: the front one wins.
  const row = Math.floor(up);
  for (let k = 2; k >= 0; k--) {
    const r = row - k;
    const x = across - (r & 1) * 0.5;
    const cell = Math.floor(x);
    const u = Math.abs(x - cell - 0.5) * 2;
    const v = up - r;
    const id = hash(((cell % CRAGS) + CRAGS) % CRAGS, r, 3);
    const tip = 2 + 0.6 * id;
    const profile = tip * Math.pow(Math.max(0, 1 - Math.pow(u, 1.7)), 0.62);
    const inside = profile - v;
    if (inside < 0) continue;
    const edge = clamp(Math.min(inside, (1 - u) * 1.4));
    const dome = Math.sqrt(1 - Math.pow(1 - clamp(edge * 1.7), 2));
    const lean = clamp(v / tip);
    const grit = noise(c * 9, h * 7, s * 9) * 0.03 + noise(c * 22, h * 11, s * 22) * 0.022;
    return {
      depth: clamp(
        0.135 - 0.085 * dome - 0.08 * lean + 0.07 * id + 0.05 * gully + grit,
        0,
        MAX_DEPTH,
      ),
      edge,
      tone: id,
    };
  }
  return { depth: 0.12, edge: 0, tone: 0.5 };
}

export function surfacePoint(angle: number, height: number, depth: number) {
  const r = (widthAt(height) / 2) * SCALE * (1 - depth);
  return [Math.cos(angle) * r, height * SCALE, Math.sin(angle) * r] as const;
}

/** Average each value with its neighbours. Columns wrap round the mountain. */
function soften(values: Float32Array, around: number, rows: number) {
  const source = values.slice();
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < around; i++) {
      const at = (di: number, dj: number) =>
        source[clamp(j + dj, 0, rows - 1) * around + ((i + di + around) % around)]!;
      values[j * around + i] =
        at(0, 0) / 4 +
        (at(-1, 0) + at(1, 0) + at(0, -1) + at(0, 1)) / 8 +
        (at(-1, -1) + at(1, -1) + at(-1, 1) + at(1, 1)) / 16;
    }
}

/** The mountain's wall. `crag` holds each point's edge distance and tone. */
export function meruGeometry(around: number, tall: number) {
  const rows = tall + 1;
  const [depth, edge, tone] = [0, 1, 2].map(() => new Float32Array(around * rows)) as [
    Float32Array,
    Float32Array,
    Float32Array,
  ];
  const angleOf = (i: number) => (i / around) * Math.PI * 2;
  const heightOf = (j: number) => lerp(-BELOW, ABOVE, j / tall);
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < around; i++) {
      const relief = reliefAt(angleOf(i), heightOf(j));
      const k = j * around + i;
      [depth[k], edge[k], tone[k]] = [relief.depth, relief.edge, relief.tone];
    }
  // Crags overlap abruptly. A light blur keeps their outlines from stair-stepping along the mesh.
  for (const field of [depth, edge, tone]) soften(field, around, rows);

  const position = new Float32Array((around + 1) * rows * 3);
  const crag = new Float32Array((around + 1) * rows * 2);
  const index: number[] = [];
  for (let j = 0; j < rows; j++) {
    const lip = smoothstep(ABOVE * 0.985, ABOVE, heightOf(j));
    for (let i = 0; i <= around; i++) {
      const from = j * around + (i % around);
      const k = j * (around + 1) + i;
      const carved = depth[from]! * (1 - lip);
      position.set(surfacePoint(angleOf(i % around), heightOf(j), carved), k * 3);
      crag.set([Math.max(edge[from]!, lip), tone[from]!], k * 2);
      if (i < around && j < tall) {
        const up = k + around + 1;
        index.push(k, up, k + 1, k + 1, up, up + 1);
      }
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(position, 3));
  geometry.setAttribute('crag', new BufferAttribute(crag, 2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  matchSeam(geometry, around, tall);
  return geometry;
}

/** The first and last columns are the same points, so they need the same normals. */
function matchSeam(geometry: BufferGeometry, around: number, tall: number) {
  const normal = geometry.getAttribute('normal');
  for (let j = 0; j <= tall; j++) {
    const a = j * (around + 1);
    const b = a + around;
    const [x, y, z] = [
      normal.getX(a) + normal.getX(b),
      normal.getY(a) + normal.getY(b),
      normal.getZ(a) + normal.getZ(b),
    ];
    const length = Math.hypot(x, y, z);
    for (const k of [a, b]) normal.setXYZ(k, x / length, y / length, z / length);
  }
}

/** A chain of peaks along x, `size` high and wide, tapering into the shore at both ends. */
export function rangeGeometry(length: number, size: number, seed: number, detail: number) {
  const along = Math.round(length * 26 * detail);
  const across = 6;
  const position: number[] = [];
  const index: number[] = [];
  for (let i = 0; i <= along; i++) {
    const x = (i / along - 0.5) * length;
    const saw = Math.abs(fract(x * 3.1 + noise(x * 2, seed, 0) * 1.6) - 0.5) * 2;
    const crest = size * (0.5 + 0.5 * saw) * smoothstep(0, 0.12, 0.5 - Math.abs(i / along - 0.5));
    for (let j = 0; j <= across; j++) {
      const v = (j / across) * 2 - 1;
      const rough = noise(x * 9, v * 3, seed) - 0.5;
      const y = crest * Math.pow(1 - Math.abs(v), 0.9) * (1 + rough * 0.5 * (1 - Math.abs(v)));
      position.push(x + rough * 0.04, Math.min(y, size), (v * size) / 2);
      if (i < along && j < across) {
        const k = i * (across + 1) + j;
        index.push(k, k + 1, k + across + 1, k + 1, k + across + 2, k + across + 1);
      }
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(position), 3));
  geometry.setIndex(index);
  return geometry;
}

/** A steep craggy hill. Its height is to scale; its width is our choice. */
export function hillGeometry(height: number, radius: number, seed: number) {
  const around = 48;
  const tall = 20;
  const position: number[] = [];
  const index: number[] = [];
  for (let j = 0; j <= tall; j++) {
    const t = j / tall;
    for (let i = 0; i <= around; i++) {
      const a = ((i % around) / around) * Math.PI * 2;
      const [c, s] = [Math.cos(a), Math.sin(a)];
      const fold = noise(c * 2.6 + seed, t * 2.4, s * 2.6) - 0.5;
      const step = noise(c * 6 + seed, t * 7, s * 6) - 0.5;
      const r = radius * Math.pow(1 - t, 0.62) * (1 + fold * 0.55 + step * 0.25);
      position.push(c * r, t * height, s * r);
      if (i < around && j < tall) {
        const k = j * (around + 1) + i;
        index.push(k, k + around + 1, k + 1, k + 1, k + around + 1, k + around + 2);
      }
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(position), 3));
  geometry.setIndex(index);
  return geometry;
}
