import { BufferAttribute, BufferGeometry, Color, Vector3 } from 'three';

interface Rod {
  /** The course of its middle. */
  points: Vector3[];
  /** Thickness at a share of its length. */
  radius: (s: number) => number;
  /** Row in the texture of brightnesses. */
  level: number;
  /** 0 for bark, 1 for light. */
  lit: (s: number) => number;
  tint: Color;
  /** Height the grove must reach before the rod is there at all. */
  born?: number;
  sides?: number;
}

/** Gathers any number of bent, tapering rods into one mesh. */
export function createWood() {
  const position: number[] = [];
  const normal: number[] = [];
  const info: number[] = [];
  const tints: number[] = [];
  const grow: number[] = [];
  const order: number[] = [];
  const ahead = new Vector3();
  const across = new Vector3();
  const over = new Vector3();
  const out = new Vector3();

  return {
    rod({ points, radius, level, lit, tint, born = 0, sides = 6 }: Rod) {
      const first = position.length / 3;
      const last = points.length - 1;
      let run = 0;
      across.set(1, 0, 0);
      points.forEach((p, i) => {
        const s = i / last;
        ahead.subVectors(points[Math.min(last, i + 1)]!, points[Math.max(0, i - 1)]!).normalize();
        // Carry the last direction along, so the rod doesn't twist.
        across.addScaledVector(ahead, -across.dot(ahead));
        if (across.lengthSq() < 1e-4) across.set(ahead.z, 0, -ahead.x);
        across.normalize();
        over.crossVectors(ahead, across);
        if (i > 0) run += p.distanceTo(points[i - 1]!);
        const r = radius(s);
        for (let k = 0; k <= sides; k++) {
          const a = (k / sides) * Math.PI * 2;
          out.copy(across).multiplyScalar(Math.cos(a)).addScaledVector(over, Math.sin(a));
          position.push(p.x + out.x * r, p.y + out.y * r, p.z + out.z * r);
          normal.push(out.x, out.y, out.z);
          info.push(level, lit(s), Math.abs((k / sides) * 2 - 1), run + level * 3.7);
          grow.push(r, born);
          tints.push(tint.r, tint.g, tint.b);
          if (i < last && k < sides) {
            const at = first + i * (sides + 1) + k;
            const up = at + sides + 1;
            order.push(at, at + 1, up, at + 1, up + 1, up);
          }
        }
      });
    },
    geometry() {
      const g = new BufferGeometry();
      g.setAttribute('position', new BufferAttribute(new Float32Array(position), 3));
      g.setAttribute('normal', new BufferAttribute(new Float32Array(normal), 3));
      g.setAttribute('aInfo', new BufferAttribute(new Float32Array(info), 4));
      g.setAttribute('aTint', new BufferAttribute(new Float32Array(tints), 3));
      g.setAttribute('aGrow', new BufferAttribute(new Float32Array(grow), 2));
      g.setIndex(order);
      return g;
    },
  };
}
