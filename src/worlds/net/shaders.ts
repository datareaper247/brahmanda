export const clothVertex = /* glsl */ `
  varying vec3 vWorld;
  void main() {
    vec4 w = modelMatrix * vec4(position, 1.0);
    vWorld = w.xyz;
    gl_Position = projectionMatrix * viewMatrix * w;
  }`;

/** The petals, drawn in one pass from polar coordinates. Matches petalHalfAngle in model.ts. */
export const clothFragment = /* glsl */ `
  uniform vec3 uColors[REALMS];
  uniform float uRealm, uDim, uGhost, uTime;
  varying vec3 vWorld;
  const float PI = 3.14159265;
  const vec3 GOLD = vec3(1.0, 0.56, 0.16);

  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),
               mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  float ink(float d, float w, float px) { return smoothstep(w + px, w - px * 0.5, abs(d)); }

  float halfAngle(float r) {
    float t = clamp((r - 1.5) / 5.1, 0.0, 1.0);
    return PI / float(REALMS) * 0.86 * pow(max(0.0, sin(PI * (0.15 + 0.85 * t))), 0.6);
  }

  void main() {
    float r = length(vWorld.xz);
    float px = fwidth(r) + 1e-4;
    float turn = (atan(vWorld.z, vWorld.x) + PI * 0.5) / (2.0 * PI) * float(REALMS);
    float petal = mod(floor(turn + 0.5), float(REALMS));
    float off = (turn - floor(turn + 0.5)) * 2.0 * PI / float(REALMS);
    float across = off * r;
    float edge = abs(across) - halfAngle(r) * r;
    float tip = r - 6.6;
    float base = 1.5 - r;
    float d = max(edge, max(tip, base));
    float within = smoothstep(px, -px, d);

    vec3 color = uColors[int(petal)];
    float veil = uRealm < 0.0 ? 1.0 : mix(1.0 - uDim, 1.0, step(abs(petal - uRealm), 0.5));

    // Veins run from the stem and curl to the margin, as on a painted lotus.
    float spine = abs(across) / max(0.08, halfAngle(r) * r);
    float vein = abs(fract((r - spine * spine * 1.3) * 2.1) - 0.5) / 2.1;
    float veins = ink(vein, 0.006, px) * smoothstep(1.0, 0.25, spine) * smoothstep(0.02, 0.1, spine);
    float grain = noise(vWorld.xz * 26.0);
    float wash = noise(vWorld.xz * 2.2 + petal * 9.0);
    // Pigment laid on dark at the stem, thinning to a lit margin.
    float body = smoothstep(1.4, 6.4, r);
    vec3 col = color * (0.035 + 0.11 * body + 0.07 * wash) * (0.75 + 0.5 * grain);
    col += mix(color, vec3(1.0, 0.8, 0.6), 0.25) * exp(d * 3.4) * 0.34 * (0.4 + body);

    float gold = max(ink(d, 0.02, px), 0.6 * ink(d + 0.1, 0.006, px));
    gold = max(gold, veins * 0.22);
    gold = max(gold, 0.5 * ink(across, 0.006, px) * step(d, -0.12));
    // A row of pearls inside the margin.
    float bead = length(vec2(fract(r * 4.6) - 0.5, (edge + 0.2) * 4.6)) / 4.6;
    gold = max(gold, smoothstep(0.022 + px, 0.022 - px, bead) * step(d, -0.1) * 0.8);

    float worn = 0.5 + 0.7 * noise(vWorld.xz * 9.0);
    col = mix(col * within, GOLD * worn * 0.62, clamp(gold, 0.0, 1.0) * step(d, 0.03));

    // A second row of petals shows in the gaps.
    float turn2 = turn + 0.5;
    float off2 = (turn2 - floor(turn2 + 0.5)) * 2.0 * PI / float(REALMS);
    float d2 = max((abs(off2) - halfAngle(r + 0.1) * 0.94) * r, max(r - 6.45, 1.5 - r));
    float under = smoothstep(px, -px, d2) * (1.0 - within);
    vec3 leaf = vec3(0.02, 0.03, 0.09) * (0.6 + 0.8 * wash) + vec3(0.1, 0.1, 0.26) * exp(d2 * 5.0) * 0.6;
    leaf = mix(leaf, GOLD * 0.34, 0.8 * ink(d2, 0.012, px));
    leaf *= 1.0 - 0.75 * exp(-max(d, 0.0) * 7.0);

    // The corolla: rings at the heart, where every petal meets.
    float heart = smoothstep(1.42, 1.38, r);
    float seeds = 1.0;
    for (int i = 0; i < 3; i++) {
      float ring = 0.42 + float(i) * 0.36;
      float n = 6.0 + float(i) * 6.0;
      float a = fract(atan(vWorld.z, vWorld.x) / (2.0 * PI) * n) - 0.5;
      seeds = min(seeds, length(vec2(a * 2.0 * PI * ring / n, r - ring)) - 0.075);
    }
    vec3 centre = vec3(0.3, 0.13, 0.02) * (0.5 + 0.5 * grain);
    centre = mix(centre, GOLD * 0.85, smoothstep(px, -px, seeds));
    centre += GOLD * ink(r - 1.38, 0.022, px) * 0.8;
    float front = max(within, clamp(gold, 0.0, 1.0) * step(d, 0.03));
    col = mix(leaf * under, col, front);
    col = mix(col, centre, heart);
    float shown = max(max(front, heart), under * (1.0 - uGhost));

    // The back row belongs to no realm, so it dims evenly.
    float dim = mix(uRealm < 0.0 ? 1.0 : 1.0 - uDim, veil, max(front, heart));
    col *= dim * (0.92 + 0.08 * sin(uTime * 0.6 + petal) * front);
    float outline = max(ink(d, 0.012, px), ink(r - 1.38, 0.012, px));
    col = mix(col, vec3(1.0, 0.86, 0.55) * 0.4 * outline * veil, uGhost);
    if (shown < 0.01) discard;
    gl_FragColor = vec4(col, shown * mix(0.94, max(0.25, outline), uGhost));
  }`;

export const jewelVertex = /* glsl */ `
  attribute float aLight;
  varying vec3 vWorld, vNormal2;
  varying vec3 vColor2;
  varying float vLight, vSeed;
  void main() {
    vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0);
    vWorld = w.xyz;
    vNormal2 = normalize(mat3(modelMatrix * instanceMatrix) * normal);
    vColor2 = instanceColor;
    vLight = aLight;
    vSeed = instanceMatrix[3].x * 3.1 + instanceMatrix[3].z * 7.7;
    gl_Position = projectionMatrix * viewMatrix * w;
  }`;

/** Each jewel mirrors the others: the reflected direction is looked up in a sky of small lights. */
export const jewelFragment = /* glsl */ `
  uniform vec3 uColors[REALMS];
  uniform float uTime, uGhost;
  varying vec3 vWorld, vNormal2;
  varying vec3 vColor2;
  varying float vLight, vSeed;

  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  vec3 others(vec3 d) {
    vec2 q = vec2(atan(d.z, d.x) * 2.2, d.y * 4.0);
    vec2 c = floor(q);
    float h = hash(c);
    float spark = smoothstep(0.32, 0.0, length(fract(q) - 0.5)) * step(0.45, h);
    return uColors[int(h * float(REALMS)) % REALMS] * spark;
  }
  void main() {
    vec3 n = normalize(vNormal2);
    vec3 v = normalize(cameraPosition - vWorld);
    float facing = max(0.0, dot(n, v));
    vec3 r = reflect(-v, n);
    vec3 inner = refract(-v, n, 0.62);
    vec3 col = vColor2 * (0.16 + 0.55 * pow(facing, 2.0));
    col += others(r) * 0.8 + others(inner.zxy) * vColor2 * 1.2;
    col += vec3(1.0, 0.9, 0.74) * pow(max(0.0, dot(r, normalize(vec3(-0.3, 0.8, 0.45)))), 40.0) * 0.7;
    col += vColor2 * pow(1.0 - facing, 3.0) * 0.9;
    float breath = 0.88 + 0.12 * sin(uTime * 1.1 + vSeed);
    col *= mix(0.12, 1.0, min(1.0, vLight)) * breath;
    col += (vColor2 * 0.8 + 0.25) * max(0.0, vLight - 1.0);
    col = mix(col, vec3(1.0, 0.86, 0.6) * (0.25 + 0.55 * min(1.5, vLight)), uGhost);
    gl_FragColor = vec4(col, 1.0);
  }`;

export const threadVertex = /* glsl */ `
  attribute vec3 aNext;
  attribute vec3 aData;
  attribute float aLit;
  attribute vec3 aTint;
  varying float vSide, vAlong, vLit, vSeed;
  varying vec3 vTint;
  void main() {
    vSide = aData.x;
    vAlong = aData.y;
    vSeed = aData.z;
    vLit = aLit;
    vTint = aTint;
    vec4 here = modelViewMatrix * vec4(position, 1.0);
    vec4 next = modelViewMatrix * vec4(position + aNext, 1.0);
    vec3 across = cross(next.xyz - here.xyz, here.xyz);
    float size = length(across);
    float width = max(0.012 + 0.012 * max(0.0, aLit), -here.z * 0.0011);
    if (size > 1e-9) here.xyz += across / size * vSide * width;
    gl_Position = projectionMatrix * here;
  }`;

export const threadFragment = /* glsl */ `
  uniform float uTime, uGhost;
  varying float vSide, vAlong, vLit, vSeed;
  varying vec3 vTint;
  void main() {
    float d = abs(vSide);
    float core = smoothstep(0.6, 0.1, d) + 0.3 * (1.0 - d);
    float ends = smoothstep(0.0, 0.05, vAlong) * smoothstep(1.0, 0.95, vAlong);
    float bead = exp(-pow((fract(vAlong - uTime * 0.16 + vSeed) - 0.5) * 9.0, 2.0));
    float light = mix(0.07, 0.62, clamp(vLit, 0.0, 1.0)) * step(0.0, vLit) + 0.03 * step(vLit, 0.0);
    light += bead * clamp(vLit, 0.0, 1.0) * 1.3 * (1.0 - uGhost);
    vec3 col = mix(vec3(1.0, 0.68, 0.28), vTint, 0.35 * (1.0 - uGhost));
    gl_FragColor = vec4(col * core * ends * light, 1.0);
  }`;
