export const clamp = (x: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const ease = (t: number) => {
  const x = clamp(t);
  return x * x * x * (x * (x * 6 - 15) + 10);
};

/** A number that glides to its target. Call `step` once a frame. */
export class Glide {
  private from: number;
  private to: number;
  private t = 1;

  constructor(
    public value: number,
    private seconds = 1.6,
  ) {
    this.from = value;
    this.to = value;
  }

  get moving() {
    return this.t < 1;
  }

  aim(target: number, immediate = false) {
    this.from = immediate ? target : this.value;
    this.to = target;
    this.t = immediate ? 1 : 0;
    if (immediate) this.value = target;
  }

  /** Returns true while the value is changing. */
  step(dt: number) {
    if (this.t >= 1) return false;
    this.t = Math.min(1, this.t + dt / this.seconds);
    this.value = lerp(this.from, this.to, ease(this.t));
    return true;
  }
}
