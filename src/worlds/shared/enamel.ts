import {
  BufferAttribute,
  BufferGeometry,
  Color,
  DoubleSide,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  ShaderMaterial,
  Vector2,
  Vector3,
} from 'three';
import type { IUniform, Vector3Tuple } from 'three';

/** Radius and height of a ring's cross-section, for `across` from 0 (inner) to 1 (outer). */
export type Profile = (across: number) => [radius: number, height: number];

/** Longitude runs anticlockwise seen from above, as it does looking down from the ecliptic pole. */
export const onCircle = (degrees: number, radius: number, height = 0): Vector3Tuple => {
  const a = (degrees * Math.PI) / 180;
  return [Math.cos(a) * radius, height, -Math.sin(a) * radius];
};

export function ringPoint(
  from: Profile,
  to: Profile,
  mix: number,
  degrees: number,
  across: number,
) {
  const [r0, h0] = from(across);
  const [r1, h1] = to(across);
  return onCircle(degrees, r0 + (r1 - r0) * mix, h0 + (h1 - h0) * mix);
}

export type Pattern = 'arches' | 'lattice' | 'petals' | 'moulding' | 'tithis';
const patterns: Pattern[] = ['arches', 'lattice', 'petals', 'moulding', 'tithis'];

export interface Lamps {
  sun: IUniform<Vector3>;
  moon: IUniform<Vector3>;
}

export interface EnamelLook {
  pattern: Pattern;
  cells: number;
  around: number;
  up: number;
  mix: IUniform<number>;
  ghost: IUniform<number>;
  time: IUniform<number>;
  lamps: Lamps;
  grounds?: string[];
  blooms?: string[];
  gain?: number;
}

const jewel = {
  grounds: ['#16418c', '#7a1734', '#0f6a50', '#a2361d', '#2c2a72', '#0f6f7a'],
  blooms: ['#f6d9c0', '#f2b632', '#f29a8a', '#f4ead2', '#ef7f5e', '#ffd98a'],
};

function geometry(from: Profile, to: Profile, around: number, up: number) {
  const n = (around + 1) * (up + 1);
  const at = new Float32Array(n * 3);
  const dest = new Float32Array(n * 3);
  const uv = new Float32Array(n * 2);
  const index: number[] = [];
  for (let j = 0; j <= up; j++) {
    for (let i = 0; i <= around; i++) {
      const k = j * (around + 1) + i;
      const degrees = (i / around) * 360;
      at.set(ringPoint(from, to, 0, degrees, j / up), k * 3);
      dest.set(ringPoint(from, to, 1, degrees, j / up), k * 3);
      uv.set([i / around, j / up], k * 2);
      if (j < up && i < around) {
        const above = k + around + 1;
        index.push(k, k + 1, above, k + 1, above + 1, above);
      }
    }
  }
  const result = new BufferGeometry();
  result.setAttribute('position', new BufferAttribute(at, 3));
  result.setAttribute('aTo', new BufferAttribute(dest, 3));
  result.setAttribute('uv', new BufferAttribute(uv, 2));
  result.setIndex(index);
  return result;
}

/** Width of one cell and height of the band, so motifs keep their shape. */
function cellSize(profile: Profile, cells: number) {
  const [r0, h0] = profile(0);
  const [r1, h1] = profile(1);
  return new Vector2((Math.PI * (r0 + r1)) / cells, Math.hypot(r1 - r0, h1 - h0));
}

/** A ring of enamelled cells. It can change shape between two cross-sections. */
export function enamelRing(from: Profile, to: Profile, look: EnamelLook) {
  const colors = (list: string[]) => list.map((c) => new Color(c));
  const material = new ShaderMaterial({
    side: DoubleSide,
    vertexShader,
    fragmentShader,
    defines: { PATTERN: patterns.indexOf(look.pattern) },
    uniforms: {
      uMix: look.mix,
      uGhost: look.ghost,
      uTime: look.time,
      uSun: look.lamps.sun,
      uMoon: look.lamps.moon,
      uCells: { value: look.cells },
      uSizeFrom: { value: cellSize(from, look.cells) },
      uSizeTo: { value: cellSize(to, look.cells) },
      uGrounds: { value: colors(look.grounds ?? jewel.grounds) },
      uBlooms: { value: colors(look.blooms ?? jewel.blooms) },
      uGain: { value: look.gain ?? 1 },
      uActive: { value: -1 },
      uElongation: { value: 0 },
    },
  });
  const mesh = new Mesh(geometry(from, to, look.around, look.up), material);
  mesh.frustumCulled = false;
  return mesh;
}

/** One invisible quad per cell for pointing at. Call `place` once the ring has settled. */
export function cellTargets(from: Profile, to: Profile, cells: number) {
  const material = new MeshBasicMaterial({ visible: false, side: DoubleSide });
  const meshes = Array.from({ length: cells }, () => new Mesh(new PlaneGeometry(1, 1), material));
  // PlaneGeometry lists its corners top left, top right, bottom left, bottom right.
  const corners: [side: number, across: number][] = [
    [1, 1],
    [0, 1],
    [1, 0],
    [0, 0],
  ];
  const place = (mix: number) =>
    meshes.forEach(({ geometry }, i) => {
      const position = geometry.getAttribute('position');
      corners.forEach(([side, across], k) =>
        position.setXYZ(k, ...ringPoint(from, to, mix, ((i + side) / cells) * 360, across)),
      );
      geometry.computeBoundingSphere();
    });
  return { meshes, place };
}

const vertexShader = /* glsl */ `
  attribute vec3 aTo;
  uniform float uMix;
  varying vec2 vUv;
  varying vec3 vWorld;
  void main() {
    vUv = uv;
    vec4 w = modelMatrix * vec4(mix(position, aTo, uMix), 1.0);
    vWorld = w.xyz;
    gl_Position = projectionMatrix * viewMatrix * w;
  }`;

const fragmentShader = /* glsl */ `
  uniform float uMix, uGhost, uTime, uCells, uGain, uActive, uElongation;
  uniform vec2 uSizeFrom, uSizeTo;
  uniform vec3 uSun, uMoon;
  uniform vec3 uGrounds[6], uBlooms[6];
  varying vec2 vUv;
  varying vec3 vWorld;

  const float PI = 3.14159265;
  const vec3 GOLD = vec3(1.0, 0.5, 0.11);

  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),
               mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  vec2 spin(vec2 p, float a) { return mat2(cos(a), -sin(a), sin(a), cos(a)) * p; }

  float px;
  float inside(float d) { return smoothstep(px, -px, d); }
  float line(float d, float w) { return smoothstep(w + px, w - px, abs(d)) * min(1.0, 2.2 * w / px + 0.25); }

  // Petals around a centre. Negative inside.
  float flower(vec2 p, float n, float r, float turn) {
    float a = (atan(p.x, p.y) + turn) * n / PI * 0.5;
    float k = abs(fract(a) - 0.5) * 2.0;
    return length(p) - r * (0.5 + 0.5 * sqrt(max(0.0, 1.0 - k * k)));
  }

  float leaf(vec2 p, vec2 size) {
    p = abs(p);
    return (p.y / size.y + pow(p.x / size.x, 1.6) - 1.0) * min(size.x, size.y) * 0.8;
  }

  // Outline of a cusped arch standing on y = 0. Negative inside.
  float arch(vec2 p, float halfWide, float spring) {
    vec2 q = p - vec2(0.0, spring);
    if (q.y < 0.0) return max(abs(p.x) - halfWide, -p.y);
    float a = atan(q.x, q.y);
    float point = 0.36 * exp(-abs(a) * 3.4);
    float cusps = 0.075 * abs(cos(a * 3.5));
    return length(q) - halfWide * (0.93 + point + cusps);
  }

  void main() {
    vec2 size = mix(uSizeFrom, uSizeTo, uMix);
    float along = vUv.x * uCells;
    float cell = min(floor(along), uCells - 1.0);
    vec2 p = vec2((along - cell - 0.5) * size.x, vUv.y * size.y);
    px = max(fwidth(vUv.y) * size.y, 1e-4);
    vec2 border = vec2(size.x * 0.5 - abs(p.x), min(p.y, size.y - p.y));
    float edge = min(border.x, border.y);
    float chosen = step(abs(cell - uActive), 0.5);

    vec3 ground = uGrounds[int(mod(cell, 6.0))];
    vec3 bloom = uBlooms[int(mod(cell * 5.0 + 1.0, 6.0))];
    vec3 col = ground;
    vec3 light = vec3(0.0);
    float gold = 0.0;

    #if PATTERN == 0
      float w = min(size.x, size.y * 0.72);
      float wide = size.x * 0.5 - w * 0.13;
      float foot = w * 0.1;
      vec2 a = p - vec2(0.0, foot);
      float spring = size.y - foot * 1.6 - wide * 1.45;
      float d = arch(a, wide, spring);
      float within = inside(d);
      vec2 heart = vec2(0.0, spring * 0.98);
      float glow = exp(-dot(a - heart, a - heart) / (wide * wide) * 1.1);
      vec3 spandrel = uGrounds[int(mod(cell + 2.0, 6.0))] * 0.5;
      col = mix(spandrel, ground * (0.42 + 1.05 * glow), within);

      // A flowering plant in each niche, the kind Mughal tile and album borders use.
      float sway = sin(a.y / wide * 2.2) * wide * 0.05;
      vec2 s = vec2(a.x - sway, a.y);
      float stem = line(s.x, w * 0.012) * step(0.0, a.y) * step(a.y, heart.y);
      float leaves = 1e3;
      for (int i = 0; i < 4; i++) {
        float y = heart.y * (0.1 + 0.17 * float(i));
        float reach = wide * (0.44 - 0.06 * float(i));
        vec2 q = vec2(abs(s.x), s.y - y);
        q = spin(q - vec2(reach * 0.62, reach * 0.42), 0.62);
        leaves = min(leaves, leaf(q, vec2(reach * 0.62, reach * 0.24)));
      }
      vec3 green = mix(vec3(0.05, 0.3, 0.16), vec3(0.3, 0.62, 0.25), clamp(a.y / heart.y, 0.0, 1.0));
      col = mix(col, green, max(stem, inside(leaves)) * within);
      gold = max(gold, line(leaves, w * 0.006) * within * 0.7);

      float petals = 6.0 + mod(cell * 5.0, 5.0);
      vec2 b = a - heart;
      float outer = flower(b, petals, wide * 0.58, 0.0);
      float inner = flower(b, petals, wide * 0.36, PI / petals);
      col = mix(col, bloom * (0.5 + 0.75 * length(b) / wide), inside(outer) * within);
      col = mix(col, mix(ground, bloom, 0.35) * 1.1, inside(inner) * within);
      gold = max(gold, max(line(outer, w * 0.009), line(inner, w * 0.007)) * within);
      gold = max(gold, inside(length(b) - wide * 0.13));

      vec2 c = vec2(size.x * 0.5 - abs(p.x), size.y - p.y) - w * 0.14;
      gold = max(gold, 0.85 * inside(flower(c, 5.0, w * 0.075, 0.4)) * (1.0 - within));
      gold = max(gold, max(line(d, w * 0.017), line(d - w * 0.055, w * 0.007)));
      gold = max(gold, max(line(edge, w * 0.026), line(edge - w * 0.05, w * 0.007)));
      light += chosen * within * (ground * 0.95 + bloom * 0.12) * (0.35 + glow);
    #elif PATTERN == 1
      float scale = size.y;
      float ruler = scale * 0.16;
      float body = p.y - ruler;
      float tall = size.y - ruler;
      col = ground * 0.5;
      // Eight-pointed stars and crosses, the commonest screen pattern there is.
      float columns = max(1.0, floor(size.x / (tall * 0.5) + 0.5));
      vec2 g = vec2((p.x / size.x + 0.5) * columns, body / tall * 2.0);
      vec2 q = (fract(g) - 0.5) * tall * 0.5;
      vec2 o = abs(q);
      float star = min(max(o.x, o.y), (o.x + o.y) * 0.7071) - tall * 0.165;
      float on = step(0.0, body);
      float starIn = inside(star) * on;
      col = mix(col, ground * 1.25, starIn);
      col = mix(col, bloom * 0.9, inside(flower(q, 8.0, tall * 0.1, 0.0)) * on);
      gold = max(gold, line(star, tall * 0.012) * on);
      gold = max(gold, inside(length(q) - tall * 0.024) * on);
      // Thirty degrees to a cell, ruled one by one.
      float degree = (p.x / size.x + 0.5) * 30.0;
      float near = floor(degree + 0.5);
      float notch = mod(near, 10.0) < 0.5 ? 0.92 : mod(near, 5.0) < 0.5 ? 0.66 : 0.4;
      float tick = line((degree - near) / 30.0 * size.x, 0.005);
      float strip = 1.0 - on;
      col = mix(col, vec3(0.62, 0.53, 0.4), strip * 0.8);
      float cut = tick * strip * step(p.y, ruler * notch);
      col *= 1.0 - 0.85 * cut;
      gold = max(gold, max(line(edge, scale * 0.02), line(body, scale * 0.012)));
      light += chosen * on * ground * (1.0 + starIn);
    #elif PATTERN == 2
      float v = vUv.y;
      float k = abs(p.x) / (size.x * 0.5);
      float back = v - (0.95 - 0.3 * pow(1.0 - k, 1.7));
      float front = v - (0.52 + 0.4 * sqrt(max(0.0, 1.0 - k * k)));
      col = mix(uGrounds[4] * 0.35, uGrounds[1] * 0.75, inside(back));
      col = mix(col, mix(uGrounds[1], uBlooms[0], smoothstep(0.3, 0.95, v)) * 0.8, inside(front));
      col = mix(col, uGrounds[2] * 0.7, inside(v - 0.3));
      gold = max(line(back, 0.008), line(front, 0.011));
      gold = max(gold, line(p.x, 0.005) * step(0.36, v) * step(v, 0.72));
      gold = max(gold, line(v - 0.3, 0.014));
      gold = max(gold, line(v - 0.985, 0.014));
    #elif PATTERN == 3
      float across = vUv.y * 2.0 - 1.0;
      float bead = length(vec2(p.x, (vUv.y - 0.5) * size.y)) - size.y * 0.3;
      col = GOLD * 0.2;
      gold = max(0.45, smoothstep(0.55, 0.8, abs(across)));
      col = mix(col, bloom * 0.8, inside(bead));
      gold *= 1.0 - inside(bead) * 0.8;
      light += inside(bead + size.y * 0.16) * bloom * 0.35;
    #else
      float turn = vUv.x * 360.0;
      float bright = step(cell, 14.5);
      float sweep = 0.5 * sin(vUv.y * 7.0 + uTime * 1.4) + 0.3 * sin(vUv.y * 13.0 - uTime);
      float level = uElongation + sweep * min(1.0, uElongation * 0.5) * (1.0 - uGhost);
      float full = smoothstep(0.2, -0.2, turn - level);
      vec2 mid = vec2(p.x, p.y - size.y * 0.5);
      vec2 reach = vec2(size.x * 0.5, size.y * 0.5) - 0.035;
      vec2 e = abs(mid) - reach + 0.1;
      float cup = length(max(e, 0.0)) + min(max(e.x, e.y), 0.0) - 0.1;
      float within = inside(cup);
      vec3 liquid = mix(vec3(0.08, 0.2, 0.95), vec3(1.0, 0.31, 0.0), bright);
      float depth = noise(vec2(turn * 0.35 - uTime * 0.2, vUv.y * 5.0 + uTime * 0.15));
      vec3 empty = mix(vec3(0.012, 0.018, 0.06), vec3(0.03, 0.05, 0.14), vUv.y);
      col = empty;
      light += within * full * liquid * (0.22 + 0.75 * depth * depth + 0.35 * vUv.y);
      light += within * smoothstep(1.1, 0.0, abs(turn - level)) * step(0.01, uElongation) * liquid * 1.8 * (1.0 - uGhost);

      // Each cell carries the Moon as it looks from Earth halfway through that tithi.
      float r = min(size.x, size.y) * 0.3;
      vec2 m = mid / r;
      float rr = dot(m, m);
      float disc = inside((sqrt(rr) - 1.0) * r);
      float phase = (cell + 0.5) * 12.0 * PI / 180.0;
      vec3 ball = vec3(m, sqrt(max(0.0, 1.0 - rr)));
      float lit = smoothstep(-0.03, 0.09, dot(ball, vec3(-sin(phase), 0.0, -cos(phase))));
      float mare = noise(m * 2.3 + 4.0) * 0.35 + 0.72;
      vec3 face = mix(vec3(0.02, 0.025, 0.05), vec3(0.95, 0.92, 0.82) * mix(mare, 0.8, uGhost), lit);
      light = mix(light, face * (0.42 + 0.4 * full), disc);
      col = mix(col, vec3(0.0), disc);
      gold = max(line(cup, 0.012), line((sqrt(rr) - 1.12) * r, 0.006)) * (0.5 + 0.7 * full);
    #endif

    vec3 n = normalize(cross(dFdx(vWorld), dFdy(vWorld)));
    vec3 view = normalize(cameraPosition - vWorld);
    n *= sign(dot(n, view));
    // A wall seen from behind is cut away, so the near side never hides what stands inside.
    #if PATTERN == 0
      if (dot(n, vec3(-vWorld.x, length(vWorld.xz), -vWorld.z)) < 0.0) discard;
    #endif
    float grain = noise(p * 46.0 / max(size.y, 0.4) + cell * 7.0);
    vec3 bump = normalize(n + (vec3(grain, noise(p * 31.0 + 5.0), noise(p * 27.0)) - 0.5) * 0.16);

    vec3 toSun = uSun - vWorld, toMoon = uMoon - vWorld;
    float sunFall = 1.0 / (1.0 + dot(toSun, toSun) * 0.1);
    float moonFall = 1.0 / (1.0 + dot(toMoon, toMoon) * 0.2);
    vec3 warm = vec3(1.0, 0.76, 0.48) * (0.3 + 0.7 * max(0.0, dot(bump, normalize(toSun)))) * sunFall * 3.0;
    vec3 cool = vec3(0.7, 0.82, 1.0) * (0.35 + 0.65 * max(0.0, dot(bump, normalize(toMoon)))) * moonFall * 1.7;
    vec3 sky = vec3(0.5, 0.58, 0.95) * (0.24 + 0.14 * bump.y);
    float gloss = pow(max(0.0, dot(reflect(-normalize(toSun), bump), view)), 38.0) * sunFall * 1.5;
    gloss += pow(max(0.0, dot(reflect(-normalize(toMoon), bump), view)), 46.0) * moonFall * 0.8;

    #if PATTERN == 4
      gloss *= 0.15;
    #endif

    col *= 0.88 + 0.24 * grain;
    vec3 shaded = col * (warm + cool + sky) * uGain + light;
    // Raised metal catches light on one side of each line and drops into shade on the other.
    float bevel = clamp((dFdx(gold) - dFdy(gold)) * 1.4, -0.7, 1.4);
    float worn = 0.62 + 0.76 * noise(p * 7.0 + cell * 3.1);
    vec3 metal = GOLD * ((warm + cool) * 0.7 + sky * 0.5 + 0.08) * worn * (1.0 + bevel);
    metal += vec3(1.0, 0.72, 0.36) * (gloss * 1.8 + max(0.0, bevel) * 0.12);
    shaded = mix(shaded, metal * mix(1.0, uGain, 0.6), clamp(gold, 0.0, 1.0));
    shaded += vec3(1.0, 0.9, 0.75) * gloss * 0.35;

    // Bare view: only the divisions, and whatever has been calculated.
    float ruled = line(border.x, 0.006);
    #if PATTERN == 0 || PATTERN == 1
      ruled = max(ruled, line(border.y, 0.008));
      vec3 bare = mix(vec3(0.012, 0.014, 0.024) + chosen * vec3(0.09, 0.062, 0.026), vec3(1.0, 0.82, 0.5) * 0.75, ruled);
      #if PATTERN == 1
        bare = mix(bare, vec3(1.0, 0.82, 0.5) * 0.7, tick * strip * step(p.y, ruler * notch));
      #endif
    #elif PATTERN == 4
      vec3 bare = mix(vec3(0.012, 0.014, 0.024) + full * vec3(0.3, 0.26, 0.2), vec3(1.0, 0.82, 0.5) * 0.75, max(ruled, line(border.y, 0.008)));
      bare = mix(bare, face * 0.8, disc);
    #else
      vec3 bare = vec3(0.012, 0.014, 0.024);
    #endif
    gl_FragColor = vec4(mix(shaded, bare, uGhost), 1.0);
  }`;
