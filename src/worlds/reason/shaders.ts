const noise = /* glsl */ `
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),
               mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  float fbm(vec2 p) {
    float s = 0.0, a = 0.5;
    for (int i = 0; i < 4; i++) { s += a * noise(p); p = p * 2.07 + 11.3; a *= 0.5; }
    return s;
  }`;

/** Moonlight from the left, the kitchen fire, the hidden fire once it is seen, and the hot iron. */
const nightlight = /* glsl */ `
  uniform vec3 uKitchen, uHearth, uIron;
  uniform float uFlicker, uReveal, uHeat;
  vec3 nightlight(vec3 p, vec3 n) {
    vec3 on = vec3(0.42, 0.56, 1.0) * (0.17 + 0.85 * max(0.0, dot(n, normalize(vec3(-0.62, 0.62, 0.48)))));
    vec3 k = uKitchen - p;
    on += vec3(1.0, 0.52, 0.18) * (0.3 + 0.7 * max(0.0, dot(n, normalize(k)))) * uFlicker * 2.3 / (1.0 + dot(k, k) * 0.55);
    vec3 h = uHearth + vec3(0.0, 1.2, 0.9) - p;
    on += vec3(1.0, 0.46, 0.14) * (0.35 + 0.65 * max(0.0, dot(n, normalize(h)))) * uReveal * uFlicker * 1.8 / (1.0 + dot(h, h) * 0.32);
    vec3 i = uIron - p;
    on += vec3(1.0, 0.32, 0.08) * (0.3 + 0.7 * max(0.0, dot(n, normalize(i)))) * uHeat * 2.0 / (1.0 + dot(i, i) * 1.1);
    return on;
  }`;

/** The window in the hill: a cusped arch in the picture plane. Negative inside. */
const opening = /* glsl */ `
  uniform vec3 uArch;
  float opening(vec3 p, float grown) {
    vec2 q = p.xy - uArch.xy;
    float wide = uArch.z * grown;
    q.y -= wide * 0.35;
    if (q.y < 0.0) return max(abs(q.x) - wide, -q.y - wide * 0.85);
    float a = atan(q.x, q.y);
    return length(q) - wide * (0.96 + 0.42 * exp(-abs(a) * 3.0) + 0.08 * abs(cos(a * 3.5)));
  }`;

export const worldVertex = /* glsl */ `
  varying vec3 vWorld, vNormal, vLocal;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vec4 p = vec4(position, 1.0);
    vec3 n = normal;
    #ifdef USE_INSTANCING
      p = instanceMatrix * p;
      n = mat3(instanceMatrix) * n;
    #endif
    vLocal = position;
    vec4 w = modelMatrix * p;
    vWorld = w.xyz;
    vNormal = normalize(mat3(modelMatrix) * n);
    gl_Position = projectionMatrix * viewMatrix * w;
  }`;

/** Hills as a painter stacks them: rounded rocks, each overlapping the one behind, edged in gold. */
export const landFragment = /* glsl */ `
  uniform float uGhost, uTime;
  uniform vec2 uPeak;
  varying vec3 vWorld, vNormal, vLocal;
  ${noise}
  ${nightlight}
  ${opening}
  // Distance in from the outline of the front rock, how far up it, its side, and a number of its own.
  vec4 rock(vec2 p) {
    // p.x is a share of a full turn. Fewer rocks go round as the hill narrows, so none is stretched.
    float row = floor(p.y);
    for (int k = 2; k >= 0; k--) {
      float r = row - float(k);
      float around = max(5.0, floor(27.0 - r * 2.55));
      float x = p.x * around - mod(r, 2.0) * 0.5 + 0.35 * sin(r * 5.3);
      float cell = floor(x);
      float side = (x - cell - 0.5) * 2.0;
      float id = hash(vec2(cell, r));
      float tall = 2.05 + 0.75 * id;
      float top = tall * pow(max(0.0, 1.0 - pow(abs(side), 2.1)), 0.55);
      float v = p.y - r;
      if (top > v) return vec4(min((top - v) * 0.55, (1.0 - abs(side)) * 1.2), v / tall, side, id);
    }
    return vec4(0.0, 0.0, 0.0, 0.5);
  }
  vec3 pigment(float id) {
    vec3 c = mix(vec3(0.22, 0.17, 0.30), vec3(0.12, 0.25, 0.27), step(0.3, id));
    c = mix(c, vec3(0.36, 0.19, 0.21), step(0.55, id));
    return mix(c, vec3(0.38, 0.29, 0.17), step(0.8, id));
  }
  void main() {
    float grown = uReveal * 1.0;
    float cut = opening(vWorld, max(grown, 0.001));
    bool front = vWorld.z > uPeak.y - 0.2;
    if (front && uReveal > 0.002 && cut < 0.0) discard;
    vec3 n = normalize(vNormal);
    bool inner = !gl_FrontFacing;
    if (inner) n = -n;

    float rise = smoothstep(0.35, 1.0, vWorld.y);
    vec2 away = vWorld.xz - uPeak;
    vec2 at = vec2(atan(away.x, away.y) / 6.2831853, vWorld.y * 1.95);
    at += (vec2(noise(vWorld.xy * 0.9), noise(vWorld.xy * 0.9 + 20.0)) - 0.5) * vec2(0.035, 1.0);
    vec2 grit = vec2(at.x * 22.0, at.y);
    vec4 r = rock(at);
    float w = fwidth(at.y) + 1e-4;
    vec3 stone = pigment(r.w) * (0.35 + 0.95 * smoothstep(0.1, 1.0, r.y));
    stone *= 0.8 + 0.45 * fbm(grit * 3.0);
    float hatch = pow(0.5 + 0.5 * sin(r.x * 60.0 + 3.0 * noise(grit * 2.0)), 3.0) * smoothstep(0.35, 0.05, r.x);
    stone *= 1.0 - 0.3 * hatch;
    vec3 bump = normalize(n + vec3(r.z * 0.55, 0.25 * r.y, 0.0) + (noise(grit * 8.0) - 0.5) * 0.2);

    // Low ground: dark fields, scattered with tufts laid on in single strokes.
    vec2 g = vWorld.xz;
    vec3 field = mix(vec3(0.045, 0.12, 0.085), vec3(0.13, 0.15, 0.055), fbm(g * 0.7));
    field *= 0.6 + 0.8 * fbm(g * 3.0);
    vec2 c = g * vec2(3.4, 4.6);
    vec2 id = floor(c);
    vec2 q = fract(c) - 0.5 - 0.45 * (vec2(hash(id), hash(id + 7.0)) - 0.5);
    float a = atan(q.x, -q.y + 0.2);
    float len = length(q - vec2(0.0, 0.2));
    float tuft = smoothstep(0.75, 0.95, cos(a * 9.0)) * step(abs(a), 1.0) * smoothstep(0.42, 0.36, len) * step(0.05, len) * step(0.45, hash(id + 3.0));
    field += vec3(0.16, 0.26, 0.10) * tuft;
    // Trodden ways from the foreground to each of the three places.
    float sway = 0.35 * sin(g.y * 1.5) + 0.16 * sin(g.y * 3.7);
    float toHill = abs(g.x - 0.5 - sway) - 0.09 - 0.035 * max(g.y, 0.0);
    float toHouse = abs(g.y - 3.95 - 0.22 * sin(g.x * 1.9)) - 0.15 + step(0.4, g.x) + step(g.x, -4.6);
    float toLake = abs(g.y - 3.75 + 0.12 * (g.x - 0.5) - 0.12 * sin(g.x * 2.6)) - 0.13 + step(g.x, 0.4) + step(3.0, g.x);
    float way = min(toHill, min(toHouse, toLake)) + 0.10 * (noise(g * 5.0) - 0.5);
    float trod = smoothstep(0.07, -0.05, way) * (1.0 - rise);
    field = mix(field, vec3(0.25, 0.19, 0.11) * (0.6 + 0.7 * fbm(g * 5.0)), trod);
    // Small flowers in the near grass.
    vec2 fc = g * 3.1 + 40.0;
    vec2 fid = floor(fc);
    vec2 fq = fract(fc) - 0.5 - 0.6 * (vec2(hash(fid), hash(fid + 11.0)) - 0.5);
    float fa = atan(fq.x, fq.y);
    float bloom = length(fq) - 0.13 * (0.6 + 0.4 * abs(cos(fa * 2.5)));
    float fw = fwidth(fc.x) + 1e-4;
    float grows = step(0.62, hash(fid + 5.0)) * step(0.1, way) * (1.0 - rise) * smoothstep(1.5, 4.0, g.y);
    vec3 petal = mix(vec3(0.85, 0.72, 0.45), vec3(0.80, 0.24, 0.28), step(0.5, hash(fid + 8.0)));
    field = mix(field, petal * 0.8, smoothstep(fw, -fw, bloom) * grows);
    vec3 col = mix(field, stone, rise);
    vec3 lit = col * nightlight(vWorld, normalize(mix(n, bump, rise)));

    float edge = smoothstep(2.2 * w, 0.4 * w, abs(r.x - 0.02 - w * 0.4)) * rise * 0.85;
    lit = mix(lit, vec3(1.0, 0.62, 0.22) * (0.10 + 0.55 * dot(nightlight(vWorld, bump), vec3(0.33))), edge * 0.75);

    if (inner) {
      vec3 to = uHearth + vec3(0.0, 0.8, 0.0) - vWorld;
      lit = stone * vec3(1.0, 0.36, 0.10) * 3.2 * uFlicker * uReveal / (1.0 + dot(to, to) * 0.5);
      lit += vec3(1.0, 0.5, 0.15) * edge * 0.12 * uReveal;
    } else if (front) {
      // A gilt frame round the window.
      float f = fwidth(cut) + 1e-4;
      float frame = smoothstep(0.075 + f, 0.075, cut) + smoothstep(0.022 + f, 0.022, abs(cut - 0.145));
      lit = mix(lit, vec3(0.86, 0.46, 0.12) * (0.85 + 0.3 * noise(vWorld.xy * 20.0)), clamp(frame, 0.0, 1.0) * step(0.002, uReveal));
      lit += vec3(1.0, 0.42, 0.10) * exp(-max(cut, 0.0) * 2.4) * 0.12 * uReveal * uFlicker;
    }

    float level = vWorld.y / 0.5;
    float lw = fwidth(level);
    float contour = (1.0 - smoothstep(lw * 0.6, lw * 1.7, abs(fract(level + 0.5) - 0.5))) * step(0.4, vWorld.y);
    vec3 bare = vec3(0.010, 0.012, 0.022) + vec3(1.0, 0.82, 0.5) * contour * 0.42;
    if (front && uReveal > 0.002) bare += vec3(1.0, 0.82, 0.5) * smoothstep(0.05, 0.03, cut) * 0.8;
    if (inner) bare = vec3(0.03, 0.014, 0.01);
    float fade = 1.0 - smoothstep(8.6, 12.2, length(vWorld.xz * vec2(0.86, 1.0)) + 1.2 * (noise(g * 1.4) - 0.5));
    gl_FragColor = vec4(mix(lit, bare, uGhost), fade);
  }`;

/** The ledge the hidden fire burns on. */
export const ledgeFragment = /* glsl */ `
  uniform float uGhost;
  varying vec3 vWorld, vNormal, vLocal;
  ${noise}
  ${nightlight}
  void main() {
    vec2 d = vWorld.xz - uHearth.xz;
    float r = length(d);
    float ember = smoothstep(0.62, 0.92, noise(d * 9.0)) * smoothstep(0.9, 0.2, r);
    vec3 col = vec3(0.30, 0.14, 0.08) * (0.5 + 0.8 * fbm(d * 4.0));
    vec3 lit = col * vec3(1.0, 0.45, 0.14) * 3.4 * uFlicker / (1.0 + r * r * 1.4) + vec3(1.0, 0.28, 0.05) * ember;
    gl_FragColor = vec4(lit * uReveal * (1.0 - uGhost), 1.0);
  }`;

/** Lime-washed walls with a painted frieze, the kind of drawing done by hand in rice paste. */
export const wallFragment = /* glsl */ `
  uniform float uGhost;
  uniform vec3 uTint;
  varying vec3 vWorld, vNormal, vLocal;
  ${noise}
  ${nightlight}
  float px;
  float mark(float d) { return smoothstep(px, -px, d); }
  void main() {
    vec3 n = normalize(vNormal);
    vec2 p = vLocal.xy;
    px = fwidth(p.x) + fwidth(p.y) + 1e-4;
    vec3 col = uTint * (0.62 + 0.6 * fbm(p * 3.0)) * (0.9 + 0.2 * noise(p * 30.0));
    float drawn = 0.0;
    if (abs(vLocal.z) < 5.0 && abs(n.y) < 0.5) {
      float band = p.y - 1.5;
      vec2 q = vec2(fract(p.x * 4.0) - 0.5, band * 4.0);
      drawn = max(drawn, mark((abs(q.x) + abs(q.y) - 0.34) * 0.2) - mark((abs(q.x) + abs(q.y) - 0.18) * 0.2));
      drawn = max(drawn, mark(abs(abs(band) - 0.13) - 0.012));
      vec2 s = vec2(fract(p.x * 1.6) - 0.5, p.y - 0.95) / 1.6 * vec2(1.0, 1.6);
      float a = atan(s.x, s.y);
      float petal = length(s) - 0.15 * (0.55 + 0.45 * abs(cos(a * 4.0)));
      drawn = max(drawn, mark(petal) - mark(petal + 0.025));
      drawn = max(drawn, mark(length(s) - 0.03));
      drawn = max(drawn, mark(abs(p.y - 0.3) - 0.014));
    }
    col = mix(col, vec3(0.95, 0.86, 0.68), drawn * 0.8);
    gl_FragColor = vec4(col * nightlight(vWorld, n) * (1.0 - uGhost), 1.0);
  }`;

export const thatchFragment = /* glsl */ `
  uniform float uGhost;
  varying vec3 vWorld, vNormal, vLocal;
  varying vec2 vUv;
  ${noise}
  ${nightlight}
  void main() {
    vec3 n = normalize(vNormal);
    if (!gl_FrontFacing) n = -n;
    float course = vLocal.y * 5.5 + 0.12 * noise(vec2(vLocal.x * 7.0 + vLocal.z * 7.0, 1.0));
    float straw = noise(vec2((vLocal.x + vLocal.z * 0.7) * 46.0, vLocal.y * 5.0));
    vec3 col = mix(vec3(0.30, 0.19, 0.08), vec3(0.80, 0.58, 0.26), straw) * (0.45 + 0.65 * fract(course));
    vec3 lit = col * nightlight(vWorld, normalize(n + (straw - 0.5) * 0.5));
    gl_FragColor = vec4(lit * (1.0 - uGhost), 1.0);
  }`;

export const claysFragment = /* glsl */ `
  uniform float uGhost, uGlow;
  uniform vec3 uTint;
  varying vec3 vWorld, vNormal, vLocal;
  ${noise}
  ${nightlight}
  void main() {
    vec3 n = normalize(vNormal);
    vec3 view = normalize(cameraPosition - vWorld);
    float rough = noise(vLocal.xy * 17.0 + vLocal.z * 9.0);
    vec3 lit = uTint * (0.7 + 0.5 * rough) * nightlight(vWorld, normalize(n + (rough - 0.5) * 0.2));
    // Hot metal is brightest where it faces you and duller at the rim, with dark scale over it.
    float face = max(0.0, dot(n, view));
    vec3 hot = mix(vec3(0.65, 0.05, 0.01), vec3(1.5, 0.52, 0.10), pow(face, 1.4)) * (0.45 + 0.75 * smoothstep(0.25, 0.6, fbm(vLocal.xy * 5.0 + vLocal.z * 4.0)));
    lit = mix(lit, hot, uGlow);
    gl_FragColor = vec4(mix(lit, hot * 0.6 * uGlow, uGhost), 1.0);
  }`;

export const treeFragment = /* glsl */ `
  uniform float uGhost;
  varying vec3 vWorld, vNormal, vLocal;
  ${noise}
  ${nightlight}
  void main() {
    vec3 n = normalize(vNormal);
    float trunk = step(vLocal.y, 0.46) * step(length(vLocal.xz), 0.12);
    vec2 p = vec2(atan(vLocal.x, vLocal.z) * 8.0, vLocal.y * 23.0);
    p += (vec2(noise(p * 0.8), noise(p * 0.8 + 9.0)) - 0.5) * 1.3;
    vec2 q = fract(p + vec2(mod(floor(p.y), 2.0) * 0.5, 0.0)) - vec2(0.5, 0.15);
    float leaf = smoothstep(0.42, 0.30, length(q * vec2(1.4, 1.0)));
    float crown = smoothstep(0.38, 0.95, vLocal.y);
    vec3 col = mix(vec3(0.012, 0.05, 0.045), mix(vec3(0.05, 0.17, 0.12), vec3(0.17, 0.36, 0.17), crown), leaf * (0.35 + 0.65 * hash(floor(p + vec2(mod(floor(p.y), 2.0) * 0.5, 0.0)))));
    col *= 0.45 + 0.75 * crown;
    col = mix(col, vec3(0.13, 0.08, 0.06), trunk);
    vec3 lit = col * nightlight(vWorld, normalize(n + vec3(q * 0.5, 0.0))) * 1.7;
    gl_FragColor = vec4(lit * (1.0 - uGhost), 1.0);
  }`;

export const lakeFragment = /* glsl */ `
  uniform float uGhost, uTime;
  uniform vec4 uLake;
  varying vec3 vWorld, vNormal, vLocal;
  ${noise}
  ${nightlight}
  float px;
  float mark(float d) { return smoothstep(px, -px, d); }
  void main() {
    vec2 p = vWorld.xz - uLake.xy;
    float shore = length(p / uLake.zw);
    px = fwidth(p.x) + 1e-4;
    vec2 s = vec2(p.x * 2.5, p.y * 5.2 + 0.1 * sin(p.x * 2.0 + uTime * 0.5));
    vec2 q = fract(s + vec2(mod(floor(s.y), 2.0) * 0.5, 0.0)) - vec2(0.5, 0.0);
    float ring = length(q * vec2(1.75, 1.0));
    float w = fwidth(s.y);
    float wave = smoothstep(0.10 + w, 0.04, abs(ring - 0.82)) + 0.6 * smoothstep(0.09 + w, 0.03, abs(ring - 0.5));
    vec3 col = mix(vec3(0.012, 0.05, 0.12), vec3(0.03, 0.14, 0.24), fbm(p * 1.3 + uTime * 0.03));
    col += vec3(0.12, 0.30, 0.48) * wave * 0.42;
    // The Moon's path on the water.
    vec3 view = normalize(cameraPosition - vWorld);
    vec3 n = normalize(vec3((noise(p * vec2(5.0, 14.0) + uTime * 0.3) - 0.5) * 0.22, 1.0, (noise(p * vec2(5.0, 14.0) - uTime * 0.25 + 9.0) - 0.5) * 0.22));
    col += vec3(0.65, 0.78, 1.0) * pow(max(0.0, dot(reflect(-view, n), normalize(vec3(-0.40, 0.34, -0.86)))), 60.0) * 0.8;

    // Lotus leaves near the bank, some with a flower.
    vec2 c = p * 1.9;
    vec2 id = floor(c);
    vec2 o = fract(c) - 0.5 - 0.3 * (vec2(hash(id), hash(id + 4.0)) - 0.5);
    float bank = smoothstep(0.52, 0.72, length((id + 0.5) / 1.9 / uLake.zw));
    float grows = step(0.42, hash(id + 2.0)) * bank;
    float size = 0.30 + 0.12 * hash(id + 8.0);
    float turn = hash(id + 6.0) * 6.28;
    float a = atan(o.y, o.x);
    float notch = smoothstep(0.10, 0.22, abs(mod(a - turn + 3.14159, 6.28318) - 3.14159));
    float pad = (length(o) - size) / 1.9;
    float on = mark(pad) * grows * notch;
    vec3 green = mix(vec3(0.03, 0.16, 0.12), vec3(0.08, 0.32, 0.18), length(o) / size) * (0.8 + 0.4 * abs(sin(a * 7.0)));
    col = mix(col, green * 0.9, on);
    col = mix(col, vec3(0.75, 0.55, 0.22) * 0.6, smoothstep(px * 1.6, 0.0, abs(pad)) * grows * notch * 0.8);
    float petal = (length(o) - size * 0.62 * (0.55 + 0.45 * abs(cos(a * 4.0)))) / 1.9;
    float blooms = step(0.72, hash(id + 5.0)) * grows;
    col = mix(col, mix(vec3(0.95, 0.80, 0.70), vec3(0.75, 0.20, 0.36), length(o) / size * 1.4) * 0.75, mark(petal) * blooms);

    col += vec3(1.0, 0.42, 0.12) * 0.10 * dot(nightlight(vWorld, vec3(0.0, 1.0, 0.0)), vec3(0.2, 0.0, -0.2));
    float rim = smoothstep(0.04, 0.0, abs(shore - 0.985));
    vec3 bare = vec3(0.010, 0.012, 0.022) + vec3(1.0, 0.82, 0.5) * rim * 0.7;
    float edge = smoothstep(1.0, 0.97, shore);
    gl_FragColor = vec4(mix(col, bare, uGhost), edge);
  }`;

/**
 * Smoke and mist are the same cards. `aPuff` is (birth, seed, size, place): place 0 is the
 * plume over the hill, 1 the kitchen's smoke, 2 the mist on the lake.
 */
export const puffVertex = /* glsl */ `
  attribute vec4 aPuff;
  uniform float uTime, uMist;
  uniform vec3 uSummit, uChimney;
  uniform vec4 uLake;
  varying vec2 vUv;
  varying vec3 vWhere;
  varying float vLife, vSeed, vPlace;
  void main() {
    float life = fract(aPuff.x + uTime * (aPuff.w > 0.5 && aPuff.w < 1.5 ? 0.05 : 0.026));
    float s = aPuff.y * 6.2831853;
    vec3 centre;
    float size;
    vec2 shape = vec2(1.0);
    if (aPuff.w < 0.5) {
      // The plume leans with the wind and rolls over on itself as it climbs.
      float curl = life * 7.0 + 0.6 * sin(s);
      vec3 plume = uSummit + vec3(life * 1.2 + life * life * 2.9 + 0.75 * life * sin(curl), life * 3.7 + 0.42 * life * cos(curl), -life * 0.6 + 0.3 * life * sin(s));
      // Mist lies in a belt about the shoulders of the hill and doesn't rise.
      float a = s + uTime * 0.02;
      vec3 belt = uSummit + vec3(cos(a) * 2.7, -1.15 + 0.5 * sin(aPuff.x * 40.0), 0.6 + sin(a) * 2.2);
      centre = mix(plume, belt, uMist);
      size = mix(0.18 + 1.2 * life, 0.85, uMist) * aPuff.z;
      shape = mix(vec2(1.0), vec2(1.8, 0.55), uMist);
      life = mix(life, 0.35 + 0.1 * sin(s * 3.0), uMist);
    } else if (aPuff.w < 1.5) {
      centre = uChimney + vec3(life * 1.1 + 0.14 * sin(life * 9.0 + s), life * 2.5, 0.2 * life * sin(s));
      size = (0.14 + 0.55 * life) * aPuff.z;
    } else {
      float a = s + uTime * 0.03;
      float r = 0.25 + 0.75 * sqrt(aPuff.x);
      centre = vec3(uLake.x + cos(a) * uLake.z * r, 0.22 + 0.32 * fract(aPuff.x * 7.0), uLake.y + sin(a) * uLake.w * r);
      size = 0.8 * aPuff.z;
      shape = vec2(1.9, 0.42);
      life = 0.4;
    }
    vUv = position.xy;
    vLife = life;
    vSeed = aPuff.y;
    vPlace = aPuff.w;
    vWhere = centre;
    vec4 view = viewMatrix * vec4(centre, 1.0);
    view.xy += position.xy * size * shape;
    gl_Position = projectionMatrix * view;
  }`;

export const puffFragment = /* glsl */ `
  uniform float uTime, uMist, uPlume, uGhost;
  uniform vec4 uGild;
  varying vec2 vUv;
  varying vec3 vWhere;
  varying float vLife, vSeed, vPlace;
  ${noise}
  ${nightlight}
  void main() {
    float d = length(vUv);
    float body = fbm(vUv * 1.9 + vSeed * 31.0 + vec2(0.0, -uTime * 0.06));
    float a = smoothstep(0.30, 0.72, body + 0.5 * (1.0 - d) - 0.12) * smoothstep(1.0, 0.35, d);
    float mist = vPlace > 1.5 ? 1.0 : vPlace < 0.5 ? uMist : 0.0;
    float fresh = smoothstep(0.0, 0.10, vLife) * pow(1.0 - vLife, 0.8);
    a *= mix(fresh * 0.62, vPlace > 1.5 ? 0.15 : 0.40, mist);
    if (vPlace < 0.5) a *= mix(uPlume, 1.0, uMist);
    // Light from the moonward side, so each puff has a lit crown and a dark belly.
    float crown = smoothstep(-0.7, 0.8, vUv.y * 0.7 - vUv.x * 0.6 + (body - 0.5) * 1.6);
    vec3 col = mix(vec3(0.07, 0.075, 0.13), vec3(0.42, 0.48, 0.66), crown);
    col = mix(col, mix(vec3(0.16, 0.22, 0.34), vec3(0.62, 0.74, 0.88), crown), mist);
    if (vPlace > 0.5 && vPlace < 1.5) col = mix(col, vec3(0.75, 0.36, 0.15), 0.7 * pow(1.0 - vLife, 3.0));
    if (vPlace < 0.5) col += vec3(1.0, 0.36, 0.10) * uReveal * 0.8 * pow(1.0 - vLife, 5.0);
    // The place being spoken of is picked out in gold.
    float gild = vPlace < 0.5 ? uGild.x : vPlace < 1.5 ? uGild.y : uGild.z;
    float rim = smoothstep(0.0, 0.35, crown) * smoothstep(0.9, 0.45, crown);
    col += vec3(1.0, 0.62, 0.22) * gild * (0.10 + 0.55 * rim);
    gl_FragColor = vec4(mix(col, vec3(0.45, 0.40, 0.30), uGhost * 0.6), a * (1.0 - 0.6 * uGhost));
  }`;

/** Upright cards that turn to face the camera. `aFlame` is (x, y, z, size). */
export const flameVertex = /* glsl */ `
  attribute vec4 aFlame;
  attribute vec2 aSeed;
  uniform float uReveal;
  varying vec2 vUv;
  varying float vSeed, vShown;
  void main() {
    vUv = uv;
    vSeed = aSeed.x;
    vShown = mix(1.0, uReveal, aSeed.y);
    float size = aFlame.w * vShown;
    vec3 side = normalize(cross(vec3(0.0, 1.0, 0.0), cameraPosition - aFlame.xyz));
    vec3 w = aFlame.xyz + side * position.x * size * 0.62 + vec3(0.0, (position.y + 0.5) * size, 0.0);
    gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
  }`;

export const flameFragment = /* glsl */ `
  uniform float uTime, uGhost;
  varying vec2 vUv;
  varying float vSeed, vShown;
  ${noise}
  void main() {
    vec2 p = vec2((vUv.x - 0.5) * 2.0, vUv.y);
    float t = uTime * 1.5 + vSeed * 17.0;
    float lick = fbm(vec2(p.x * 1.6 + vSeed * 9.0, p.y * 1.7 - t)) - 0.47;
    float fine = noise(vec2(p.x * 6.0 + vSeed * 5.0, p.y * 4.2 - t * 1.9)) - 0.5;
    p.x += (lick * 1.5 + fine * 0.28) * smoothstep(0.0, 0.8, p.y);
    float width = 0.62 * pow(max(0.0, 1.0 - p.y), 0.72) * smoothstep(-0.12, 0.22, p.y);
    float tongues = 1.0 - abs(p.x) / max(width, 1e-3) + (lick * 1.6 + fine * 0.6) * p.y * 1.3;
    float a = smoothstep(0.0, 0.42, tongues) * smoothstep(1.0, 0.72, p.y) * smoothstep(0.0, 0.05, p.y);
    float heat = clamp(tongues * 1.15 - p.y * 0.62 + 0.10, 0.0, 1.0);
    vec3 col = mix(vec3(0.42, 0.04, 0.008), vec3(0.82, 0.20, 0.02), smoothstep(0.05, 0.5, heat));
    col = mix(col, vec3(0.95, 0.50, 0.12), smoothstep(0.45, 0.95, heat));
    gl_FragColor = vec4(col, a * mix(0.7, 0.45, uGhost) * step(0.01, vShown));
  }`;

/** A flame, or a curl of smoke, drawn in dotted gold: what is claimed and not yet shown. */
export const claimVertex = /* glsl */ `
  uniform float uSize;
  varying vec2 vP;
  void main() {
    vP = position.xy;
    vec4 view = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
    view.xy += position.xy * uSize;
    gl_Position = projectionMatrix * view;
  }`;

export const claimFragment = /* glsl */ `
  uniform float uTime, uShown, uSmoke;
  varying vec2 vP;
  void main() {
    vec2 p = vP;
    float f;
    float along;
    float ends = 0.0;
    if (uSmoke > 0.5) {
      float t = clamp(p.y * 0.5 + 0.5, 0.0, 1.0);
      f = p.x - 0.42 * sin(t * 7.5) * (0.35 + t);
      ends = step(0.86, abs(p.y));
      along = t * 13.0;
    } else {
      // A drop drawn out to a leaning point.
      p.y += 0.3;
      p.x -= 0.24 * p.y * p.y * step(0.0, p.y);
      float up = max(p.y, 0.0);
      f = length(vec2(p.x * (1.0 + 0.9 * up * up), p.y * mix(1.0, 0.46, step(0.0, p.y)))) - 0.44;
      along = atan(p.x, -p.y * mix(1.0, 0.4, step(0.0, p.y))) * 3.5;
    }
    // Dividing by the slope keeps the line one width all the way round.
    float slope = length(vec2(dFdx(f), dFdy(f))) / max(fwidth(vP.y), 1e-5);
    float d = abs(f) / max(slope, 0.2) + ends;
    float px = fwidth(vP.y);
    float dash = smoothstep(0.28, 0.20, abs(fract(along - uTime * 0.12) - 0.5));
    float a = smoothstep(0.022 + px, 0.012, d) * dash + 0.16 * exp(-d * 9.0) * step(d, 0.9);
    a *= uShown * (0.85 + 0.15 * sin(uTime * 1.7));
    gl_FragColor = vec4(vec3(1.0, 0.70, 0.28) * a * 1.4, a);
  }`;

/** Moonlit ranges, each paler and further than the last, ending in open sky. */
export const rangesFragment = /* glsl */ `
  uniform float uGhost;
  varying vec3 vWorld;
  ${noise}
  void main() {
    float a = atan(vWorld.x, -vWorld.z);
    vec3 col = vec3(0.0);
    float cover = 0.0;
    for (int i = 0; i < 4; i++) {
      float f = float(i);
      float crest = 1.0 + 2.1 * (3.0 - f) * 0.62
        + 2.4 * noise(vec2(a * (3.0 + f * 1.6) + f * 17.0, f))
        + 0.6 * noise(vec2(a * (17.0 + f * 5.0), f + 5.0));
      float h = vWorld.y - crest;
      float on = smoothstep(0.05, -0.05, h);
      vec3 tone = mix(vec3(0.050, 0.068, 0.155), vec3(0.010, 0.014, 0.034), f / 3.0);
      tone += vec3(0.06, 0.08, 0.15) * smoothstep(-3.2, 0.0, h) * (1.0 - f / 4.5);
      tone += vec3(0.24, 0.20, 0.15) * smoothstep(0.10, 0.0, abs(h + 0.03)) * 0.35;
      col = mix(col, tone, on);
      cover = max(cover, on);
    }
    float haze = exp(-max(0.0, vWorld.y - 3.0) * 0.16) * 0.55;
    vec3 sky = mix(vec3(0.05, 0.06, 0.16), vec3(0.16, 0.13, 0.26), haze);
    gl_FragColor = vec4(mix(sky, col, cover), max(cover, haze) * (1.0 - uGhost));
  }`;

export const plainFragment = /* glsl */ `
  uniform float uGhost;
  varying vec3 vWorld;
  ${noise}
  void main() {
    float r = length(vWorld.xz);
    vec3 col = mix(vec3(0.010, 0.022, 0.024), vec3(0.030, 0.040, 0.085), smoothstep(10.0, 46.0, r));
    gl_FragColor = vec4(col * (0.7 + 0.6 * fbm(vWorld.xz * vec2(0.4, 1.0))), 1.0 - uGhost);
  }`;
