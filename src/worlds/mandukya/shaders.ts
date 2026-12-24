import { LIMBS, MOUTHS } from './model';

const constants = /* glsl */ `
  const float TAU = 6.2831853;
  const float LIMBS = ${LIMBS.toFixed(1)};
  const float MOUTHS = ${MOUTHS.toFixed(1)};
  const float HEART = 0.085;

  // Seven rings, the last of them lying a full row past the seventh line.
  const float ROWS = LIMBS + 1.0;

  /** Row number of a point on the sheet, counted outward from the seed at the centre. */
  float rowAt(float along) {
    return ROWS * pow(max(0.0, along - HEART) / (1.0 - HEART), 0.82);
  }`;

export const fieldVertex = /* glsl */ `
  uniform vec4 uState;
  uniform float uLength, uBend, uLift, uPhase, uTime, uGhost, uBreath;
  varying vec3 vWorld, vNormal2, vOut, vRound;
  varying float vAlong;
  varying vec2 vDir;
  ${constants}

  void main() {
    // position holds (cos, along, sin).
    float along = position.y;
    float angle = atan(position.z, position.x);
    float phi = uBend * along;
    bool flat_ = abs(uBend) < 0.001;
    float radius = flat_ ? uLength * along : uLength * sin(phi) / uBend;
    float height = flat_ ? 0.0 : uLength * (1.0 - cos(phi)) / uBend;

    vec3 outward = vec3(position.x, 0.0, position.z);
    float draw = 1.25 * uState.z * uState.z;
    float steeper = draw * 5.0 * pow(along, 4.0) / uLength;
    vec3 normal = normalize(vec3(0.0, cos(phi), 0.0) - outward * (sin(phi) + steeper));
    vec3 p = outward * radius + vec3(0.0, height + uLift, 0.0);

    // Swells in step with the petals: one hump to each, offset by half on alternate rows.
    float x = rowAt(along) - uPhase;
    float hump = 0.5 - 0.5 * cos(TAU * x);
    float lobe = -cos(angle * MOUTHS) * sin(3.14159 * x);
    float rise = smoothstep(HEART, 0.4, along) * smoothstep(1.02, 0.86, along);
    float relief = (0.17 * hump + 0.1 * lobe) * rise * uState.x;
    relief += (0.1 * hump + 0.08 * lobe) * rise * uState.y;
    // In dream the sheet drifts as cloth does under water.
    relief += uState.y * along * along * 0.34 * sin(angle * 3.0 + along * 5.0 - uTime * 0.45);
    p += normal * relief * (1.0 - 0.7 * uGhost);
    // Closed, the sheet draws up to a point, like a bud before it opens.
    p.y += draw * pow(along, 5.0);
    p *= 1.0 + uBreath * uState.z;

    vAlong = along;
    vDir = position.xz;
    vOut = normalize(outward * cos(phi) + vec3(0.0, sin(phi), 0.0));
    vRound = vec3(-position.z, 0.0, position.x);
    vNormal2 = normal;
    vec4 world = modelMatrix * vec4(p, 1.0);
    vWorld = world.xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
  }`;

export const fieldFragment = /* glsl */ `
  uniform vec4 uState;
  uniform float uPhase, uTime, uGhost;
  uniform vec3 uPigment[7];
  varying vec3 vWorld, vNormal2, vOut, vRound;
  varying float vAlong;
  varying vec2 vDir;
  ${constants}

  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),
               mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }

  struct Petal { float a, b, rim, id; };

  // The petal k rows back from row x. Petals run two rows long and only narrow
  // in the second, so there is never a gap between them.
  Petal petalAt(float x, float turn, float k) {
    Petal p;
    p.id = floor(x) - k;
    p.b = (x - p.id) / 2.0;
    p.a = fract(turn * MOUTHS + 0.5 * mod(p.id, 2.0)) * 2.0 - 1.0;
    p.rim = pow(max(0.0, 1.0 - pow(max(0.0, p.b * 2.0 - 1.0), 2.1)), 0.8) - abs(p.a);
    return p;
  }

  // Rows appear at the seed and go at the edge, so there are always seven.
  float presence(float foot) {
    return smoothstep(-1.0, 0.0, foot) * (1.0 - smoothstep(LIMBS - 1.0, LIMBS, foot));
  }

  vec3 pigmentAt(float id) {
    int i = int(mod(id + 70.0, 7.0));
    for (int k = 0; k < 7; k++) if (k == i) return uPigment[k];
    return uPigment[0];
  }

  float rule(float d, float at, float width, float w) {
    return 1.0 - smoothstep(width, width + w, abs(d - at));
  }

  // Paint in rgb, ruled line in a.
  vec4 waking(Petal p, vec3 n, vec3 view, float w) {
    vec3 base = pigmentAt(p.id);
    float grain = noise(vec2(p.a * 9.0, p.b * 16.0) + p.id * 17.0);
    vec3 col = mix(base * 0.3, base, smoothstep(0.3, 0.85, p.b + 0.12 * (grain - 0.5)));
    float tip = smoothstep(0.42, 0.0, p.rim) * smoothstep(0.45, 1.0, p.b);
    col = mix(col, vec3(1.0, 0.94, 0.82), tip * 0.5);
    float veins = abs(fract(p.a * (4.5 + 2.0 * p.b)) - 0.5);
    col *= 0.86 + 0.2 * smoothstep(0.08, 0.2, veins);
    float outline = rule(p.rim, 0.04, 0.03, w);
    float gold = max(outline, 0.7 * rule(p.rim, 0.16, 0.006, w)) * (1.0 - smoothstep(0.3, 0.9, w));

    // Each petal is a shallow dome, catching light on the side that faces it.
    vec3 bump = normalize(n - vRound * p.a * 0.75 - vOut * 0.7 * (p.b - 0.42));
    vec3 sun = normalize(vec3(-0.55, 0.75, 0.45));
    float key = max(0.0, dot(bump, sun));
    float shade = smoothstep(0.0, 0.3, p.rim + 0.12);
    vec3 lit = col * (vec3(0.86, 0.74, 0.57) * key + vec3(0.11, 0.14, 0.27)) * mix(0.55, 1.0, shade);
    lit += vec3(1.0, 0.9, 0.7) * pow(max(0.0, dot(reflect(-sun, bump), view)), 24.0) * 0.14;
    lit = mix(lit, vec3(0.92, 0.62, 0.25) * (0.3 + 0.6 * key), gold * 0.85);
    return vec4(lit, outline);
  }

  // No sun here. The light is held inside the cup, and the outside of it stays dark.
  vec4 dreaming(Petal p, vec3 view, float turn, float w) {
    vec3 indigo = vec3(0.045, 0.035, 0.24), teal = vec3(0.012, 0.15, 0.17), lac = vec3(0.27, 0.018, 0.08);
    float mood = noise(vec2(3.0 * sin(turn * TAU) + 7.0, p.id * 0.6 + 2.0 * cos(turn * TAU) - uTime * 0.05));
    vec3 hue = mix(indigo, mix(teal, lac, smoothstep(0.35, 0.7, mood)), 0.55 + 0.35 * sin(p.id * 1.7));
    float heart = smoothstep(0.1, 0.7, p.b) * smoothstep(1.02, 0.6, p.b) * (1.0 - p.a * p.a);
    float pulse = 0.65 + 0.35 * sin(uTime * 0.5 + p.id * 1.9 + floor(turn * MOUTHS + 0.5 * mod(p.id, 2.0)) * 2.4);
    float silk = smoothstep(0.2, 0.0, abs(fract(p.a * 5.0 + 0.3 * sin(p.b * 6.0)) - 0.5));
    vec3 col = hue * (0.14 + heart * pulse * (1.5 + 0.7 * silk));
    col += vec3(1.0, 0.62, 0.42) * pow(heart, 4.0) * pulse * 0.3;
    float line = rule(p.rim, 0.035, 0.02, w);
    vec3 thread = mix(vec3(0.12, 0.4, 0.42), vec3(0.62, 0.27, 0.24), mood);
    col += line * thread * (0.25 + 0.4 * pulse) * (1.0 - smoothstep(0.3, 0.9, w));
    float side = dot(normalize(vNormal2), view);
    col *= mix(0.2, 1.0, smoothstep(-0.12, 0.2, side));
    col += pow(1.0 - abs(side), 4.0) * vec3(0.05, 0.08, 0.2);
    return vec4(col, line);
  }

  /** Lay one petal over another. Alpha is how much of the pixel is covered. */
  void lay(inout vec4 under, inout float cover, vec4 over, float amount) {
    under = mix(under, over, amount / max(1e-4, amount + cover * (1.0 - amount)));
    cover = amount + cover * (1.0 - amount);
  }

  // One dim warmth all through. The seams of the bud are only just there.
  vec3 sleeping(float facing, float seam) {
    vec3 col = mix(vec3(0.07, 0.004, 0.025), vec3(0.23, 0.024, 0.03), smoothstep(0.1, 0.75, facing));
    col = mix(col, vec3(0.62, 0.2, 0.045), pow(facing, 4.0) * 0.9);
    return col * (1.0 - 0.22 * seam);
  }

  void main() {
    vec3 view = normalize(cameraPosition - vWorld);
    vec3 n = normalize(vNormal2);
    if (dot(n, view) < 0.0) n = -n;
    float facing = max(0.0, dot(n, view));
    vec2 dir = normalize(vDir);
    float turn = atan(dir.y, dir.x) / TAU + 0.5;
    float x = rowAt(vAlong);
    float seed = 1.0 - smoothstep(HEART - 0.004, HEART + 0.004, vAlong);
    float w = 1.2 * (fwidth(x) + 2.0 * MOUTHS * (length(dFdx(dir)) + length(dFdy(dir))) / TAU);

    vec3 col = vec3(0.0);
    float lines = 0.0;
    float alpha = 0.0;
    float bareAlpha = 0.0;
    float seedLine = 1.0 - smoothstep(0.0, 0.003 + fwidth(vAlong), abs(vAlong - HEART + 0.004));
    if (uState.x > 0.001) {
      vec4 paint = vec4(0.0);
      float cover = 0.0;
      for (float k = 0.0; k < 1.5; k++) {
        Petal p = petalAt(x - uPhase, turn, k);
        lay(paint, cover, waking(p, n, view, w), smoothstep(0.0, w, p.rim) * presence(p.id + uPhase));
      }
      vec3 boss = vec3(0.8, 0.5, 0.18) * (0.5 + 0.5 * n.y) * (0.75 + 0.25 * cos(vAlong * 260.0));
      lay(paint, cover, vec4(boss, seedLine), seed);
      col += paint.rgb * cover * uState.x;
      lines += paint.a * cover * uState.x;
      alpha += cover * uState.x;
      bareAlpha += cover * uState.x;
    }
    if (uState.y > 0.001) {
      vec4 paint = vec4(0.0);
      float cover = 0.0;
      // These petals face the centre, so their rows are counted from the edge.
      float drift = 0.018 * sin(x * 1.7 - uTime * 0.35) + 0.01 * sin(x * 3.1 + uTime * 0.27 + turn * TAU);
      float bent = turn + drift * (1.0 - uGhost);
      for (float k = 0.0; k < 1.5; k++) {
        Petal p = petalAt(ROWS - x + uPhase, bent, k);
        float veil = mix(smoothstep(0.02, 0.5, p.b), 1.0, uGhost);
        lay(paint, cover, dreaming(p, view, bent, w), smoothstep(0.0, w, p.rim) * presence(p.id - uPhase) * veil);
      }
      lay(paint, cover, vec4(vec3(0.7, 0.33, 0.16) * pow(max(0.0, 1.0 - vAlong / HEART * 0.85), 1.5), seedLine), seed);
      col += paint.rgb * cover * uState.y;
      lines += paint.a * cover * uState.y;
      alpha += cover * uState.y;
      bareAlpha += cover * uState.y;
    }
    if (uState.z > 0.001) {
      float body = smoothstep(0.0, 0.8, facing);
      float over = petalAt(x, turn, 1.0).rim;
      float seam = 1.0 - smoothstep(0.0, 0.12, over > 0.0 ? over : petalAt(x, turn, 0.0).rim);
      col += sleeping(facing, seam * smoothstep(0.35, 0.7, vAlong)) * body * uState.z;
      lines += (1.0 - smoothstep(1.2, 2.4, facing / max(1e-4, fwidth(facing)))) * uState.z;
      alpha += body * uState.z;
    }
    vec3 bare = mix(vec3(0.005, 0.006, 0.01), vec3(0.82, 0.66, 0.4), clamp(lines, 0.0, 1.0));
    bareAlpha += uState.z * clamp(lines, 0.0, 1.0);
    if (mix(alpha, bareAlpha, uGhost) < 0.004) discard;
    // Paint was summed already weighted by its cover, and the blend will weight it again.
    col /= max(alpha, 1e-3);
    gl_FragColor = vec4(mix(col, bare, uGhost), mix(alpha, bareAlpha, uGhost));
  }`;

export const soundVertex = /* glsl */ `
  varying vec2 vPlace;
  varying float vAcross;
  void main() {
    // position holds (cos, across, sin).
    float r = mix(RADIUS - HALF, RADIUS + HALF, position.y);
    vPlace = position.xz;
    vAcross = position.y * 2.0 - 1.0;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position.x * r, 0.0, position.z * r, 1.0);
  }`;

export const soundFragment = /* glsl */ `
  uniform vec4 uState;
  uniform float uSound, uGhost;
  varying vec2 vPlace;
  varying float vAcross;

  void main() {
    // Runs clockwise from the back, a quarter each for A, U, M and what follows.
    float turn = fract(atan(vPlace.x, -vPlace.y) / 6.2831853);
    float place = turn * 4.0;
    float quarter = floor(place);
    float t = fract(place);
    float open = smoothstep(0.0, 0.16, t) * smoothstep(1.0, 0.84, t);
    float wave = 0.0;
    if (quarter < 0.5) wave = 0.85 * sin(t * 82.0 - uSound * 3.0) * (0.8 + 0.2 * cos(t * 30.0));
    else if (quarter < 1.5) wave = 0.52 * sin(t * 60.0 - uSound * 2.0);
    else if (quarter < 2.5) wave = 0.26 * sin(t * 132.0 - uSound * 2.4);
    wave *= open * (1.0 - uGhost);

    float d = vAcross - wave;
    float w = fwidth(d);
    float line = 1.0 - smoothstep(0.02, 0.02 + w * 1.2, abs(d));
    vec4 here = vec4(equal(vec4(0.0, 1.0, 2.0, 3.0), vec4(quarter)));
    float lit = dot(here, uState);
    float gap = smoothstep(0.0, 0.03, t) * smoothstep(1.0, 0.97, t);
    vec3 col = mix(vec3(0.52, 0.56, 0.72), vec3(0.98, 0.68, 0.3), lit);
    float strength = mix(0.34, 1.0, lit) * gap * (1.0 - uState.w);
    // No letter stands for the fourth, so its quarter is empty.
    strength *= 1.0 - here.w * mix(0.55, 1.0, uGhost);
    gl_FragColor = vec4(col, line * strength);
  }`;

export const waterVertex = /* glsl */ `
  varying vec3 vWorld;
  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorld = world.xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
  }`;

export const waterFragment = /* glsl */ `
  uniform vec4 uState;
  uniform float uGhost;
  varying vec3 vWorld;

  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

  // Water with nothing on it, so all it shows is the sky.
  void main() {
    vec3 up = reflect(normalize(vWorld - cameraPosition), vec3(0.0, 1.0, 0.0));
    vec2 q = vec2(atan(up.x, -up.z), asin(clamp(up.y, 0.0, 1.0))) * 24.0;
    vec2 cell = floor(q);
    vec2 at = 0.15 + 0.7 * vec2(hash(cell), hash(cell + 7.3));
    float bright = pow(hash(cell + 3.1), 9.0);
    vec2 d = fract(q) - at;
    float w = length(fwidth(q));
    // Reflections in still water stretch a little towards the viewer.
    float star = bright * (1.0 - smoothstep(0.2, 1.1, length(d * vec2(1.0, 0.7)) / w));
    float graze = pow(max(0.0, 1.0 - up.y), 9.0);
    vec3 col = vec3(0.003, 0.004, 0.009) + graze * vec3(0.017, 0.021, 0.052) + star * vec3(0.55, 0.64, 0.82) * 0.6;
    float far = smoothstep(58.0, 14.0, length(vWorld.xz));
    gl_FragColor = vec4(col, far * uState.w * uState.w * (1.0 - uGhost));
  }`;
