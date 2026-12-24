export const noise = /* glsl */ `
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

/** Light from the fire, with a little moonlight so nothing goes fully black. */
const firelight = /* glsl */ `
  uniform vec3 uFire;
  uniform float uFlicker;
  vec3 firelight(vec3 at, vec3 n) {
    vec3 to = uFire - at;
    float d = dot(to, to);
    float warm = max(0.0, dot(n, normalize(to)) * 0.75 + 0.25) / (1.9 + d * 0.052);
    float moon = max(0.0, dot(n, normalize(vec3(-0.5, 0.8, 0.45))));
    return vec3(1.0, 0.56, 0.25) * warm * 5.4 * uFlicker + vec3(0.20, 0.28, 0.62) * moon * 0.42;
  }`;

const worldVertex = /* glsl */ `
  varying vec3 vWorld, vNormal;
  varying vec2 vUnit;
  varying float vTop;
  void main() {
    vTop = normal.y;
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorld = world.xyz;
    vNormal = normalize(mat3(modelMatrix) * normal);
    vUnit = position.xz;
    gl_Position = projectionMatrix * viewMatrix * world;
  }`;

export const earthVertex = worldVertex;

/** Swept earth around the altar ground, fading into the dark. */
export const earthFragment = /* glsl */ `
  uniform float uGhost, uReach;
  varying vec3 vWorld, vNormal;
  varying vec2 vUnit;
  ${noise}
  ${firelight}
  void main() {
    vec2 p = vWorld.xz;
    float r = length(p * vec2(0.92, 1.0));
    float clod = fbm(p * 1.7);
    float grain = noise(p * 34.0);
    // Broom marks in slow arcs around the fire.
    float sweep = 0.5 + 0.5 * sin(length(p - uFire.xz + 1.4 * vec2(noise(p * 0.6), noise(p * 0.6 + 9.0))) * 26.0);
    vec3 n = normalize(vec3((noise(p * 9.0) - 0.5) * 0.55, 1.0, (noise(p * 9.0 + 40.0) - 0.5) * 0.55));
    vec3 col = mix(vec3(0.13, 0.065, 0.045), vec3(0.34, 0.18, 0.105), clod);
    col *= 0.82 + 0.16 * sweep + 0.22 * (grain - 0.5);
    vec3 lit = col * firelight(vWorld, n);
    float fade = 1.0 - smoothstep(uReach * 0.62, uReach, r + 1.6 * (clod - 0.5));
    gl_FragColor = vec4(lit * (1.0 - uGhost), fade * (1.0 - uGhost));
  }`;

export const slabVertex = worldVertex;

/**
 * The altar ground and the piece cut from it. One grid square is one square unit,
 * drawn in the slab's own coordinates so the squares travel with the piece.
 */
export const slabFragment = /* glsl */ `
  uniform vec3 uTint, uUnder;
  uniform float uGhost, uUnitSize, uLift;
  varying vec3 vWorld, vNormal;
  varying vec2 vUnit;
  varying float vTop;
  ${noise}
  ${firelight}
  float ruled(vec2 p, float width) {
    vec2 w = fwidth(p) + 1e-5;
    vec2 d = abs(fract(p + 0.5) - 0.5) / w;
    return 1.0 - smoothstep(width, width + 1.1, min(d.x, d.y));
  }
  void main() {
    vec2 unit = vUnit / uUnitSize;
    vec3 n = normalize(vNormal);
    float flat_ = smoothstep(0.7, 0.9, abs(n.y));
    vec3 view = normalize(cameraPosition - vWorld);
    vec3 lift = vec3((noise(unit * 2.3) - 0.5) * 0.22, 0.0, (noise(unit * 2.3 + 50.0) - 0.5) * 0.22);
    // The underside is another colour, so you can see that the piece has been turned over.
    vec3 base = vTop > -0.5 ? uTint : uUnder;
    float plaster = fbm(unit * 0.55);
    float straw = noise(vec2(unit.x * 1.2 + unit.y * 7.0, unit.y * 1.2 - unit.x * 7.0));
    vec3 col = base * (0.38 + 0.95 * plaster + 0.26 * straw);
    float check = mod(floor(unit.x) + floor(unit.y), 2.0);
    col *= 0.93 + 0.13 * check;
    vec3 lit = col * firelight(vWorld, normalize(n + lift));
    vec3 to = normalize(uFire - vWorld);
    lit += vec3(1.0, 0.6, 0.28) * pow(max(0.0, dot(reflect(-to, normalize(n + lift * 0.5)), view)), 18.0) * 0.22 * uFlicker;
    float fine = ruled(unit, 0.0) * flat_;
    float third = ruled(unit / 3.0, 0.2) * flat_;
    lit += vec3(1.0, 0.64, 0.30) * (fine * 0.04 + third * 0.095) * (0.5 + 0.5 * uFlicker);
    lit += base * uLift * 0.22;
    vec3 bare = vec3(0.020, 0.019, 0.026) + vec3(1.0, 0.86, 0.55) * (fine * 0.09 + third * 0.13 + uLift * 0.05);
    gl_FragColor = vec4(mix(lit, bare, uGhost), 1.0);
  }`;

/** Cords and pegs: hot at the core, twisted along their length. */
export const cordFragment = /* glsl */ `
  uniform vec3 uTint;
  uniform float uTime, uGhost, uPower;
  varying vec2 vUv;
  varying vec3 vWorld, vNormal;
  void main() {
    float facing = max(0.0, dot(normalize(vNormal), normalize(cameraPosition - vWorld)));
    float twist = 0.5 + 0.5 * sin(vUv.x * 520.0 + vUv.y * 6.2831853);
    float pulse = 0.88 + 0.12 * sin(uTime * 1.4 + vUv.x * 9.0);
    vec3 col = uTint * (0.75 + 0.75 * facing) * (0.9 + 0.12 * twist) * pulse * uPower;
    vec3 bare = uTint * 0.85 * min(1.0, uPower);
    gl_FragColor = vec4(mix(col, bare, uGhost), 1.0);
  }`;

export const cordVertex = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vWorld, vNormal;
  void main() {
    vUv = uv;
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorld = world.xyz;
    vNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * world;
  }`;

/** Upright cards that turn about the vertical to face the camera. */
export const flameVertex = /* glsl */ `
  attribute vec4 place;
  attribute float seed;
  varying float vCalm;
  varying vec2 vUv;
  varying float vSeed;
  void main() {
    vUv = uv;
    vSeed = seed;
    vCalm = smoothstep(0.8, 0.4, place.w);
    vec3 base = (modelMatrix * vec4(place.xyz, 1.0)).xyz;
    vec3 side = normalize(cross(vec3(0.0, 1.0, 0.0), cameraPosition - base));
    // Seen from above a card foreshortens to nothing, so lean it back a little.
    vec3 up = normalize(mix(vec3(0.0, 1.0, 0.0), cross(normalize(cameraPosition - base), side), 0.35));
    vec3 world = base + side * position.x * place.w * 0.62 + up * (position.y + 0.5) * place.w;
    gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.0);
  }`;

export const flameFragment = /* glsl */ `
  uniform float uTime, uShow;
  varying vec2 vUv;
  varying float vSeed, vCalm;
  ${noise}
  void main() {
    vec2 p = vec2((vUv.x - 0.5) * 2.0, vUv.y);
    float t = uTime * 1.5 + vSeed * 17.0;
    float wild = 1.0 - 0.8 * vCalm;
    float lick = (fbm(vec2(p.x * 1.6 + vSeed * 9.0, p.y * 1.7 - t)) - 0.47) * wild;
    float fine = noise(vec2(p.x * 6.0 + vSeed * 5.0, p.y * 4.2 - t * 1.9)) - 0.5;
    fine *= wild;
    p.x += (lick * 1.5 + fine * 0.28) * smoothstep(0.0, 0.8, p.y);
    float width = 0.62 * pow(max(0.0, 1.0 - p.y), 0.72) * smoothstep(-0.12, 0.22, p.y);
    float body = 1.0 - abs(p.x) / max(width, 1e-3);
    float tongues = body + (lick * 1.6 + fine * 0.6) * p.y * 1.3;
    float a = smoothstep(0.0, 0.42, tongues) * smoothstep(1.0, 0.72, p.y) * smoothstep(0.0, 0.05, p.y);
    float heat = clamp(tongues * 1.25 - p.y * 0.62 + 0.18, 0.0, 1.0);
    vec3 col = mix(vec3(0.62, 0.075, 0.012), vec3(1.0, 0.36, 0.05), smoothstep(0.05, 0.45, heat));
    col = mix(col, vec3(1.0, 0.76, 0.30), smoothstep(0.42, 0.85, heat));
    col = mix(col, vec3(1.0, 0.95, 0.76), smoothstep(0.82, 1.0, heat));
    gl_FragColor = vec4(col * mix(1.0, 1.25, vCalm), a * mix(0.62, 0.95, vCalm) * uShow);
  }`;

export const emberVertex = /* glsl */ `
  attribute vec4 fate;
  uniform float uTime, uRatio;
  uniform vec3 uFire;
  varying float vHeat;
  void main() {
    // fate is (birth, speed, drift angle, size). Each ember repeats its own rise.
    float life = fract(uTime * fate.y * 0.11 + fate.x);
    float height = life * (3.4 + 3.2 * fate.y);
    float curl = sin(uTime * 0.9 + fate.x * 40.0 + life * 7.0);
    float spread = 0.22 + life * (0.7 + 1.5 * fate.w);
    vec3 p = uFire + vec3(cos(fate.z) * spread + curl * 0.22 * life - life * life * 0.9, height - 0.5, sin(fate.z) * spread + curl * 0.16 * life);
    vHeat = smoothstep(0.0, 0.06, life) * pow(1.0 - life, 1.4);
    vec4 view = viewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * view;
    gl_PointSize = clamp((0.4 + fate.w) * 46.0 / -view.z, 1.2, 9.0) * uRatio;
  }`;

export const emberFragment = /* glsl */ `
  uniform float uShow;
  varying float vHeat;
  void main() {
    float a = smoothstep(0.5, 0.05, length(gl_PointCoord - 0.5)) * vHeat * uShow;
    gl_FragColor = vec4(mix(vec3(1.0, 0.20, 0.04), vec3(1.0, 0.74, 0.34), vHeat) * 1.7 * a, a);
  }`;

export const smokeVertex = /* glsl */ `
  attribute vec4 fate;
  uniform float uTime;
  uniform vec3 uFire;
  varying vec2 vUv;
  varying float vLife, vSeed;
  void main() {
    float life = fract(uTime * 0.045 * fate.y + fate.x);
    vec3 centre = uFire + vec3(-life * 2.6 + sin(fate.z) * 0.4 * life, 0.7 + life * 7.5, -life * 1.2 + cos(fate.z) * 0.5 * life);
    vec4 view = viewMatrix * vec4(centre, 1.0);
    view.xy += position.xy * (0.55 + 2.4 * life) * fate.w;
    vUv = position.xy;
    vLife = life;
    vSeed = fate.z;
    gl_Position = projectionMatrix * view;
  }`;

export const smokeFragment = /* glsl */ `
  uniform float uShow, uTime;
  varying vec2 vUv;
  varying float vLife, vSeed;
  ${noise}
  void main() {
    float d = length(vUv);
    float body = fbm(vUv * 1.6 + vSeed * 7.0 - vec2(0.0, uTime * 0.05));
    float a = smoothstep(1.0, 0.25, d) * smoothstep(0.32, 0.75, body);
    a *= smoothstep(0.0, 0.14, vLife) * pow(1.0 - vLife, 1.3) * 0.34;
    vec3 col = mix(vec3(0.50, 0.21, 0.10), vec3(0.085, 0.085, 0.14), smoothstep(0.0, 0.38, vLife));
    gl_FragColor = vec4(col, a * uShow);
  }`;

export const grassVertex = /* glsl */ `
  attribute vec4 blade;
  uniform float uTime;
  varying vec3 vWorld;
  varying float vUp, vShade;
  void main() {
    // blade is (x, z, height, seed).
    float lean = 0.35 * sin(blade.w * 50.0) + 0.10 * sin(uTime * 1.1 + blade.x * 0.7 + blade.w * 6.0);
    float turn = blade.w * 6.2831853 * 7.0;
    vec3 side = vec3(cos(turn), 0.0, sin(turn));
    float t = position.y;
    vWorld = vec3(blade.x, 0.0, blade.y)
      + side * position.x * 0.035 * (1.0 - t)
      + vec3(-side.z, 0.0, side.x) * lean * t * t * blade.z
      + vec3(0.0, blade.z * t, 0.0);
    vUp = t;
    vShade = fract(blade.w * 13.0);
    gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
  }`;

export const grassFragment = /* glsl */ `
  varying vec3 vWorld;
  varying float vUp, vShade;
  ${firelight}
  void main() {
    vec3 col = mix(vec3(0.07, 0.075, 0.03), mix(vec3(0.62, 0.46, 0.17), vec3(0.34, 0.42, 0.14), vShade), vUp);
    float reach = 1.0 - smoothstep(8.0, 13.5, length(vWorld.xz));
    gl_FragColor = vec4(col * firelight(vWorld, vec3(0.0, 1.0, 0.0)) * reach, 1.0);
  }`;

/** Open country beyond the firelight, picking up haze towards the horizon. */
export const plainFragment = /* glsl */ `
  uniform float uShow;
  varying vec3 vWorld;
  ${noise}
  void main() {
    float r = length(vWorld.xz);
    float sun = pow(0.5 + 0.5 * dot(vWorld.xz / r, normalize(vec2(-0.8, -0.6))), 2.0);
    vec3 near = vec3(0.012, 0.009, 0.010);
    vec3 far = mix(vec3(0.026, 0.022, 0.044), vec3(0.085, 0.036, 0.040), sun);
    float scrub = 0.7 + 0.6 * fbm(vWorld.xz * vec2(0.5, 1.1));
    gl_FragColor = vec4(mix(near, far, smoothstep(12.0, 58.0, r)) * scrub, uShow);
  }`;

export const duskVertex = /* glsl */ `
  varying vec3 vWorld;
  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorld = world.xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
  }`;

/** Last light over low hills, strongest in the west. */
export const duskFragment = /* glsl */ `
  uniform float uShow;
  varying vec3 vWorld;
  ${noise}
  void main() {
    vec2 way = normalize(vWorld.xz);
    float a = atan(way.x, -way.y);
    float ridge = 0.5 + 2.2 * noise(vec2(a * 5.0 + 20.0, 1.0)) + 0.8 * noise(vec2(a * 19.0 + 60.0, 4.0))
      + 0.35 * noise(vec2(a * 150.0 + 500.0, 7.0));
    float h = vWorld.y - ridge;
    float sun = pow(0.5 + 0.5 * dot(way, normalize(vec2(-0.8, -0.6))), 3.0);
    vec3 low = mix(vec3(0.16, 0.08, 0.15), vec3(0.62, 0.23, 0.10), sun);
    vec3 high = mix(vec3(0.05, 0.06, 0.16), vec3(0.24, 0.10, 0.20), sun);
    float up = max(0.0, h);
    vec3 sky = mix(low, high, smoothstep(0.0, 6.0, up));
    float glow = exp(-up * 0.17) * (0.35 + 0.65 * sun);
    float hill = smoothstep(0.06, -0.06, h);
    sky += (hash(gl_FragCoord.xy) - 0.5) / 200.0;
    gl_FragColor = vec4(mix(sky, vec3(0.008, 0.008, 0.014), hill), max(glow, hill) * uShow);
  }`;
