import {
  BoxGeometry,
  Color,
  CylinderGeometry,
  ExtrudeGeometry,
  InstancedBufferAttribute,
  InstancedMesh,
  LatheGeometry,
  Matrix4,
  Quaternion,
  Euler,
  Shape,
  Path,
  Vector2,
  Vector3,
} from 'three';
import type { BufferGeometry, ShaderMaterial } from 'three';

export const STONE = 0;
export const GILT = 1;
export const PAINT = 2;
export const CARVED = 3;

export interface Piece {
  at: [number, number, number];
  size?: [number, number, number];
  turn?: [number, number, number];
  /** When in the build it arrives, 0 to 4. */
  order: number;
  kind?: number;
  tint: string;
  inside?: boolean;
}

/** Collects pieces by shape, then makes one instanced mesh of each. */
export class Kit {
  private readonly lists = new Map<BufferGeometry, Piece[]>();

  add(shape: BufferGeometry, piece: Piece) {
    const list = this.lists.get(shape);
    if (list) list.push(piece);
    else this.lists.set(shape, [piece]);
  }

  meshes(material: ShaderMaterial, random: () => number): InstancedMesh[] {
    const matrix = new Matrix4();
    const spin = new Quaternion();
    const euler = new Euler();
    const colour = new Color();
    return [...this.lists].map(([shape, pieces]) => {
      const geometry = shape.clone();
      const data = new Float32Array(pieces.length * 4);
      const tint = new Float32Array(pieces.length * 3);
      const mesh = new InstancedMesh(geometry, material, pieces.length);
      pieces.forEach((p, i) => {
        matrix.compose(
          new Vector3(...p.at),
          spin.setFromEuler(euler.set(...(p.turn ?? [0, 0, 0]), 'YXZ')),
          new Vector3(...(p.size ?? [1, 1, 1])),
        );
        mesh.setMatrixAt(i, matrix);
        data.set([p.order, p.kind ?? STONE, random(), p.inside ? 1 : 0], i * 4);
        colour.set(p.tint).toArray(tint, i * 3);
      });
      geometry.setAttribute('aData', new InstancedBufferAttribute(data, 4));
      geometry.setAttribute('aTint', new InstancedBufferAttribute(tint, 3));
      mesh.frustumCulled = false;
      return mesh;
    });
  }
}

/** A unit block standing on y = 0. */
export const block = new BoxGeometry(1, 1, 1).translate(0, 0.5, 0);

/**
 * A slab whose plan is a square with stepped projections on each side, the way a temple's walls
 * step forward toward the middle. Half-width 1, height 1.
 */
export const stepped = (() => {
  // One side, from the north-east corner to the south-east corner, as (out, along).
  const side: [number, number][] = [
    [0.9, -0.9],
    [0.9, -0.62],
    [0.86, -0.62],
    [0.86, -0.56],
    [0.95, -0.56],
    [0.95, -0.36],
    [1, -0.36],
    [1, 0.36],
    [0.95, 0.36],
    [0.95, 0.56],
    [0.86, 0.56],
    [0.86, 0.62],
    [0.9, 0.62],
  ];
  const shape = new Shape();
  let first = true;
  for (let q = 0; q < 4; q++) {
    const c = Math.round(Math.cos((q * Math.PI) / 2));
    const s = Math.round(Math.sin((q * Math.PI) / 2));
    for (const [x, y] of side) {
      const [u, v] = [x * c - y * s, x * s + y * c];
      if (first) shape.moveTo(u, v);
      else shape.lineTo(u, v);
      first = false;
    }
  }
  return new ExtrudeGeometry(shape, { depth: 1, bevelEnabled: false }).rotateX(-Math.PI / 2);
})();

const lathe = (profile: [number, number][], segments: number) =>
  new LatheGeometry(
    profile.map(([r, y]) => new Vector2(r, y)),
    segments,
  );

/** The ribbed stone disc near the top, shaped like a myrobalan fruit. Radius 1, height 1. */
export const amalaka = (() => {
  const g = lathe(
    [
      [0.5, 0],
      [0.82, 0.08],
      [0.98, 0.3],
      [1, 0.5],
      [0.96, 0.72],
      [0.8, 0.92],
      [0.45, 1],
      [0, 1],
    ],
    96,
  );
  const p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const [x, z] = [p.getX(i), p.getZ(i)];
    const k = 0.86 + 0.14 * Math.sqrt(Math.abs(Math.sin(Math.atan2(x, z) * 12)));
    p.setXYZ(i, x * k, p.getY(i), z * k);
  }
  return g;
})();

/** The water pot that finishes a tower. Height 1. */
export const kalasha = lathe(
  [
    [0.2, 0],
    [0.26, 0.04],
    [0.12, 0.1],
    [0.36, 0.24],
    [0.42, 0.38],
    [0.3, 0.52],
    [0.11, 0.6],
    [0.24, 0.66],
    [0.1, 0.71],
    [0.13, 0.82],
    [0.04, 0.9],
    [0, 1],
  ],
  32,
);

export const lampBowl = lathe(
  [
    [0.3, 0],
    [0.5, 0.12],
    [1, 0.55],
    [0.9, 0.62],
    [0, 0.45],
  ],
  16,
);

export const drum = new CylinderGeometry(1, 1, 1, 24).translate(0, 0.5, 0);
export const eight = new CylinderGeometry(1, 1, 1, 8).rotateY(Math.PI / 8).translate(0, 0.5, 0);

/** A dome on an eight-sided plan. */
export const dome = lathe(
  [
    [0.9, 0],
    [1.08, 0.12],
    [1, 0.36],
    [0.82, 0.62],
    [0.5, 0.85],
    [0.16, 0.97],
    [0, 1],
  ],
  8,
).rotateY(Math.PI / 8);

/** A wagon roof, along z. Width, height and length 1. */
export const vault = (() => {
  const shape = new Shape();
  shape.moveTo(-0.5, 0);
  shape.bezierCurveTo(-0.66, 0.5, -0.38, 0.86, 0, 1);
  shape.bezierCurveTo(0.38, 0.86, 0.66, 0.5, 0.5, 0);
  return new ExtrudeGeometry(shape, { depth: 1, bevelEnabled: false }).translate(0, 0, -0.5);
})();

/** The horseshoe window carvers repeat up a tower. Width 1, faces +z. */
export const arch = (() => {
  const shape = new Shape();
  shape.moveTo(-0.5, 0);
  shape.bezierCurveTo(-0.62, 0.45, -0.4, 0.72, -0.16, 0.76);
  shape.quadraticCurveTo(-0.04, 0.8, 0, 1);
  shape.quadraticCurveTo(0.04, 0.8, 0.16, 0.76);
  shape.bezierCurveTo(0.4, 0.72, 0.62, 0.45, 0.5, 0);
  const hole = new Path();
  hole.moveTo(-0.22, 0.12);
  hole.lineTo(0.22, 0.12);
  hole.bezierCurveTo(0.34, 0.42, 0.18, 0.56, 0, 0.56);
  hole.bezierCurveTo(-0.18, 0.56, -0.34, 0.42, -0.22, 0.12);
  shape.holes.push(hole);
  return new ExtrudeGeometry(shape, {
    depth: 0.14,
    bevelEnabled: true,
    bevelSize: 0.025,
    bevelThickness: 0.035,
    bevelSegments: 1,
    curveSegments: 8,
  });
})();

/** A turned column shaft, height 1, radius 1. */
export const shaft = lathe(
  [
    [1.35, 0],
    [1.35, 0.06],
    [0.95, 0.09],
    [1.15, 0.14],
    [0.85, 0.18],
    [0.85, 0.72],
    [1.15, 0.76],
    [0.8, 0.8],
    [1.4, 0.9],
    [1.55, 0.93],
    [1.55, 1],
    [0, 1],
  ],
  8,
);

/** One petal lying outward along +x, curled up at the tip. */
export const petal = (() => {
  const shape = new Shape();
  shape.moveTo(0, 0);
  shape.quadraticCurveTo(0.4, 0.42, 1, 0);
  shape.quadraticCurveTo(0.4, -0.42, 0, 0);
  const g = new ExtrudeGeometry(shape, { depth: 0.03, bevelEnabled: false, curveSegments: 8 });
  g.rotateX(-Math.PI / 2);
  const p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + 0.55 * p.getX(i) ** 2);
  return g;
})();

/** A standing person in a long cloth, one and a tenth units tall. */
export const person = lathe(
  [
    [0.15, 0],
    [0.13, 0.12],
    [0.085, 0.45],
    [0.1, 0.62],
    [0.135, 0.74],
    [0.055, 0.82],
    [0.035, 0.85],
    [0.078, 0.9],
    [0.085, 0.95],
    [0.06, 1.03],
    [0, 1.06],
  ],
  12,
);
