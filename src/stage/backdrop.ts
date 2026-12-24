import {
  AdditiveBlending,
  BackSide,
  BufferAttribute,
  BufferGeometry,
  Color,
  Group,
  Mesh,
  Points,
  ShaderMaterial,
  SphereGeometry,
} from 'three';
import { seeded } from './random';

/** Night sky behind every world: a faint band of dust and a few thousand stars. */
export function createBackdrop(detail: number) {
  const group = new Group();
  const time = { value: 0 };

  const dust = new Mesh(
    new SphereGeometry(900, 32, 24),
    new ShaderMaterial({
      side: BackSide,
      depthWrite: false,
      uniforms: {
        uLow: { value: new Color('#07070d') },
        uHigh: { value: new Color('#141a3a') },
        uWarm: { value: new Color('#3a1a2c') },
      },
      vertexShader: /* glsl */ `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: /* glsl */ `
        uniform vec3 uLow, uHigh, uWarm;
        varying vec3 vDir;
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
          for (int i = 0; i < 5; i++) { s += a * noise(p); p = p * 2.03 + 7.1; a *= 0.5; }
          return s;
        }
        void main() {
          vec3 d = normalize(vDir);
          float tilt = dot(d, normalize(vec3(0.35, 0.82, -0.45)));
          float band = exp(-tilt * tilt * 9.0);
          float cloud = smoothstep(0.32, 0.82, fbm(d * 3.2));
          vec3 col = mix(uLow, uHigh, band * (0.35 + cloud));
          col += uWarm * band * cloud * cloud * 0.7;
          col += (hash(d * 913.0) - 0.5) / 255.0;
          gl_FragColor = vec4(col, 1.0);
        }`,
    }),
  );
  group.add(dust);

  const count = Math.round(5200 * detail);
  const random = seeded(29);
  const position = new Float32Array(count * 3);
  const look = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const z = random() * 2 - 1;
    const a = random() * Math.PI * 2;
    const r = Math.sqrt(1 - z * z);
    position.set([r * Math.cos(a) * 700, z * 700, r * Math.sin(a) * 700], i * 3);
    // size, warmth, twinkle phase. Magnitudes follow a steep curve: few bright, many faint.
    look.set([1.1 + 4.2 * Math.pow(random(), 9), random(), random() * 6.28], i * 3);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(position, 3));
  geometry.setAttribute('look', new BufferAttribute(look, 3));
  const stars = new Points(
    geometry,
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      uniforms: { uTime: time, uRatio: { value: Math.min(2, devicePixelRatio) } },
      vertexShader: /* glsl */ `
        attribute vec3 look;
        uniform float uTime, uRatio;
        varying float vWarm, vLight;
        void main() {
          vWarm = look.y;
          vLight = 0.55 + 0.45 * sin(uTime * (0.4 + look.y) + look.z);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = (look.x + 0.8) * uRatio;
        }`,
      fragmentShader: /* glsl */ `
        varying float vWarm, vLight;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          float a = smoothstep(0.5, 0.0, d);
          vec3 col = mix(vec3(0.72, 0.82, 1.0), vec3(1.0, 0.84, 0.66), vWarm);
          gl_FragColor = vec4(col * a * vLight * 1.5, a);
        }`,
    }),
  );
  group.add(stars);

  return {
    group,
    update(elapsed: number) {
      time.value = elapsed;
      group.rotation.y = elapsed * 0.002;
    },
  };
}
