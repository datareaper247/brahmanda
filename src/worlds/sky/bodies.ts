import { Color, Mesh, PlaneGeometry, ShaderMaterial, SphereGeometry, Vector3 } from 'three';
import type { IUniform } from 'three';

const noise = /* glsl */ `
  float hash(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
  float noise(vec3 p) {
    vec3 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
      mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y),
      f.z);
  }
  float fbm(vec3 p) {
    float a = 0.5, s = 0.0;
    for (int i = 0; i < 4; i++) { s += a * noise(p); p = p * 2.1 + 3.7; a *= 0.5; }
    return s;
  }`;

export interface GlobeLook {
  high: string;
  low: string;
  /** Noise frequency, how sharply the two colours part, and how deep the craters are. */
  grain: number;
  contrast: number;
  craters?: number;
  gain?: number;
  /** Fill on the night side, and the colour of the rim. */
  shade: string;
  ghost: IUniform<number>;
}

/** A painted ball lit from one direction, so its phase is always the true one. */
export function globe(radius: number, look: GlobeLook) {
  const toSun = { value: new Vector3(1, 0, 0) };
  const mesh = new Mesh(
    new SphereGeometry(radius, 64, 40),
    new ShaderMaterial({
      uniforms: {
        uToSun: toSun,
        uHigh: { value: new Color(look.high) },
        uLow: { value: new Color(look.low) },
        uShade: { value: new Color(look.shade) },
        uGrain: { value: look.grain },
        uContrast: { value: look.contrast },
        uCraters: { value: look.craters ?? 0 },
        uGain: { value: look.gain ?? 1 },
        uGhost: look.ghost,
      },
      vertexShader: /* glsl */ `
        varying vec3 vLocal, vNormalW, vWorld;
        void main() {
          vLocal = normalize(position);
          vNormalW = normalize(mat3(modelMatrix) * normal);
          vec4 w = modelMatrix * vec4(position, 1.0);
          vWorld = w.xyz;
          gl_Position = projectionMatrix * viewMatrix * w;
        }`,
      fragmentShader: /* glsl */ `
        uniform vec3 uToSun, uHigh, uLow, uShade;
        uniform float uGrain, uContrast, uCraters, uGain, uGhost;
        varying vec3 vLocal, vNormalW, vWorld;
        ${noise}
        // Height and rim brightness of the nearest crater in a jittered grid.
        float craters(vec3 p) {
          vec3 cell = floor(p);
          float h = 0.0;
          for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) {
            vec3 c = cell + vec3(x, y, z);
            float size = 0.16 + 0.3 * hash(c + 9.1);
            vec3 q = c + 0.5 + 0.5 * (vec3(hash(c), hash(c + 3.3), hash(c + 5.7)) - 0.5);
            float d = length(p - q) / size;
            h += smoothstep(1.25, 1.0, d) * smoothstep(0.72, 1.0, d) - 0.45 * smoothstep(1.0, 0.5, d);
          }
          return h;
        }
        void main() {
          vec3 n = normalize(vNormalW);
          vec3 view = normalize(cameraPosition - vWorld);
          float field = fbm(vLocal * uGrain + 11.0);
          float fine = fbm(vLocal * uGrain * 5.0);
          float land = smoothstep(0.47 - uContrast, 0.47 + uContrast, field + (fine - 0.47) * 0.35);
          vec3 col = mix(uLow, uHigh, land) * (0.78 + 0.5 * fine);
          float pits = uCraters > 0.0 ? craters(vLocal * 4.5) * 0.6 + craters(vLocal * 9.0) * 0.4 : 0.0;
          col *= 1.0 + uCraters * pits;
          float facing = dot(n, uToSun);
          float day = smoothstep(-0.03, 0.22, facing + pits * uCraters * 0.12) * (0.72 + 0.28 * max(facing, 0.0));
          float rim = pow(1.0 - max(dot(n, view), 0.0), 3.0);
          vec3 painted = col * (day * uGain + uShade * 0.3) + uShade * rim * (0.35 + 0.9 * day);
          vec3 bare = mix(vec3(0.03), vec3(0.55), smoothstep(-0.01, 0.01, facing));
          bare += rim * 0.35;
          gl_FragColor = vec4(mix(painted, bare, uGhost), 1.0);
        }`,
    }),
  );
  return { mesh, toSun: toSun.value };
}

/** The Sun as a painter would set it down: a disc inside a ring of straight and curling flames. */
export function paintedSun(size: number, time: IUniform<number>, ghost: IUniform<number>) {
  return new Mesh(
    new PlaneGeometry(size, size),
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      premultipliedAlpha: true,
      uniforms: { uTime: time, uGhost: ghost },
      vertexShader: /* glsl */ `
        varying vec2 vP;
        void main() {
          vP = uv * 2.0 - 1.0;
          vec4 centre = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
          centre.xy += position.xy;
          gl_Position = projectionMatrix * centre;
        }`,
      fragmentShader: /* glsl */ `
        uniform float uTime, uGhost;
        varying vec2 vP;
        const float TAU = 6.2831853;
        void main() {
          float r = length(vP);
          float a = atan(vP.y, vP.x) + uTime * 0.03;
          float turn = a / TAU * 16.0;
          float k = mod(floor(turn), 2.0);
          float curl = k * 0.22 * sin((r - 0.3) * 22.0 - uTime * 0.9) * smoothstep(0.3, 0.6, r);
          float across = abs(fract(turn) - 0.5 + curl) * 2.0;
          float reach = mix(0.74, 0.63, k);
          float taper = clamp((reach - r) / (reach - 0.3), 0.0, 1.0);
          float px = fwidth(r) * 1.5;
          float flame = smoothstep(0.0, 0.16, taper * 0.92 - across) * step(0.3, r);
          float disc = smoothstep(0.31 + px, 0.31 - px, r);
          float ring = smoothstep(px, 0.0, abs(r - 0.265) - 0.004);
          vec3 col = mix(vec3(0.82, 0.15, 0.03), vec3(0.95, 0.4, 0.05), smoothstep(0.74, 0.34, r)) * flame;
          col = mix(col, mix(vec3(1.35, 0.72, 0.14), vec3(1.05, 0.38, 0.04), r / 0.31), disc);
          col = mix(col, vec3(0.75, 0.2, 0.04), max(disc * ring, smoothstep(px, 0.0, abs(r - 0.31) - 0.006)));
          float halo = max(0.0, 1.0 - r);
          col += vec3(1.0, 0.45, 0.12) * halo * halo * 0.1 * (1.0 - max(disc, flame));
          vec3 bare = vec3(1.0, 0.8, 0.45) * smoothstep(px, 0.0, abs(r - 0.3) - 0.012);
          gl_FragColor = vec4(mix(col, bare, uGhost), max(disc, flame) * (1.0 - uGhost));
        }`,
    }),
  );
}
