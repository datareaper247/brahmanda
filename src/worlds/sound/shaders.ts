import { readGlyph } from '../shared/glyphs';

const noise = /* glsl */ `
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),
               mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }`;

/** The vault as a strip that can be bent into an arch or pulled out straight. */
const bend = /* glsl */ `
  uniform float uAngle, uHalf, uTop;
  vec2 bend(float s, float rise) {
    float r = uHalf / uAngle;
    float a = uAngle * s;
    return vec2(sin(a) * (r + rise), uTop - r * (1.0 - cos(a)) + cos(a) * rise);
  }`;

const gold = /* glsl */ `
  const vec3 GOLD = vec3(1.0, 0.56, 0.16);
  float line(float d, float w) {
    float px = fwidth(d) + 1e-5;
    return smoothstep(w + px, w - px, abs(d)) * min(1.0, 2.2 * w / px + 0.25);
  }
  float inside(float d) {
    float px = fwidth(d) + 1e-5;
    return smoothstep(px, -px, d);
  }`;

/** `position` holds (across, rise). Used for the painted wall and the moulding. */
export const vaultVertex = /* glsl */ `
  uniform float uMix, uRoll, uDepth;
  varying vec2 vAt, vPlace;
  ${bend}
  void main() {
    float rise = position.y * (1.0 - uRoll * uMix);
    vAt = vec2(position.x, position.y);
    vPlace = bend(position.x, rise);
    float bulge = uDepth * sqrt(max(0.0, 1.0 - pow(position.z, 2.0)));
    gl_Position = projectionMatrix * modelViewMatrix * vec4(vPlace, bulge - 0.35, 1.0);
  }`;

export const wallFragment = /* glsl */ `
  uniform float uMix, uGhost, uTime;
  uniform vec2 uLamp;
  uniform vec3 uPlaces[5];
  uniform float uChosen[5];
  varying vec2 vAt, vPlace;
  ${noise}
  ${gold}

  void main() {
    float r = 6.1 + vAt.y;
    float lane = clamp((vAt.x + 1.0) * 2.5, 0.0, 4.999);
    int bay = int(lane);
    float across = (fract(lane) - 0.5) * 0.4 * 1.72 * r;
    float halfBay = 0.2 * 1.72 * r;

    // Rows of overlapping scales, the way a painter fills a ground.
    float row = r * 2.6;
    float n = floor(row);
    float beat = vAt.x * 60.0 + mod(n, 2.0) * 0.5;
    vec2 cell = vec2((fract(beat) - 0.5) * 2.0, fract(row));
    float scale = length(vec2(cell.x, (cell.y - 0.1) * 1.15)) - 0.98;
    float vein = line(scale, 0.02) + 0.5 * line(scale + 0.3, 0.012);
    float grain = noise(vPlace * 34.0);

    vec3 pigment = uPlaces[0];
    float chosen = uChosen[0];
    if (bay == 1) { pigment = uPlaces[1]; chosen = uChosen[1]; }
    if (bay == 2) { pigment = uPlaces[2]; chosen = uChosen[2]; }
    if (bay == 3) { pigment = uPlaces[3]; chosen = uChosen[3]; }
    if (bay == 4) { pigment = uPlaces[4]; chosen = uChosen[4]; }

    float toLamp = length(vPlace - uLamp);
    float fall = 1.0 / (1.0 + toLamp * toLamp * 0.075);
    float shade = 0.5 + 0.5 * smoothstep(-0.9, 0.3, scale) * step(scale, 0.0);
    vec3 col = pigment * (0.05 + 0.38 * chosen) * (0.75 + 0.5 * grain) * (0.55 + 0.7 * shade);
    col *= 0.4 + 1.3 * fall;
    col += GOLD * vein * (0.035 + 0.16 * fall) * (0.4 + 0.9 * chosen);
    col += vec3(1.0, 0.45, 0.15) * exp(-toLamp * 0.95) * 0.16;

    // Gold ribs part the five places, thin gold rings the four degrees of contact.
    float rib = halfBay - abs(across);
    float ribs = max(line(rib, 0.035), 0.7 * line(rib - 0.085, 0.008));
    float rings = 0.0;
    rings = max(rings, line(r - 4.5, 0.012));
    rings = max(rings, line(r - 3.66, 0.012));
    rings = max(rings, line(r - 2.85, 0.012));
    rings = max(rings, line(r - 1.86, 0.02));
    float metal = max(ribs, rings) * step(1.84, r);
    col = mix(col, GOLD * (0.16 + 1.0 * fall) * (0.75 + 0.5 * grain), metal);

    float fade = smoothstep(0.7, 2.2, r) * (1.0 - smoothstep(0.35, 0.9, uMix));
    // The wall ends softly at throat and lips. The mouth is open there.
    fade *= smoothstep(1.0, 0.985, abs(vAt.x));
    float drawn = max(line(rib, 0.012) * step(1.86, r), 0.45 * rings);
    vec4 bare = vec4(vec3(0.85, 0.68, 0.42), drawn * 0.75);
    gl_FragColor = mix(vec4(col, 0.96), bare, uGhost);
    gl_FragColor.a *= fade;
  }`;

export const mouldingFragment = /* glsl */ `
  uniform float uMix, uGhost, uTime;
  uniform vec2 uLamp;
  uniform vec3 uPlaces[5];
  varying vec2 vAt, vPlace;
  ${noise}
  ${gold}

  void main() {
    float y = vAt.y; // 0 to 0.62
    float grain = noise(vPlace * 21.0);
    float beads = vAt.x * 75.0;
    vec2 b = vec2(fract(beads) - 0.5, (y - 0.085) / 0.28);
    float bead = length(b) - 0.36;
    float jewels = vAt.x * 12.5 + 0.5;
    float nth = floor(jewels);
    vec2 j = vec2((fract(jewels) - 0.5) * 1.68, (y - 0.33) * 2.0);
    float a = atan(j.y, j.x);
    float bloom = length(j) - 0.25 * (0.78 + 0.22 * abs(cos(a * 4.0)));
    float leaf = abs(j.y) * 1.7 + pow(abs(abs(j.x) - 0.56) * 3.2, 1.6) - 0.36;

    float light = 0.45 + 0.55 * smoothstep(0.0, 0.3, y) * smoothstep(0.62, 0.4, y);
    vec2 toLamp = vPlace - uLamp;
    float fall = mix(1.0 / (1.0 + dot(toLamp, toLamp) * 0.028), 0.62, uMix);
    vec3 col = vec3(0.09, 0.025, 0.04);
    col = mix(col, vec3(0.05, 0.34, 0.24), inside(leaf));
    col = mix(col, mix(vec3(0.72, 0.1, 0.07), vec3(1.0, 0.82, 0.6), smoothstep(-0.28, 0.0, bloom)), inside(bloom));
    float metal = max(line(bloom, 0.03), line(leaf, 0.025));
    metal = max(metal, inside(length(j) - 0.07));
    metal = max(metal, inside(bead));
    metal = max(metal, max(line(y - 0.18, 0.012), line(y - 0.48, 0.014)));
    metal = max(metal, smoothstep(0.54, 0.56, y));
    float round = 1.0 - smoothstep(-0.36, 0.0, bead) * 0.6;
    col = mix(col, GOLD * (0.55 + 0.7 * grain) * round, metal);
    col *= light * (0.25 + 1.9 * fall);
    float drawn = max(line(y - 0.02, 0.012), line(y - 0.6, 0.012));
    gl_FragColor = mix(vec4(col, 1.0), vec4(vec3(0.85, 0.68, 0.42), drawn * 0.8), uGhost);
  }`;

/** Flames round the outside of the arch, like the halo cast behind a bronze. */
export const crownVertex = /* glsl */ `
  attribute vec3 flame; // across, height, seed
  uniform float uTime, uMix;
  varying vec2 vP;
  varying float vSeed, vFall;
  uniform vec2 uLamp;
  ${bend}
  void main() {
    vP = vec2(position.x * 2.0, position.y + 0.5);
    vSeed = flame.z;
    vec2 base = bend(flame.x, 0.56);
    vec2 up = normalize(bend(flame.x, 1.56) - base);
    vec2 side = vec2(up.y, -up.x);
    float high = flame.y * mix(1.0, 0.7, uMix) * (1.0 + 0.05 * sin(uTime * 1.7 + vSeed * 40.0));
    float sway = 0.09 * sin(uTime * 1.1 + vSeed * 17.0) * vP.y * vP.y;
    float wide = 0.62 * uHalf / 10.49;
    vec2 at = base + up * vP.y * high + side * (position.x * wide + sway);
    vFall = 1.0 / (1.0 + dot(at - uLamp, at - uLamp) * 0.02);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(at, -0.3 - 0.1 * step(0.5, fract(vSeed * 2.0)), 1.0);
  }`;

export const crownFragment = /* glsl */ `
  uniform float uGhost;
  varying vec2 vP;
  varying float vSeed, vFall;
  ${gold}
  void main() {
    float y = vP.y;
    // Curled at the tip, like a painted flame.
    float x = vP.x + 0.42 * sin(y * 3.6) * y * (vSeed > 0.5 ? 1.0 : -1.0);
    float wide = 0.92 * pow(max(0.0, 1.0 - y), 0.85) * (0.72 + 0.5 * sin(3.14159 * min(1.0, y * 1.25 + 0.12)));
    float d = abs(x) - wide;
    vec3 col = mix(vec3(0.5, 0.05, 0.03), vec3(0.85, 0.26, 0.04), smoothstep(0.85, 0.05, y));
    col = mix(col, vec3(0.95, 0.52, 0.12), inside(d + 0.45) * (1.0 - y));
    float rim = max(line(d + 0.05, 0.06), 0.6 * line(d + 0.42, 0.03));
    col = mix(col * 0.75, GOLD * 1.05, rim) * (0.2 + 0.95 * vFall);
    gl_FragColor = vec4(col, inside(d) * (1.0 - uGhost));
    if (gl_FragColor.a < 0.01) discard;
  }`;

export const tileVertex = /* glsl */ `
  attribute vec4 seatFrom, seatTo; // x, y, z, turn
  attribute vec4 size; // width and height in the mouth, then on the string
  attribute vec4 look; // letter cell, latin cell, colour, kind
  attribute vec4 traits; // voiced, breath, nasal, place in the order
  attribute vec2 lit;
  uniform float uMix, uLitMix;
  uniform vec3 uPlaces[6];
  varying vec2 vP, vSize, vAt;
  varying vec4 vLook, vTraits;
  varying float vRound, vLit, vTurn;
  varying vec3 vPigment;

  void main() {
    // The strings fill one after another, first sūtra first.
    float k = clamp(uMix * 1.7 - traits.w * 0.7, 0.0, 1.0);
    k = k * k * (3.0 - 2.0 * k);
    vSize = mix(size.xy, size.zw, k);
    float stop = step(size.x * 1.2, size.y);
    vRound = mix(1.0 - stop, 1.0, k);
    vTurn = mix(seatFrom.w, seatTo.w, k);
    vP = position.xy * (vSize + 0.5);
    float c = cos(vTurn), s = sin(vTurn);
    vec3 at = mix(seatFrom.xyz, seatTo.xyz, k);
    at.z += sin(k * 3.14159) * (1.0 + 1.5 * fract(traits.w * 7.3));
    vAt = at.xy + mat2(c, s, -s, c) * vP;
    vLook = look;
    vTraits = traits;
    vLit = mix(lit.x, lit.y, uLitMix);
    vPigment = uPlaces[int(look.z + 0.5)];
    gl_Position = projectionMatrix * modelViewMatrix * vec4(vAt, at.z, 1.0);
    if (min(vSize.x, vSize.y) < 0.02) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  }`;

export const tileFragment = /* glsl */ `
  uniform float uGhost, uTime, uMix;
  uniform vec2 uLamp;
  varying vec2 vP, vSize, vAt;
  varying vec4 vLook, vTraits;
  varying float vRound, vLit, vTurn;
  varying vec3 vPigment;
  ${readGlyph}
  ${noise}
  ${gold}

  // A cusped niche standing on its foot, pointing away from the middle of the mouth.
  float niche(vec2 p, vec2 size) {
    float w = size.x * 0.5;
    float spring = size.y * 0.5 - w * 1.25;
    vec2 q = p - vec2(0.0, spring);
    if (q.y < 0.0) return max(abs(p.x) - w, -p.y - size.y * 0.5);
    float a = atan(q.x, q.y);
    return length(q) - w * (0.93 + 0.3 * exp(-abs(a) * 3.4) + 0.07 * abs(cos(a * 3.5)));
  }
  float medal(vec2 p, float r) {
    float a = atan(p.x, p.y);
    return length(p) - r * (0.9 + 0.1 * abs(cos(a * 8.0)));
  }

  void main() {
    float marker = step(2.5, vLook.w);
    float vowel = step(1.5, vLook.w) * (1.0 - marker);
    float w = min(vSize.x, vSize.y);
    float d = mix(niche(vP, vSize), medal(vP, w * 0.5), vRound);
    float within = inside(d);

    float c = cos(vTurn), s = sin(vTurn);
    vec2 upright = mat2(c, s, -s, c) * vP;
    vec2 at = upright + vec2(0.0, -0.07 * w);
    vec2 seen = glyph(vLook.x, at / (w * mix(1.02, 0.94, vRound)));
    vec2 roman = glyph(vLook.y, (upright + vec2(0.0, w * mix(0.37, 0.285, vRound))) / (w * 0.4)) * (1.0 - marker);

    vec2 toLamp = uLamp - vAt;
    float fall = mix(1.0 / (1.0 + dot(toLamp, toLamp) * 0.04), 0.62, uMix);
    vec2 facing = normalize(toLamp + 1e-4) * mat2(c, s, -s, c);
    float grain = noise(vAt * 30.0);
    float heart = exp(-dot(upright, upright) / (w * w) * 5.0);

    // Voiced letters glow from inside. Unvoiced ones stay dark at the heart.
    vec3 deep = vPigment * vPigment * 0.32;
    vec3 col = mix(deep, vPigment * 0.9, mix(0.28 + 0.3 * smoothstep(-0.35, 0.0, d / w), 0.35 + 0.95 * heart, vTraits.x));
    // Breath: rays going out from the letter. A nasal: a second ring.
    float rays = pow(0.5 + 0.5 * cos(atan(upright.x, upright.y) * 18.0), 3.0);
    col += vPigment * vTraits.y * rays * smoothstep(0.12, 0.4, length(upright) / w) * 0.75;
    float ring = vTraits.z * line(d + w * 0.17, w * 0.012);
    col = mix(col, vec3(0.86, 0.66, 0.38) * (0.42 + 0.34 * heart), vowel);
    col = mix(col, GOLD * (0.25 + 0.4 * heart), marker);
    col *= 0.84 + 0.32 * grain;

    vec3 light = vec3(1.2, 0.92, 0.66) * (0.3 + 0.85 * fall) + vec3(0.08, 0.11, 0.22);
    float slope = clamp(dot(vec2(dFdx(d), dFdy(d)), facing) * 60.0, -1.0, 1.0);
    float rim = max(line(d + w * 0.03, w * 0.03), 0.8 * line(d + w * 0.105, w * 0.008));
    rim = max(rim, ring);
    vec3 metal = GOLD * (0.62 + 0.5 * grain) * (1.0 + 0.35 * slope);

    vec3 ink = mix(vec3(1.0, 0.95, 0.85), vec3(0.2, 0.025, 0.045), vowel);
    ink = mix(ink, vec3(0.16, 0.05, 0.02), marker);
    // A soft shadow under each letter lifts it off the enamel.
    col *= 1.0 - 0.5 * smoothstep(0.0, 0.5, seen.g) * (1.0 - vowel);
    col = mix(col, metal, rim);
    col = mix(col, ink, smoothstep(0.3, 0.6, seen.r));
    col = mix(col, mix(ink, vec3(1.0, 0.74, 0.42), (1.0 - vowel) * 0.6), smoothstep(0.25, 0.6, roman.r));
    col *= light;

    float dim = min(1.0, vLit);
    float bright = max(0.0, vLit - 1.0);
    col *= mix(0.17, 1.0, dim) * (1.0 + 0.28 * bright * (1.0 - vowel));
    float halo = exp(-max(d, 0.0) * 9.0) * (1.0 - within) * smoothstep(0.25, 0.12, d);
    vec3 glow = mix(vPigment, vec3(1.0, 0.7, 0.35), 0.5);
    vec4 painted = vec4(mix(glow, col, within), max(within, halo * (0.12 * dim * vTraits.x + 0.36 * bright)));

    float written = max(smoothstep(0.3, 0.6, seen.r), smoothstep(0.25, 0.6, roman.r) * 0.7);
    vec3 pale = mix(vec3(0.95, 0.9, 0.8), vec3(1.0, 0.68, 0.3), marker);
    vec4 bare = vec4(pale * mix(0.3, 1.0, dim), written);
    gl_FragColor = mix(painted, bare, uGhost);
    if (gl_FragColor.a < 0.01) discard;
  }`;

export const cordVertex = /* glsl */ `
  attribute vec4 cord; // x, top, bottom, order
  uniform float uMix, uGhost;
  varying float vV, vLong;
  void main() {
    float k = clamp(uMix * 1.7 - cord.w * 0.7, 0.0, 1.0);
    vV = position.y + 0.5;
    vLong = (cord.y - cord.z) * k;
    // In the bare view the cord moves aside, since nothing hides it behind the letters.
    vec3 at = vec3(cord.x - 0.42 * uGhost + position.x * mix(0.09, 0.022, uGhost), cord.y - vV * vLong, 0.1);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(at, 1.0);
    if (k <= 0.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  }`;

export const cordFragment = /* glsl */ `
  uniform float uGhost;
  varying float vV, vLong;
  void main() {
    float twist = 0.6 + 0.4 * sin(vV * vLong * 70.0);
    vec3 col = mix(vec3(0.75, 0.38, 0.1) * twist, vec3(0.6, 0.48, 0.3), uGhost);
    gl_FragColor = vec4(col, 1.0);
  }`;

/** The lamp's flame stands in for the tongue and leans to the chosen place. */
export const flameVertex = /* glsl */ `
  uniform vec2 uLamp, uTip;
  uniform float uTime, uMix;
  varying vec2 vP;
  void main() {
    float v = position.y + 0.5;
    vP = vec2(position.x * 2.0, v);
    vec2 base = uLamp - vec2(0.0, 0.62);
    vec2 middle = vec2(base.x * 0.5 + uTip.x * 0.12, base.y + 0.55 * length(uTip - base));
    vec2 at = mix(mix(base, middle, v), mix(middle, uTip, v), v);
    vec2 along = normalize(mix(middle - base, uTip - middle, v));
    float wide = 0.62 + 0.05 * sin(uTime * 2.1);
    at += vec2(along.y, -along.x) * (position.x * wide * 2.0 + 0.09 * v * sin(uTime * 2.6 + v * 5.0));
    gl_Position = projectionMatrix * modelViewMatrix * vec4(at, 0.12, 1.0);
    if (uMix > 0.5) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  }`;

export const flameFragment = /* glsl */ `
  uniform float uMix, uGhost, uTime;
  varying vec2 vP;
  ${gold}
  void main() {
    float y = vP.y;
    float wide = pow(max(0.0, 1.0 - y), 0.8) * (0.32 + 0.68 * smoothstep(0.0, 0.26, y));
    float d = abs(vP.x) - wide;
    float core = inside(abs(vP.x) - wide * 0.5 * (1.0 - y * 0.6));
    vec3 col = mix(vec3(1.0, 0.36, 0.06), vec3(0.78, 0.1, 0.05), smoothstep(0.25, 1.0, y));
    col = mix(col, vec3(1.1, 0.72, 0.28), core * (1.0 - 0.75 * y));
    col = mix(col, GOLD * 1.15, line(d + 0.05, 0.035));
    float strand = 0.5 + 0.5 * sin(vP.x / max(wide, 0.05) * 7.0 + y * 6.0);
    col *= 0.86 + 0.22 * strand;
    gl_FragColor = vec4(col, inside(d) * (1.0 - uGhost) * (1.0 - smoothstep(0.0, 0.4, uMix)));
    if (gl_FragColor.a < 0.01) discard;
  }`;
