import { Color, Group } from 'three';
import type { Vector3Tuple } from 'three';
import { ease, Glide, lerp } from '../../stage/tween';
import { strand, uniformsOf } from '../shared/strand';
import type { StrandPoint } from '../shared/strand';

const gold = new Color('#ffb648');
const silver = new Color('#8fb8ff');
const ash = new Color('#ff3a1c');

export type Tone = 'gold' | 'silver';

/**
 * A two-ply golden cord from one place to another. It is drawn along its length, and it can
 * part in the middle, when each half falls away from where it is tied.
 */
export class Thread {
  readonly group = new Group();
  readonly middle: Vector3Tuple;
  private readonly until = { value: 0 };
  private readonly fall = { value: 0 };
  private readonly drawing = new Glide(0, 1.5);
  private readonly falling = new Glide(0, 1.3);
  private readonly color = new Color();
  private readonly meshes;
  private wait = 0;

  constructor(from: Vector3Tuple, to: Vector3Tuple, rise: number) {
    const along = (t: number): Vector3Tuple => [
      lerp(from[0], to[0], t),
      lerp(from[1], to[1], t) + Math.sin(t * Math.PI) * rise,
      lerp(from[2], to[2], t),
    ];
    this.middle = along(0.5);
    const steps = 44;
    const ply = (phase: number, half: 0 | 1) => {
      const points: StrandPoint[] = [];
      for (let i = 0; i <= steps; i++) {
        const t = (half + i / steps) / 2;
        const p = along(t);
        const wide = 0.045 * Math.sin(t * Math.PI) ** 0.5;
        const at: Vector3Tuple = [
          p[0] + Math.cos(t * 60 + phase) * wide * 0.6,
          p[1] + Math.sin(t * 60 + phase) * wide,
          p[2],
        ];
        // How far this point hangs from the knot that still holds it.
        const s = half ? 1 - i / steps : i / steps;
        const knot = half ? to : from;
        const hang = 1.5 * s ** 1.6 + 0.12 * Math.sin(s * 11 + phase) * s;
        points.push({
          at,
          to: [
            lerp(knot[0], at[0], 0.62) + 0.1 * Math.sin(s * 8),
            lerp(at[1], knot[1], 0.35 * s) - hang,
            lerp(knot[2], at[2], 0.7),
          ],
          t,
        });
      }
      return strand(points, {
        cool: '#ffffff',
        width: 0.034,
        strength: 1.25,
        until: this.until,
        mix: this.fall,
      });
    };
    this.meshes = [ply(0, 0), ply(0, 1), ply(Math.PI, 0), ply(Math.PI, 1)];
    this.group.add(...this.meshes);
    this.group.visible = false;
  }

  /** `delay` lets several threads laid at the same step follow one another. */
  aim(drawn: boolean, broken: boolean, immediate: boolean, delay = 0) {
    const [toDrawn, toFall] = [drawn ? 1 : 0, drawn && broken ? 1 : 0];
    if (toDrawn !== this.target[0]) {
      this.drawing.aim(toDrawn, immediate);
      this.wait = immediate || !drawn ? 0 : delay;
    }
    if (toFall !== this.target[1]) this.falling.aim(toFall, immediate);
    this.target = [toDrawn, toFall];
    this.show();
  }
  private target: [number, number] = [0, 0];

  paint(tone: Tone, strength: number) {
    this.color.copy(tone === 'gold' ? gold : silver).lerp(ash, ease(this.fall.value * 1.6));
    for (const mesh of this.meshes) {
      const u = uniformsOf(mesh);
      u.uCool.value.copy(this.color);
      u.uStrength.value = strength * (1 - 0.35 * this.fall.value);
    }
  }

  /** Returns true while it is still moving. */
  step(dt: number) {
    if (this.wait > 0) {
      this.wait -= dt;
      return true;
    }
    // A thread is tied first and only then gives way.
    const moved = this.drawing.step(dt) || this.falling.step(dt);
    if (moved) this.show();
    return moved;
  }

  private show() {
    this.until.value = this.drawing.value;
    this.fall.value = this.falling.value;
    this.group.visible = this.drawing.value > 0.001;
  }
}
