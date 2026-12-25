import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CylinderGeometry,
  IcosahedronGeometry,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  LatheGeometry,
  PlaneGeometry,
  Vector2,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { heightAt, HEARTH, KITCHEN, LEDGE } from './land';

/** The ground and the hills, finest where the hill stands. */
export function land(detail: number) {
  const across = Math.round(230 * detail);
  const deep = Math.round(190 * detail);
  const geometry = new PlaneGeometry(30, 25, across, deep).rotateX(-Math.PI / 2);
  const position = geometry.getAttribute('position');
  for (let i = 0; i < position.count; i++)
    position.setY(i, heightAt(position.getX(i), position.getZ(i)));
  geometry.computeVertexNormals();
  return geometry;
}

/** One card per flame: the hidden fire first, then the kitchen's. */
export function flames(random: () => number) {
  const hidden = 15;
  const cooking = 6;
  const flame = new Float32Array((hidden + cooking) * 4);
  const seed = new Float32Array((hidden + cooking) * 2);
  for (let i = 0; i < hidden; i++) {
    const r = 0.62 * Math.sqrt(i / hidden);
    const a = i * 2.4;
    flame.set(
      [
        HEARTH[0] + Math.cos(a) * r,
        LEDGE - 0.05,
        HEARTH[1] + Math.sin(a) * r * 0.6,
        (2.5 - 1.5 * r) * (0.8 + 0.35 * random()),
      ],
      i * 4,
    );
    seed.set([random(), 1], i * 2);
  }
  for (let i = 0; i < cooking; i++) {
    const k = hidden + i;
    const x = KITCHEN[0] + 0.12 + (random() - 0.5) * 0.4;
    flame.set([x, 0.52, KITCHEN[1] - 0.02 + (random() - 0.5) * 0.2, 0.65 + 0.35 * random()], k * 4);
    seed.set([random(), 0], k * 2);
  }
  return cards(new PlaneGeometry(1.5, 1), { aFlame: [flame, 4], aSeed: [seed, 2] });
}

export function puffs(plume: number, chimney: number, mist: number, random: () => number) {
  const counts = [plume, chimney, mist];
  const data: number[] = [];
  counts.forEach((count, place) => {
    for (let i = 0; i < count; i++) data.push(i / count, random(), 0.75 + 0.5 * random(), place);
  });
  return cards(new PlaneGeometry(2, 2), { aPuff: [new Float32Array(data), 4] });
}

function cards(shape: BufferGeometry, attributes: Record<string, [Float32Array, number]>) {
  const geometry = new InstancedBufferGeometry();
  geometry.index = shape.index;
  for (const name of ['position', 'uv']) geometry.setAttribute(name, shape.getAttribute(name)!);
  for (const [name, [data, size]] of Object.entries(attributes))
    geometry.setAttribute(name, new InstancedBufferAttribute(data, size));
  return geometry;
}

/** A round-headed tree one unit tall, its crown built of a few overlapping lobes. */
export function tree() {
  const lobes: [number, number, number, number][] = [
    [0, 0.68, 0, 0.3],
    [-0.2, 0.56, 0.06, 0.22],
    [0.21, 0.58, -0.04, 0.23],
    [0.03, 0.54, 0.19, 0.2],
  ];
  const crown = lobes.map(([x, y, z, r]) =>
    new IcosahedronGeometry(r, 2).scale(1, 0.86, 1).translate(x, y, z),
  );
  const trunk = new CylinderGeometry(0.025, 0.045, 0.46, 6).translate(0, 0.21, 0).toNonIndexed();
  return mergeGeometries([...crown, trunk]);
}

/** Size of the house, measured from the middle of its floor. */
export const HOUSE = { wide: 2.7, deep: 2, tall: 1.75 };

/** Three walls, a plinth and two posts. The front is left open so the hearth can be seen. */
export function walls() {
  const { wide, deep, tall } = HOUSE;
  const box = (w: number, h: number, d: number, x: number, y: number, z: number) =>
    new BoxGeometry(w, h, d).translate(x, y + h / 2, z);
  return mergeGeometries([
    box(wide + 0.5, 0.16, deep + 0.7, 0, 0, 0.1),
    box(wide, tall, 0.12, 0, 0.1, -deep / 2),
    box(0.12, tall, deep, -wide / 2, 0.1, 0),
    box(0.12, tall, deep, wide / 2, 0.1, 0),
    ...[-1, 1].flatMap((side) => [
      box(0.15, tall, 0.15, side * (wide / 2 - 0.02), 0.1, deep / 2 + 0.05),
      box(0.34, 0.16, 0.24, side * (wide / 2 - 0.02), tall - 0.06, deep / 2 + 0.05),
    ]),
    box(wide + 0.2, 0.13, 0.14, 0, tall + 0.08, deep / 2 + 0.05),
    box(0.95, 0.34, 0.5, 0, 0.14, -0.1),
  ]);
}

/** A hipped thatch with an open ridge for the smoke. */
export function thatch() {
  const { wide, deep, tall } = HOUSE;
  const [x, z] = [wide / 2 + 0.42, deep / 2 + 0.45];
  const [y0, y1] = [tall + 0.02, tall + 1.12];
  const low = [
    [-x, y0, z],
    [x, y0, z],
    [x, y0, -z],
    [-x, y0, -z],
  ] as const;
  const high = [
    [-x * 0.42, y1, z * 0.12],
    [x * 0.42, y1, z * 0.12],
    [x * 0.42, y1, -z * 0.12],
    [-x * 0.42, y1, -z * 0.12],
  ] as const;
  const points: number[] = [];
  const steps = 6;
  for (let side = 0; side < 4; side++) {
    const next = (side + 1) % 4;
    // Each slope sags a little between eave and ridge.
    const at = (corner: number, t: number) =>
      [0, 1, 2].map((k) => {
        const sag = k === 1 ? -0.16 * Math.sin(t * Math.PI) : 0;
        return low[corner]![k]! + (high[corner]![k]! - low[corner]![k]!) * t + sag;
      });
    for (let i = 0; i < steps; i++) {
      const [a, b] = [at(side, i / steps), at(next, i / steps)];
      const [c, d] = [at(side, (i + 1) / steps), at(next, (i + 1) / steps)];
      points.push(...a, ...b, ...d, ...a, ...d, ...c);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(points), 3));
  geometry.computeVertexNormals();
  return geometry;
}

const lathe = (profile: [number, number][], segments = 20) =>
  new LatheGeometry(
    profile.map(([r, y]) => new Vector2(r, y)),
    segments,
  );

export const pot = () =>
  lathe([
    [0.001, 0],
    [0.12, 0.01],
    [0.21, 0.1],
    [0.23, 0.2],
    [0.17, 0.3],
    [0.11, 0.34],
    [0.12, 0.38],
    [0.17, 0.41],
    [0.13, 0.42],
    [0.09, 0.36],
  ]);

/** A squat stone block for the hot iron to rest on. */
export const anvil = () =>
  lathe(
    [
      [0.46, -0.2],
      [0.44, 0.1],
      [0.34, 0.24],
      [0.34, 0.34],
      [0.48, 0.44],
      [0.46, 0.52],
      [0.16, 0.5],
      [0.001, 0.45],
    ],
    8,
  );
