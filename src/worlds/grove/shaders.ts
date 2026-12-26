import { CROWN, FLARE, FLOOR } from './model';

const NOISE = /* glsl */ `
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),
               mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }`;

/** Brightness of each branch, then of each trunk, kept in a one-row texture. */
const LEVEL = /* glsl */ `
  uniform sampler2D uLevels;
  float level(float i) { return texelFetch(uLevels, ivec2(int(i + 0.5), 0), 0).r; }`;

const MOON = 'const vec3 MOON = normalize(vec3(-0.45, 0.75, 0.5));';

/** Trunks, limbs, hanging roots and the lit branches are one mesh. `aInfo.y` says how lit. */
export const woodVertex = /* glsl */ `
  attribute vec4 aInfo;
  attribute vec3 aTint;
  attribute vec2 aGrow;
  uniform float uNow;
  ${LEVEL}
  varying vec3 vWorld, vNormal2, vTint;
  varying vec3 vInfo;
  varying float vLevel;
  void main() {
    // Everything thins towards the height the grove has reached, and roots thicken with age.
    float full = uNow > 16.4 ? 1.0 : smoothstep(0.0, 1.3, uNow - position.y);
    full = mix(full, max(full, 0.6), aInfo.y) * smoothstep(-0.01, 0.9, uNow - aGrow.y);
    vWorld = position - normal * aGrow.x * (1.0 - full);
    vNormal2 = normal;
    vTint = aTint;
    vInfo = aInfo.yzw;
    vLevel = level(aInfo.x);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(vWorld, 1.0);
  }`;

export const woodFragment = /* glsl */ `
  uniform float uTime, uGhost, uNow;
  varying vec3 vWorld, vNormal2, vTint;
  varying vec3 vInfo;
  varying float vLevel;
  ${NOISE}
  ${MOON}
  void main() {
    if (vWorld.y > uNow) discard;
    float lit = vInfo.x;
    if (lit < 0.5 && uGhost > hash(floor(gl_FragCoord.xy)) * 0.98 + 0.01) discard;
    vec3 n = normalize(vNormal2);
    vec3 v = normalize(cameraPosition - vWorld);
    float around = vInfo.y, along = vInfo.z;

    // Bark: long furrows that wander as they climb.
    float furrow = noise(vec2(around * 9.0 + noise(vec2(along * 1.4, around * 2.0)) * 3.0, along * 1.1));
    float grain = noise(vec2(around * 34.0, along * 7.0));
    vec3 bark = mix(vec3(0.012, 0.012, 0.022), vec3(0.1, 0.085, 0.088), furrow * 0.7 + grain * 0.3);
    float moon = max(0.0, dot(n, MOON));
    float rim = pow(1.0 - max(0.0, dot(n, v)), 2.5);
    vec3 wood = bark * (0.25 + 1.9 * moon * vec3(0.7, 0.85, 1.2));
    wood += vec3(0.1, 0.14, 0.26) * rim * (0.25 + moon) * 0.8;
    // Light from its own branches seeps into the furrows.
    wood += vTint * (0.05 + 0.2 * smoothstep(0.55, 0.15, furrow)) * (0.35 + 0.65 * vLevel);
    wood *= 0.3 + 0.7 * min(1.0, vLevel);

    float face = max(0.0, dot(n, v));
    vec3 bright = mix(vTint, vec3(1.0, 0.86, 0.62), 0.06);
    float sap = noise(vec2(around * 3.0, along * 2.2 - uTime * 0.55));
    float climb = pow(noise(vec2(along * 0.6 - uTime * 0.35, vInfo.x)), 3.0);
    vec3 glow = bright * (0.4 + 0.45 * sap * face + 0.25 * face * face + 1.2 * climb);
    glow *= 0.1 + 0.85 * vLevel;
    glow = mix(glow, mix(vTint, vec3(1.0), 0.35) * (0.12 + 0.7 * vLevel), uGhost);

    vec3 col = mix(wood, glow, smoothstep(0.4, 1.0, lit));
    // The growing tip is the brightest place on the tree.
    float tip = exp(-(uNow - vWorld.y) * 5.0) * step(uNow, 16.4) * (1.0 - uGhost) * lit;
    col += (vTint * 0.8 + 0.3) * tip * min(1.0, vLevel);
    gl_FragColor = vec4(col, 1.0);
  }`;

/** Leaves know their branch's course, so they can ride on its tip as the grove grows. */
export const leafVertex = /* glsl */ `
  attribute vec4 aCourse;
  attribute vec4 aSpan;
  attribute vec4 aSet;
  attribute vec3 aTurn;
  attribute vec3 aTint;
  uniform float uTime, uNow, uGhost;
  ${LEVEL}
  varying vec3 vNormal2, vTint, vWorld;
  varying vec2 vLeaf;
  varying float vLevel, vSeed, vUnder;
  mat3 turn(vec3 a) {
    vec3 s = sin(a), c = cos(a);
    return mat3(c.y, 0.0, -s.y, 0.0, 1.0, 0.0, s.y, 0.0, c.y)
         * mat3(1.0, 0.0, 0.0, 0.0, c.x, s.x, 0.0, -s.x, c.x)
         * mat3(c.z, s.z, 0.0, -s.z, c.z, 0.0, 0.0, 0.0, 1.0);
  }
  void main() {
    float low = aSpan.x, high = aSpan.y, seed = aSpan.z;
    vLevel = level(aSpan.w);
    float y = max(low, min(uNow, high));
    float rise = 1.0 + ${FLARE} * (y - low) / ${(CROWN - FLOOR).toFixed(3)};
    vec3 at = vec3(aCourse.x + aCourse.z * rise, y, aCourse.y + aCourse.w * rise);
    at.x += 0.08 * (sin(y * 1.1 + seed) - sin(low * 1.1 + seed));
    at.z += 0.08 * (sin(y * 1.1 + seed + 2.0) - sin(low * 1.1 + seed + 2.0));
    float tree = aTurn.z;
    at.x += 0.3 * (sin(y * 0.36 + tree * 2.1) - sin(tree * 2.1));
    at.z += 0.3 * (sin(y * 0.31 + tree * 1.3) - sin(tree * 1.3));
    float grown = smoothstep(0.0, 1.6, y - low);
    float gone = high > 16.4 ? 0.0 : smoothstep(0.0, 0.8, uNow - high);
    at += aSet.xyz * (0.35 + 0.65 * grown);
    vec3 wind = vec3(sin(uTime * 0.7 + at.x * 0.6 + aTurn.x), 0.0, cos(uTime * 0.6 + at.z * 0.6)) * 0.03;
    at += wind;
    float size = aSet.w * grown * (1.0 - gone) * (1.0 - uGhost) * mix(0.35, 1.0, min(1.0, vLevel));
    mat3 m = turn(vec3(aTurn.x + sin(uTime * 1.3 + aTurn.y * 5.0) * 0.12, aTurn.y, sin(aTurn.y * 9.0) * 0.45));
    vNormal2 = m * normal;
    vLeaf = position.xz;
    vTint = aTint;
    vSeed = aTurn.y;
    vUnder = 0.9 - aSet.y * 0.42;
    vWorld = at + m * position * size;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(vWorld, 1.0);
  }`;

export const leafFragment = /* glsl */ `
  varying vec3 vNormal2, vTint, vWorld;
  varying vec2 vLeaf;
  varying float vLevel, vSeed, vUnder;
  ${MOON}
  void main() {
    vec3 n = normalize(vNormal2) * (gl_FrontFacing ? 1.0 : -1.0);
    vec3 v = normalize(cameraPosition - vWorld);
    float moon = max(0.0, dot(n, MOON));
    float gleam = pow(max(0.0, dot(reflect(-MOON, n), v)), 18.0);
    vec3 green = mix(vec3(0.02, 0.05, 0.045), vec3(0.045, 0.075, 0.05), fract(vSeed * 3.7));
    vec3 col = green * (0.35 + 1.7 * moon * vec3(0.75, 1.0, 1.25));
    col += vec3(0.4, 0.52, 0.75) * gleam * 0.35;
    // Lit from below and through, in the colour of the branch that bears it.
    float through = pow(1.0 - abs(dot(n, v)), 2.0) * 0.3 + 0.34;
    col += vTint * through * clamp(0.35 + vUnder, 0.0, 1.3) * (0.4 + 0.7 * fract(vSeed * 7.3));
    col += vTint * 0.35 * smoothstep(0.07, 0.0, abs(vLeaf.x));
    col *= 0.1 + 0.9 * min(1.15, vLevel);
    gl_FragColor = vec4(col, 1.0);
  }`;

export const jewelVertex = /* glsl */ `
  attribute vec4 aPlace;
  attribute vec3 aTint;
  attribute vec2 aWho;
  uniform float uNow, uGhost, uTime;
  ${LEVEL}
  varying vec3 vNormal2, vWorld, vTint;
  varying float vLevel, vSeed;
  void main() {
    vLevel = level(aWho.x);
    vSeed = aWho.x * 1.7;
    vTint = aTint;
    float born = uNow - aPlace.y;
    float size = aPlace.w * smoothstep(-0.02, 0.35, born);
    size *= 1.0 + 0.8 * exp(-born * 2.5) + 0.35 * max(0.0, vLevel - 1.0);
    float a = uTime * 0.25 + vSeed;
    mat3 m = mat3(cos(a), 0.0, -sin(a), 0.0, 1.0, 0.0, sin(a), 0.0, cos(a));
    vec3 p = mix(position, normalize(position) * 0.8, uGhost);
    vNormal2 = m * normal;
    vWorld = aPlace.xyz + m * p * size;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(vWorld, 1.0);
  }`;

export const jewelFragment = /* glsl */ `
  uniform float uTime, uGhost;
  varying vec3 vNormal2, vWorld, vTint;
  varying float vLevel, vSeed;
  ${NOISE}
  void main() {
    vec3 n = normalize(vNormal2);
    vec3 v = normalize(cameraPosition - vWorld);
    float face = max(0.0, dot(n, v));
    vec3 r = reflect(-v, n), inner = refract(-v, n, 0.62);
    float fire = noise(inner.xy * 5.0 + vSeed) * noise(inner.zx * 7.0 - vSeed);
    vec3 pale = mix(vTint, vec3(1.0, 0.9, 0.74), 0.4);
    vec3 col = vTint * (0.35 + 0.6 * face) + pale * (fire * 2.0 + 0.12);
    col += vec3(1.0, 0.94, 0.82) * pow(max(0.0, dot(r, normalize(vec3(-0.45, 0.75, 0.5)))), 30.0) * 1.2;
    col += pale * pow(1.0 - face, 3.0) * 0.8;
    col *= 0.94 + 0.12 * sin(uTime * 1.2 + vSeed);
    col = mix(col, pale * 1.1, uGhost);
    col *= 0.05 + 0.95 * vLevel;
    gl_FragColor = vec4(col, 1.0);
  }`;

/** A hoop around the jewel, facing the visitor, in the colour of its second family. */
export const hoopVertex = /* glsl */ `
  attribute vec4 aPlace;
  attribute vec3 aTint;
  attribute vec2 aWho;
  uniform float uNow;
  ${LEVEL}
  varying vec3 vTint;
  varying vec2 vAt;
  varying float vLevel;
  void main() {
    vLevel = level(aWho.x);
    vTint = aTint;
    vAt = position.xy;
    float size = (aPlace.w * 1.5 + aWho.y * 0.075) * smoothstep(0.1, 0.5, uNow - aPlace.y);
    vec4 p = modelViewMatrix * vec4(aPlace.xyz, 1.0);
    p.xy += position.xy * size * 1.1;
    gl_Position = projectionMatrix * p;
  }`;

export const hoopFragment = /* glsl */ `
  varying vec3 vTint;
  varying vec2 vAt;
  varying float vLevel;
  void main() {
    float r = length(vAt) * 1.1;
    float px = fwidth(r) + 1e-4;
    float line = smoothstep(0.05 + px, 0.03, abs(r - 1.0));
    gl_FragColor = vec4((vTint + 0.06) * line * (0.04 + 0.62 * min(1.3, vLevel)), 1.0);
  }`;

/** What is left where a tradition fades: a coal, breathing. */
export const emberVertex = /* glsl */ `
  attribute vec2 aWho;
  uniform float uNow, uTime, uRatio;
  ${LEVEL}
  varying float vLight;
  void main() {
    float after = uNow - position.y;
    vLight = step(0.0, after) * (1.0 + 1.5 * exp(-after * 2.0));
    vLight *= (0.75 + 0.25 * sin(uTime * 0.9 + aWho.x * 2.3)) * (0.08 + 0.92 * min(1.2, level(aWho.x)));
    vec4 p = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = clamp(420.0 / -p.z, 9.0, 60.0) * uRatio * step(0.001, vLight);
    gl_Position = projectionMatrix * p;
  }`;

export const emberFragment = /* glsl */ `
  varying float vLight;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    vec3 col = vec3(1.0, 0.75, 0.42) * smoothstep(0.22, 0.08, d) * 1.1;
    col += vec3(0.95, 0.2, 0.04) * exp(-d * d * 7.0) * 0.55 * smoothstep(1.0, 0.6, d);
    gl_FragColor = vec4(col * vLight, 1.0);
  }`;

/** Ties are ribbons that always face the visitor, each kind with a drawing of its own. */
export const tieVertex = /* glsl */ `
  attribute vec3 aNext;
  attribute vec4 aData;
  attribute vec2 aWho;
  uniform sampler2D uTies;
  varying float vSide, vAlong, vRun, vLevel, vSince, vLength;
  flat varying int vKind;
  void main() {
    vSide = aData.x;
    vAlong = aData.y;
    vRun = aData.z;
    vLength = aData.w;
    vKind = int(mod(aWho.x + 0.5, 4.0));
    vSince = aWho.y;
    vLevel = texelFetch(uTies, ivec2(int(aWho.x / 4.0 + 0.01), 0), 0).r;
    vec4 here = modelViewMatrix * vec4(position, 1.0);
    vec4 next = modelViewMatrix * vec4(position + aNext, 1.0);
    vec3 across = cross(next.xyz - here.xyz, here.xyz);
    float size = length(across);
    float width = max(0.035 + 0.02 * vLevel, -here.z * 0.0021);
    if (size > 1e-9) here.xyz += across / size * vSide * width;
    gl_Position = projectionMatrix * here;
  }`;

export const tieFragment = /* glsl */ `
  uniform float uTime, uNow, uGhost;
  uniform vec3 uKinds[4];
  varying float vSide, vAlong, vRun, vLevel, vSince, vLength;
  flat varying int vKind;
  void main() {
    if (vLevel < 0.004 || uNow < vSince) discard;
    if (vAlong > (uNow - vSince) * 1.6 + 0.001 && uNow < 16.4) discard;
    float d = abs(vSide);
    float mark;
    if (vKind == 0) mark = smoothstep(0.75, 0.2, d);
    else if (vKind == 1) {
      float dash = abs(fract(vRun * 2.4) - 0.5) * 2.0;
      mark = smoothstep(0.7, 0.25, d) * smoothstep(0.62, 0.5, dash) * 1.25;
    } else if (vKind == 2) mark = smoothstep(0.3, 0.1, abs(d - 0.68)) * 0.95;
    else {
      float bead = length(vec2((fract(vRun * 3.2) - 0.5) / 3.2 / 0.05, vSide));
      mark = smoothstep(1.0, 0.55, bead) * 1.2 + smoothstep(0.25, 0.05, d) * 0.3;
    }
    // A slow light runs from the older to the younger. Shared ground has no direction.
    float run = fract(vAlong + uTime * 0.9 / (vLength + 3.0) + vSince);
    float pulse = vKind == 2 ? 0.0 : exp(-pow((run - 0.5) * 12.0, 2.0)) * (1.0 - uGhost);
    float ends = smoothstep(0.0, 0.03, vAlong) * smoothstep(1.0, 0.97, vAlong);
    gl_FragColor = vec4(uKinds[vKind] * mark * ends * vLevel * (0.8 + 1.4 * pulse), 1.0);
  }`;

export const groundVertex = /* glsl */ `
  varying vec3 vWorld;
  void main() {
    vWorld = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }`;

export const groundFragment = /* glsl */ `
  uniform vec4 uTrees[TREES];
  uniform vec3 uTints[TREES];
  uniform float uTime, uGhost, uReach;
  uniform float uLit[TREES];
  varying vec3 vWorld;
  ${NOISE}
  void main() {
    vec2 p = vWorld.xz;
    float r = length(p);
    float moss = noise(p * 1.3) * 0.5 + noise(p * 4.1) * 0.3 + noise(p * 13.0) * 0.2;
    vec3 col = mix(vec3(0.004, 0.007, 0.012), vec3(0.024, 0.036, 0.042), moss * moss * 1.6);
    float litter = step(0.86, hash(floor(p * 9.0))) * smoothstep(0.5, 0.1, length(fract(p * 9.0) - 0.5));
    for (int i = 0; i < TREES; i++) {
      vec2 q = p - uTrees[i].xy;
      float d = length(q);
      float a = atan(q.y, q.x);
      float pool = exp(-d * d / (uTrees[i].z * uTrees[i].z) * 1.1);
      // Roots ripple outwards from the foot of each trunk.
      float roots = pow(abs(sin(a * 7.0 + noise(vec2(a * 3.0, d * 1.2)) * 3.0)), 6.0) * exp(-d * 0.75);
      col += uTints[i] * pool * (0.1 + 0.16 * moss + 0.35 * litter) * uLit[i];
      col += uTints[i] * roots * 0.12 * uLit[i];
      col *= 1.0 - 0.6 * smoothstep(1.5, 0.5, d);
    }
    float mist = noise(p * 0.22 + vec2(uTime * 0.02, 0.0)) * noise(p * 0.5 - uTime * 0.015);
    col += vec3(0.05, 0.075, 0.12) * mist * 0.8;
    float fade = smoothstep(uReach * 1.55, uReach * 0.75, r) * (1.0 - uGhost);
    gl_FragColor = vec4(col, fade);
  }`;

export const flyVertex = /* glsl */ `
  attribute vec3 aSeed;
  uniform float uTime, uRatio, uGhost;
  varying float vLight;
  void main() {
    vec3 at = position;
    at += vec3(sin(uTime * 0.21 + aSeed.x), sin(uTime * 0.33 + aSeed.y) * 0.6, cos(uTime * 0.18 + aSeed.z)) * 0.9;
    vLight = pow(max(0.0, sin(uTime * (0.5 + 0.06 * aSeed.x) + aSeed.y * 3.0)), 3.0) * (1.0 - uGhost);
    vec4 p = modelViewMatrix * vec4(at, 1.0);
    gl_PointSize = clamp(110.0 / -p.z, 3.0, 14.0) * uRatio;
    gl_Position = projectionMatrix * p;
  }`;

export const flyFragment = /* glsl */ `
  varying float vLight;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    vec3 col = vec3(0.95, 0.85, 0.35) * (exp(-d * d * 14.0) + 0.25 * exp(-d * d * 3.0)) * smoothstep(1.0, 0.7, d);
    gl_FragColor = vec4(col * vLight * 0.9, 1.0);
  }`;

/** The years, as thin level hoops. They close in on whichever tree is being looked at. */
export const yearVertex = /* glsl */ `
  attribute float aSide;
  uniform vec3 uRing;
  varying float vSide, vHeight;
  void main() {
    vSide = aSide;
    vHeight = position.y;
    vec3 at = vec3(uRing.x + position.x * uRing.z, position.y, uRing.y + position.z * uRing.z);
    vec4 here = modelViewMatrix * vec4(at, 1.0);
    vec4 next = modelViewMatrix * vec4(at + vec3(-position.z, 0.0, position.x) * 0.02, 1.0);
    vec3 across = cross(next.xyz - here.xyz, here.xyz);
    here.xyz += normalize(across) * aSide * -here.z * 0.0011;
    gl_Position = projectionMatrix * here;
  }`;

export const yearFragment = /* glsl */ `
  uniform float uNow;
  varying float vSide, vHeight;
  void main() {
    float line = smoothstep(1.0, 0.2, abs(vSide));
    float now = exp(-abs(uNow - vHeight) * 3.0);
    float past = step(vHeight, uNow + 0.01);
    gl_FragColor = vec4(vec3(1.0, 0.72, 0.36) * line * (0.035 + 0.055 * past + 0.09 * now), 1.0);
  }`;
