import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  DoubleSide,
  LineSegments,
  Mesh,
  ShaderMaterial,
} from 'three';
import type { IUniform, Vector3Tuple } from 'three';

export interface StrandPoint {
  at: Vector3Tuple;
  /** Where the point goes as `mix` runs from 0 to 1. Stays put if left out. */
  to?: Vector3Tuple;
  /** Position along the strand's own clock, compared with `until`. */
  t?: number;
  /** 0 takes the cool colour, 1 the warm one. */
  heat?: number;
}

export interface StrandLook {
  cool: string;
  warm?: string;
  width?: number;
  strength?: number;
  /** Brightness of the part that lies beyond `until`. */
  ahead?: number;
  mix?: IUniform<number>;
  until?: IUniform<number>;
}

export interface StrandUniforms {
  [name: string]: IUniform;
  uCool: IUniform<Color>;
  uWarm: IUniform<Color>;
  uWidth: IUniform<number>;
  uStrength: IUniform<number>;
  uAhead: IUniform<number>;
  uMix: IUniform<number>;
  uUntil: IUniform<number>;
}

const vertexShader = /* glsl */ `
  attribute vec3 aTo, aNext, aNextTo;
  attribute vec3 aData;
  uniform float uMix, uWidth;
  varying float vSide, vT, vHeat;
  void main() {
    vSide = aData.x;
    vT = aData.y;
    vHeat = aData.z;
    vec4 here = modelViewMatrix * vec4(mix(position, aTo, uMix), 1.0);
    vec4 next = modelViewMatrix * vec4(mix(aNext, aNextTo, uMix), 1.0);
    vec3 across = cross(next.xyz - here.xyz, here.xyz);
    float size = length(across);
    if (size > 1e-9) here.xyz += across / size * vSide * max(uWidth, -here.z * 0.0022);
    gl_Position = projectionMatrix * here;
  }`;

const fragmentShader = /* glsl */ `
  uniform vec3 uCool, uWarm;
  uniform float uStrength, uUntil, uAhead;
  varying float vSide, vT, vHeat;
  void main() {
    float d = abs(vSide);
    float glow = smoothstep(0.34, 0.12, d) + 0.32 * (1.0 - d) * (1.0 - d);
    float shown = vT <= uUntil ? 1.0 : uAhead;
    gl_FragColor = vec4(mix(uCool, uWarm, vHeat) * glow * shown * uStrength, 1.0);
  }`;

function material(look: StrandLook) {
  const uniforms: StrandUniforms = {
    uCool: { value: new Color(look.cool) },
    uWarm: { value: new Color(look.warm ?? look.cool) },
    uWidth: { value: look.width ?? 0.03 },
    uStrength: { value: look.strength ?? 1 },
    uAhead: { value: look.ahead ?? 0 },
    uMix: look.mix ?? { value: 0 },
    uUntil: look.until ?? { value: Infinity },
  };
  // Infinity isn't a safe uniform on every driver.
  if (uniforms.uUntil.value === Infinity) uniforms.uUntil.value = 1e9;
  return new ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    side: DoubleSide,
  });
}

function fill(points: StrandPoint[], sides: number[], nextOf: (i: number) => [number, number]) {
  const n = points.length * sides.length;
  const buffers = Array.from({ length: 5 }, () => new Float32Array(n * 3));
  const [at, to, next, nextTo, data] = buffers as [
    Float32Array,
    Float32Array,
    Float32Array,
    Float32Array,
    Float32Array,
  ];
  points.forEach((p, i) => {
    const [a, b] = nextOf(i);
    const step = (pick: (q: StrandPoint) => Vector3Tuple) =>
      pick(p).map((x, k) => x + pick(points[b]!)[k]! - pick(points[a]!)[k]!);
    sides.forEach((side, s) => {
      const o = (i * sides.length + s) * 3;
      at.set(p.at, o);
      to.set(p.to ?? p.at, o);
      next.set(
        step((q) => q.at),
        o,
      );
      nextTo.set(
        step((q) => q.to ?? q.at),
        o,
      );
      data.set([side, p.t ?? 0, p.heat ?? 0], o);
    });
  });
  const geometry = new BufferGeometry();
  ['position', 'aTo', 'aNext', 'aNextTo', 'aData'].forEach((name, i) =>
    geometry.setAttribute(name, new BufferAttribute(buffers[i]!, 3)),
  );
  return geometry;
}

function ribbonGeometry(points: StrandPoint[]) {
  const last = points.length - 1;
  return fill(points, [-1, 1], (i) => [Math.max(0, i - 1), Math.min(last, i + 1)]);
}

/** A glowing ribbon through `points` that always faces the camera. */
export function strand(points: StrandPoint[], look: StrandLook) {
  const geometry = ribbonGeometry(points);
  const index: number[] = [];
  for (let i = 0; i < points.length - 1; i++) {
    const k = i * 2;
    index.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
  }
  geometry.setIndex(index);
  const mesh = new Mesh(geometry, material(look));
  mesh.frustumCulled = false;
  return mesh;
}

/** Many hairlines in one draw call. `points` holds the two ends of each line in turn. */
export function hairlines(points: StrandPoint[], look: StrandLook) {
  const lines = new LineSegments(
    fill(points, [0], (i) => [i, i]),
    material(look),
  );
  lines.frustumCulled = false;
  return lines;
}

/** Move an existing ribbon. It must keep the same number of points. */
export function reshape(ribbon: Mesh<BufferGeometry, ShaderMaterial>, points: StrandPoint[]) {
  const index = ribbon.geometry.getIndex();
  ribbon.geometry.dispose();
  ribbon.geometry = ribbonGeometry(points);
  ribbon.geometry.setIndex(index);
}

export const uniformsOf = (object: { material: ShaderMaterial }) =>
  object.material.uniforms as StrandUniforms;
