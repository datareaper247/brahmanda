import { DataTexture, FloatType, RedFormat } from 'three';

/** A row of brightnesses that ease towards their aims, readable from any shader. */
export function createLevels(count: number, start = 1) {
  const size = Math.max(1, count);
  const now = new Float32Array(size).fill(start);
  const aims = new Float32Array(size).fill(start);
  const texture = new DataTexture(now, size, 1, RedFormat, FloatType);
  texture.needsUpdate = true;
  return {
    texture,
    now,
    aims,
    /** Close a share of the remaining gap. 1 goes straight there. */
    settle(rate: number) {
      let moving = false;
      for (let i = 0; i < size; i++) {
        const gap = aims[i]! - now[i]!;
        if (gap === 0) continue;
        now[i] = Math.abs(gap) < 0.002 ? aims[i]! : now[i]! + gap * rate;
        moving = true;
      }
      if (moving) texture.needsUpdate = true;
    },
  };
}
