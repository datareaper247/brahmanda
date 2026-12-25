import { readGlyph } from '../shared/glyphs';

const common = /* glsl */ `
  const vec3 GOLD = vec3(1.0, 0.56, 0.16);
  const vec3 HEAVY = vec3(0.62, 0.035, 0.07);
  const vec3 LIGHT = vec3(0.92, 0.7, 0.4);
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),
               mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  float line(float d, float w) {
    float px = fwidth(d) + 1e-5;
    return smoothstep(w + px, w - px, abs(d)) * min(1.0, 2.2 * w / px + 0.25);
  }
  float inside(float d) {
    float px = fwidth(d) + 1e-5;
    return smoothstep(px, -px, d);
  }`;

export const petalVertex = /* glsl */ `
  attribute vec4 span; // middle and half angle, inner and outer ring
  attribute float heavy;
  uniform float uTurn, uOpen, uRings, uInner, uOuter;
  varying vec2 vP, vSize;
  varying float vHeavy, vAngle, vRing, vSeed;
  varying vec3 vWorld, vNormal2;

  // Broad for most of its length, then drawn in to a soft point. One that goes most of
  // the way round the wheel keeps its width, or it would fold over itself.
  float profile(float v) {
    float t = clamp((v - 0.42) / 0.58, 0.0, 1.0);
    return mix(pow(1.0 - pow(t, 2.1), 0.72), 1.0, smoothstep(0.8, 2.6, span.y));
  }

  vec3 shape(float u, float v, float k) {
    float unit = (uOuter - uInner) / uRings;
    float from = uInner + span.z * unit - unit * 0.14;
    float to = uInner + span.w * unit + min(unit, 1.0) * 0.3;
    float r = from + (to - from) * v * k;
    float a = span.x + u * span.y * profile(v) + uTurn;
    float wide = min(span.y * r, unit);
    float y = 0.62 * (1.0 - pow(r / uOuter, 1.5)) - 0.012 * span.w * 8.0 / uRings;
    y += 0.16 * min(unit, 1.0) * v * v + 0.11 * wide * (1.0 - u * u);
    return vec3(sin(a) * r, y, cos(a) * r);
  }

  void main() {
    // Each ring opens after the one inside it.
    float k = clamp(uOpen * (uRings * 0.5 + 1.0) - span.z * 0.5, 0.0, 1.0);
    k = 1.0 - (1.0 - k) * (1.0 - k);
    // Rows of points crowd towards the tip, where the outline turns.
    float u = position.x * 2.0, v = sin((position.y + 0.5) * 1.5707963);
    vec3 p = shape(u, v, k);
    vec3 du = shape(u + 0.02, v, k) - p;
    vec3 dv = shape(u, v + 0.02, k) - p;
    vNormal2 = normalize(cross(dv, du) * 1e4 + vec3(0.0, 1e-3, 0.0));
    float unit = (uOuter - uInner) / uRings;
    float r = uInner + mix(span.z, span.w, v) * unit;
    vSize = vec2(span.y * profile(v) * r, (span.w - span.z) * unit);
    vP = vec2(u, v);
    vAngle = span.x + u * span.y * profile(v);
    vHeavy = heavy;
    vRing = span.z;
    vSeed = fract(span.x * 7.31 + span.z * 0.37);
    vWorld = p;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
    if (k <= 0.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  }`;

export const petalFragment = /* glsl */ `
  uniform float uGhost, uTurn, uRow, uHalfRow, uGlow;
  varying vec2 vP, vSize;
  varying float vHeavy, vAngle, vRing, vSeed;
  varying vec3 vWorld, vNormal2;
  ${common}
  ${readGlyph}

  void main() {
    vec3 n = normalize(vNormal2);
    vec3 view = normalize(cameraPosition - vWorld);
    n *= sign(dot(n, view));
    float edge = (1.0 - abs(vP.x)) * vSize.x;
    float tip = (1.0 - vP.y) * vSize.y;
    float rim = min(edge, tip);
    float wide = min(vSize.x, 0.4);

    float veins = 0.5 + 0.5 * sin(vP.x * vSize.x * 60.0 + sin(vP.y * 9.0) * 0.7);
    float grain = noise(vWorld.xz * 26.0 + vSeed * 30.0);
    float wash = smoothstep(-0.1, 0.95, vP.y);
    vec3 heavyCol = mix(HEAVY * 0.28, mix(HEAVY, vec3(0.86, 0.13, 0.05), mod(vRing, 2.0) * 0.75), wash);
    vec3 lightCol = mix(vec3(0.5, 0.13, 0.06), LIGHT, smoothstep(0.05, 0.75, vP.y + 0.16 * abs(vP.x)));
    vec3 col = mix(lightCol, heavyCol, vHeavy);
    col *= (0.86 + 0.2 * grain) * (0.9 + 0.14 * veins);

    float outline = line(rim - wide * 0.09, max(0.012, wide * 0.075));
    float inner = line(rim - wide * 0.3, 0.008) * step(0.13, vSize.x);

    // The signs for guru and laghu, on petals broad enough to carry them.
    float room = min(vSize.x * 1.7, vSize.y * 1.05);
    vec2 at = vec2(vP.x * vSize.x, (0.52 - vP.y) * vSize.y) / max(room, 0.01);
    float sign_ = smoothstep(0.35, 0.6, glyph(1.0 - vHeavy, at).r) * smoothstep(0.15, 0.24, vSize.x);

    vec3 toHeart = vec3(0.0, 3.2, 2.6) - vWorld;
    float fall = 1.0 / (1.0 + dot(toHeart, toHeart) * 0.028);
    float warm = 0.25 + 0.75 * max(0.0, dot(n, normalize(toHeart)));
    vec3 toFront = vec3(0.0, 1.5, 9.4) - vWorld;
    float front = max(0.0, dot(n, normalize(toFront))) / (1.0 + dot(toFront, toFront) * 0.16);
    vec3 light = vec3(1.3, 0.92, 0.62) * (warm * fall * 0.72 + front * 0.3);
    light += vec3(0.26, 0.34, 0.66) * (0.12 + 0.2 * n.y);
    float gloss = pow(max(0.0, dot(reflect(-normalize(toHeart), n), view)), 26.0) * fall;

    vec3 metal = GOLD * (0.55 + 0.5 * grain) * (light + gloss * 1.6);
    vec3 lit = col * light;
    lit *= 0.45 + 0.55 * smoothstep(0.0, 0.32, vP.y);
    lit = mix(lit, metal, max(outline, inner * 0.7));
    lit = mix(lit, mix(vec3(0.36, 0.05, 0.03), vec3(1.0, 0.78, 0.45), vHeavy) * light, sign_ * 0.9);
    lit += vec3(1.0, 0.75, 0.5) * gloss * 0.22;

    // The row being read runs down the wheel as a line of light.
    float off = abs(mod(vAngle - uRow + 3.14159265, 6.2831853) - 3.14159265);
    float r = length(vWorld.xz);
    float here = 1.0 - smoothstep(uHalfRow, uHalfRow + 0.018 / r + fwidth(off), off);
    float near = exp(-max(0.0, off - uHalfRow) * r * 5.0) * 0.22;
    lit *= 1.0 + (mix(0.2, 0.75, vHeavy) * here + 0.6 * near) * uGlow;
    lit += mix(vec3(0.16, 0.09, 0.02), vec3(0.3, 0.03, 0.01), vHeavy) * here * uGlow;

    float ruled = line(rim - 0.012, 0.007);
    vec3 bare = mix(vec3(0.02, 0.022, 0.035), vec3(0.1, 0.075, 0.05), vHeavy);
    bare = mix(bare, vec3(0.85, 0.68, 0.42), ruled * 0.6);
    bare += vec3(0.5, 0.36, 0.18) * here * uGlow * (0.4 + 0.6 * vHeavy);
    bare = mix(bare, vec3(1.0, 0.88, 0.66), sign_ * 0.8);
    gl_FragColor = vec4(mix(lit, bare, uGhost), 1.0);
  }`;

export const cellVertex = /* glsl */ `
  attribute vec4 cell; // length, light syllables, numeral, index
  attribute vec2 lit;
  uniform float uN, uLitMix, uBase, uPulse, uPulseGlow;
  uniform vec3 uCell;
  varying vec2 vUv2;
  varying vec3 vWorld, vNormal2;
  varying float vLit, vShare, vNumeral, vPulse, vFront;
  void main() {
    float k = clamp(uN - cell.x + 1.0, 0.0, 1.0);
    vec3 at = vec3((cell.y - cell.x * 0.5) * uCell.x, uBase + (uN - cell.x + 0.5 * k) * uCell.y, 0.0);
    vPulse = step(abs(cell.w - uPulse), 0.5) * uPulseGlow;
    vLit = mix(lit.x, lit.y, uLitMix);
    at += position * uCell * vec3(0.955, 0.955 * k, 1.0);
    at.z += 0.12 * vLit + 0.12 * vPulse;
    vUv2 = uv;
    vShare = cell.x > 0.0 ? cell.y / cell.x : 0.5;
    vNumeral = cell.z;
    vFront = abs(normal.z);
    vNormal2 = normal;
    vWorld = at;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(at, 1.0);
    if (k <= 0.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  }`;

export const cellFragment = /* glsl */ `
  uniform float uGhost, uTime;
  varying vec2 vUv2;
  varying vec3 vWorld, vNormal2;
  varying float vLit, vShare, vNumeral, vPulse, vFront;
  ${common}
  ${readGlyph}

  float arch(vec2 p, float w, float spring) {
    vec2 q = p - vec2(0.0, spring);
    if (q.y < 0.0) return max(abs(p.x) - w, -p.y - 0.4);
    float a = atan(q.x, q.y);
    return length(q) - w * (0.93 + 0.3 * exp(-abs(a) * 3.4) + 0.075 * abs(cos(a * 3.5)));
  }

  void main() {
    vec2 p = vUv2 - 0.5;
    vec3 n = normalize(vNormal2);
    vec3 view = normalize(cameraPosition - vWorld);
    float grain = noise(vWorld.xy * 30.0 + vWorld.z * 17.0);

    vec3 tint = vShare < 0.5
      ? mix(vec3(0.6, 0.03, 0.08), vec3(0.86, 0.16, 0.04), vShare * 2.0)
      : mix(vec3(0.86, 0.16, 0.04), vec3(0.72, 0.36, 0.03), vShare * 2.0 - 1.0);
    vec3 night = mix(vec3(0.035, 0.07, 0.25), vec3(0.02, 0.15, 0.2), step(0.5, fract(vNumeral * 0.5 + 0.25)));
    float d = arch(p, 0.36, -0.02);
    float niche = inside(d);
    float heart = exp(-dot(p, p) * 7.0);
    float on = clamp(vLit + vPulse * 0.4, 0.0, 1.4);

    vec3 spandrel = mix(vec3(0.03, 0.025, 0.07), vec3(0.2, 0.02, 0.04), on);
    vec3 ground = mix(night * (0.5 + 0.9 * heart), tint * (0.35 + 0.85 * heart), clamp(on, 0.0, 1.0));
    vec3 col = mix(spandrel, ground, niche) * (0.85 + 0.3 * grain);
    vec2 corner = vec2(0.5 - abs(p.x), 0.5 - p.y);
    float bud = length(corner - 0.105) - 0.05 * (0.75 + 0.25 * abs(cos(atan(corner.y - 0.105, corner.x - 0.105) * 2.5)));
    float border = min(0.5 - abs(p.x), 0.5 - abs(p.y));
    float metal = max(line(border - 0.022, 0.024), max(line(d, 0.014), 0.7 * line(d + 0.045, 0.005)));
    metal = max(metal, inside(bud) * step(p.y, 0.5));

    vec2 seen = glyph(vNumeral, (p + vec2(0.0, 0.05)) / 1.02);
    col *= 1.0 - 0.55 * smoothstep(0.0, 0.5, seen.g);
    vec3 numeral = mix(vec3(0.42, 0.36, 0.34), vec3(1.0, 0.93, 0.78), clamp(on, 0.0, 1.0));

    float below = 1.0 / (1.0 + max(0.0, vWorld.y) * 0.1);
    vec3 light = vec3(1.2, 0.92, 0.66) * (0.6 + 0.45 * below) * (0.35 + 0.65 * max(0.0, n.z));
    light += vec3(0.25, 0.32, 0.6) * (0.25 + 0.5 * max(0.0, n.y));
    vec3 gilt = GOLD * (0.5 + 0.55 * grain) * mix(0.55, 1.05, clamp(on, 0.0, 1.0));
    gilt *= 1.0 + 0.5 * clamp((dFdx(metal) - dFdy(metal)) * 1.4, -0.7, 1.2);
    col = mix(col, gilt, metal);
    col = mix(col, numeral, smoothstep(0.3, 0.6, seen.r));
    col = mix(GOLD * 0.34 * (0.6 + 0.5 * grain), col, step(0.5, vFront));
    col *= light;
    col += niche * step(0.5, vFront) * tint * heart * (0.1 * on + 0.5 * vPulse);

    float ruled = line(border - 0.012, 0.012);
    float written = smoothstep(0.3, 0.6, seen.r);
    vec3 bare = vec3(0.012, 0.014, 0.024) + vec3(0.12, 0.08, 0.035) * on;
    bare = mix(bare, vec3(0.85, 0.68, 0.42) * mix(0.35, 0.9, clamp(on, 0.0, 1.0)), max(ruled, written));
    bare = mix(vec3(0.02), bare, step(0.5, vFront));
    gl_FragColor = vec4(mix(col, bare, uGhost), 1.0);
  }`;

/** The row being read, set out in front as a string of lamps. */
export const lampVertex = /* glsl */ `
  attribute vec4 lamp; // angle, width, heavy, order
  uniform float uRadius, uStruck, uTime, uFlame;
  varying vec2 vP;
  varying float vHeavy, vStruck, vWide, vSeed;
  void main() {
    vHeavy = lamp.z;
    vSeed = lamp.w;
    vStruck = clamp(uStruck - lamp.w, 0.0, 1.0);
    float a = lamp.x;
    vec3 side = vec3(cos(a), 0.0, -sin(a));
    vec3 out_ = vec3(sin(a), 0.0, cos(a));
    vec3 at = out_ * uRadius;
    if (uFlame > 0.5) {
      vWide = 0.5 + 0.26 * vHeavy;
      float high = (1.0 + 0.45 * vHeavy) * vStruck;
      vP = vec2(position.x * 2.0, position.y + 0.5);
      float sway = 0.06 * sin(uTime * 2.3 + lamp.w * 2.0) * vP.y;
      at += side * (position.x * vWide + sway) + vec3(0.0, 0.72 + vP.y * high, 0.0);
    } else {
      vWide = lamp.y;
      vec2 size = vec2(vWide, 0.92);
      vP = position.xy * (size + 0.3);
      at += side * vP.x + vec3(0.0, 0.26, 0.0) + vec3(0.0, vP.y, 0.0) - out_ * vP.y * 0.25;
    }
    gl_Position = projectionMatrix * modelViewMatrix * vec4(at, 1.0);
    if (lamp.y <= 0.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  }`;

export const lampFragment = /* glsl */ `
  uniform float uGhost;
  varying vec2 vP;
  varying float vHeavy, vStruck, vWide, vSeed;
  ${common}
  ${readGlyph}
  void main() {
    vec2 half_ = vec2(vWide, 0.92) * 0.5;
    float round = min(half_.x, half_.y) * 0.92;
    vec2 q = abs(vP) - half_ + round;
    float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - round;
    d += 0.018 * (1.0 - abs(cos(atan(vP.x, vP.y) * mix(6.0, 9.0, vHeavy))));
    float within = inside(d);
    float grain = noise(vP * 24.0 + vSeed * 9.0);
    float heart = exp(-dot(vP, vP) * 7.0);
    vec3 col = mix(LIGHT * (0.45 + 0.25 * heart), mix(HEAVY * 0.5, vec3(0.8, 0.09, 0.05), heart), vHeavy);
    col *= (0.85 + 0.3 * grain) * (0.4 + 0.7 * vStruck);
    float rim = max(line(d + 0.03, 0.026), 0.8 * line(d + 0.09, 0.007));
    vec2 seen = glyph(1.0 - vHeavy, vP / 1.05);
    col = mix(col, GOLD * (0.6 + 0.4 * grain) * (0.6 + 0.5 * vStruck), rim);
    vec3 ink = mix(vec3(0.34, 0.03, 0.05), vec3(1.0, 0.88, 0.64), vHeavy);
    float written = smoothstep(0.3, 0.6, seen.r);
    col = mix(col, ink * (0.5 + 0.5 * vStruck), written);
    float halo = exp(-max(d, 0.0) * 14.0) * (1.0 - within) * smoothstep(0.15, 0.05, d) * 0.22 * vStruck;
    vec4 painted = vec4(mix(vec3(1.0, 0.5, 0.18), col, within), max(within, halo));
    vec4 bare = vec4(vec3(1.0, 0.86, 0.62) * (0.45 + 0.55 * vStruck), max(written, 0.5 * line(d + 0.012, 0.01)));
    gl_FragColor = mix(painted, bare, uGhost);
    if (gl_FragColor.a < 0.01) discard;
  }`;

export const flameFragment = /* glsl */ `
  uniform float uGhost;
  varying vec2 vP;
  varying float vHeavy, vStruck, vWide, vSeed;
  ${common}
  void main() {
    float y = vP.y;
    float wide = 0.85 * pow(max(0.0, 1.0 - y), 0.8) * (0.3 + 0.7 * smoothstep(0.0, 0.3, y));
    float d = abs(vP.x) - wide;
    vec3 col = mix(vec3(0.9, 0.3, 0.05), vec3(0.62, 0.08, 0.03), smoothstep(0.3, 1.0, y));
    col = mix(col, vec3(0.95, 0.6, 0.22), inside(d + wide * 0.5) * (1.0 - y));
    col = mix(col, GOLD * 1.1, line(d + 0.05, 0.05));
    gl_FragColor = vec4(col, inside(d) * (1.0 - uGhost));
    if (gl_FragColor.a < 0.01) discard;
  }`;

export const goldVertex = /* glsl */ `
  varying vec3 vN, vWorld;
  void main() {
    vN = normalize(mat3(modelMatrix) * normal);
    vec4 w = modelMatrix * vec4(position, 1.0);
    vWorld = w.xyz;
    gl_Position = projectionMatrix * viewMatrix * w;
  }`;

export const goldFragment = /* glsl */ `
  uniform float uGhost;
  varying vec3 vN, vWorld;
  ${common}
  void main() {
    vec3 n = normalize(vN) * (gl_FrontFacing ? 1.0 : -1.0);
    vec3 view = normalize(cameraPosition - vWorld);
    vec3 toLamp = normalize(vec3(0.0, 3.0, 9.0) - vWorld);
    float grain = noise(vWorld.xy * 24.0 + vWorld.z * 11.0);
    float gloss = pow(max(0.0, dot(reflect(-toLamp, n), view)), 22.0);
    vec3 col = GOLD * (0.55 + 0.4 * grain) * (0.12 + 0.8 * max(0.0, dot(n, toLamp)) + 0.2 * max(0.0, n.y));
    col += vec3(1.0, 0.75, 0.42) * gloss * 0.7;
    gl_FragColor = vec4(mix(col, vec3(0.3, 0.23, 0.14), uGhost), 1.0);
  }`;
