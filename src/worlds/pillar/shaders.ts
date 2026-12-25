/** The height after which the fire repeats, in world units. A whole number of garland gaps. */
export const PERIOD = 4080;

const noise = /* glsl */ `
  float hash(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
  // Value noise that repeats every 'rows' cells upward, so the climb can wrap unseen.
  float noise(vec3 p, float rows) {
    vec3 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float y0 = mod(i.y, rows), y1 = mod(i.y + 1.0, rows);
    vec3 a = vec3(i.x, y0, i.z), b = vec3(i.x, y1, i.z);
    return mix(
      mix(mix(hash(a), hash(a + vec3(1,0,0)), f.x), mix(hash(b), hash(b + vec3(1,0,0)), f.x), f.y),
      mix(mix(hash(a + vec3(0,0,1)), hash(a + vec3(1,0,1)), f.x), mix(hash(b + vec3(0,0,1)), hash(b + vec3(1,0,1)), f.x), f.y),
      f.z);
  }
`;

export const fireVertex = /* glsl */ `
  varying vec3 vWorld;
  varying vec2 vRound;
  void main() {
    vRound = normalize(position.xz);
    vec4 w = modelMatrix * vec4(position, 1.0);
    vWorld = w.xyz;
    gl_Position = projectionMatrix * viewMatrix * w;
  }`;

/** LAYER 0 is the solid heart of the pillar; 1 and 2 are the tongues of flame around it. */
export const fireFragment = /* glsl */ `
  uniform float uFlow, uGhost;
  varying vec3 vWorld;
  varying vec2 vRound;
  ${noise}
  void main() {
    vec2 toEye = cameraPosition.xz - vWorld.xz;
    float facing = abs(dot(vRound, normalize(toEye + 1e-4)));
    float h = vWorld.y + uFlow;
    // Looking down the length of it, the eye is within: the flames around thin away there.
    float near = smoothstep(1.2, 5.0, length(cameraPosition.xz));
    #if LAYER == 0
      float slow = noise(vec3(vRound.x * 2.2, h * 1.0, vRound.y * 2.2), ${PERIOD}.0);
      float warp = slow * 2.4;
      float fine = noise(vec3(vRound.x * 7.0 + warp, h * 2.0 + warp, vRound.y * 7.0), ${PERIOD * 2}.0);
      float streak = 1.0 - abs(noise(vec3(vRound.x * 5.0 + warp, h * 0.5, vRound.y * 5.0 - warp), ${PERIOD / 2}.0) * 2.0 - 1.0);
      facing = mix(0.3, facing, smoothstep(0.8, 3.5, length(cameraPosition.xz)));
      float heat = facing * 0.62 + slow * 0.2 + fine * 0.3 + pow(streak, 5.0) * 0.35 - 0.2;
      vec3 col = mix(vec3(0.22, 0.012, 0.004), vec3(0.72, 0.13, 0.006), smoothstep(0.1, 0.5, heat));
      col = mix(col, vec3(1.0, 0.42, 0.035), smoothstep(0.48, 0.82, heat));
      col = mix(col, vec3(1.45, 1.12, 0.6), smoothstep(0.76, 1.06, heat));
      // Bare: a plain upright form, with a faint mark that moves so travel can still be seen.
      float edge = smoothstep(0.34, 0.06, facing);
      float tick = smoothstep(0.035, 0.0, abs(fract(h / 3.4) - 0.5)) * 0.18;
      vec3 bare = vec3(0.016, 0.018, 0.03) + vec3(0.9, 0.8, 0.62) * (edge * 0.75 + tick);
      gl_FragColor = vec4(mix(col, bare, uGhost), 1.0);
    #else
      #if LAYER == 1
        float n = noise(vec3(vRound.x * 3.5, h * 1.0, vRound.y * 3.5), ${PERIOD}.0) * 0.65
                + noise(vec3(vRound.x * 9.0, h * 2.0, vRound.y * 9.0), ${PERIOD * 2}.0) * 0.35;
        float tongue = smoothstep(0.46, 0.8, n);
        vec3 col = mix(vec3(0.95, 0.16, 0.012), vec3(1.2, 0.66, 0.12), smoothstep(0.55, 0.85, n));
        float body = pow(facing, 1.3) * 0.5;
      #else
        float n = noise(vec3(vRound.x * 2.0, h * 0.5, vRound.y * 2.0), ${PERIOD / 2}.0) * 0.6
                + noise(vec3(vRound.x * 5.0, h * 1.0, vRound.y * 5.0), ${PERIOD}.0) * 0.4;
        float tongue = smoothstep(0.5, 0.86, n);
        vec3 col = vec3(0.7, 0.08, 0.04);
        float body = pow(facing, 2.2) * 0.45;
      #endif
      gl_FragColor = vec4(col * tongue * body * near * (1.0 - uGhost), 1.0);
    #endif
  }`;

/** A wide soft light that turns about the pillar's own axis to face the eye. */
export const haloVertex = /* glsl */ `
  varying vec2 vAt;
  void main() {
    vec2 to = normalize(cameraPosition.xz + vec2(0.0, 1e-4));
    vec3 right = vec3(to.y, 0.0, -to.x);
    vec3 w = right * position.x + vec3(0.0, position.y, 0.0);
    vAt = vec2(position.x, position.y);
    gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
  }`;

export const haloFragment = /* glsl */ `
  uniform float uGhost, uBreath;
  varying vec2 vAt;
  void main() {
    float x = abs(vAt.x);
    float glow = exp(-x * x * 0.7) * 0.16 + exp(-x * 0.6) * 0.05;
    glow *= smoothstep(11.0, 7.0, x) * (1.0 + uBreath);
    float near = smoothstep(1.2, 5.0, length(cameraPosition.xz));
    gl_FragColor = vec4(vec3(1.0, 0.36, 0.08) * glow * near * (1.0 - uGhost), 1.0);
  }`;

/** The garlands: rings of small flames and beads, endlessly recycled. */
export const garlandVertex = /* glsl */ `
  attribute vec4 aRing; // ring number, angle, size, kind
  uniform float uTravel, uTime, uSpan, uGap;
  varying vec2 vAt;
  varying float vKind, vFar, vSeed;
  void main() {
    // Each garland climbs one gap in one turn, so together they are a single vine of fire.
    float y = mod((aRing.x + aRing.y / 6.2831853) * uGap - uTravel + uSpan * 0.5, uSpan) - uSpan * 0.5;
    float a = aRing.y + uTime * 0.16;
    float radius = 1.38;
    vec4 mv = viewMatrix * vec4(cos(a) * radius, y, sin(a) * radius, 1.0);
    vSeed = aRing.y * 7.0 + aRing.x;
    float flick = aRing.w < 0.5 ? 1.0 + 0.14 * sin(uTime * 3.0 + vSeed * 5.0) : 1.0;
    mv.xy += position.xy * aRing.z * vec2(1.0, flick);
    vAt = position.xy;
    vKind = aRing.w;
    vec2 eye = normalize(cameraPosition.xz + vec2(1e-4));
    vFar = 0.5 + 0.5 * dot(vec2(cos(a), sin(a)), eye);
    gl_Position = projectionMatrix * mv;
  }`;

export const garlandFragment = /* glsl */ `
  uniform float uGhost;
  varying vec2 vAt;
  varying float vKind, vFar, vSeed;
  void main() {
    vec2 p = vAt * 2.0;
    float light;
    vec3 col;
    if (vKind < 0.5) {
      // A tongue of flame as bronze casters cut it: round below, curling to a point.
      float t = clamp((p.y + 1.0) * 0.5, 0.0, 1.0);
      float x = p.x - 0.28 * sin(t * 3.6) * t;
      float wide = 0.62 * sin(3.14159 * pow(t, 0.62)) * (1.0 - 0.35 * t);
      float d = abs(x) - wide;
      float fill = smoothstep(0.04, -0.08, d);
      float rim = smoothstep(0.12, 0.0, abs(d + 0.03)) * step(0.02, t);
      light = fill * 0.55 + rim * 0.75;
      col = mix(vec3(0.75, 0.09, 0.006), vec3(1.0, 0.5, 0.07), rim * 0.8 + (1.0 - t) * 0.2);
    } else {
      float d = length(p);
      light = smoothstep(0.6, 0.35, d) + 0.25 * smoothstep(1.0, 0.2, d);
      col = vec3(0.95, 0.55, 0.14);
    }
    gl_FragColor = vec4(col * light * (0.3 + 0.7 * vFar) * (1.0 - uGhost), 1.0);
  }`;

/** Sparks near the fire and, further out, star-dust in the sky or clods under the ground. */
export const moteVertex = /* glsl */ `
  attribute vec4 aMote; // radius, angle, height, random
  uniform float uTravel, uTime, uSpan, uEarth, uPixels;
  varying float vSpark, vRand;
  void main() {
    vSpark = step(aMote.x, 3.0);
    vRand = aMote.w;
    float rise = vSpark * (0.7 + 1.6 * aMote.w) * uTime;
    float y = mod(aMote.z - uTravel + rise + uSpan * 0.5, uSpan) - uSpan * 0.5;
    float a = aMote.y + uTime * vSpark * 0.25;
    vec4 mv = viewMatrix * vec4(cos(a) * aMote.x, y, sin(a) * aMote.x, 1.0);
    float size = vSpark > 0.5 ? 0.05 + 0.05 * aMote.w : mix(0.05 + 0.08 * pow(aMote.w, 3.0), 0.12 + 0.42 * pow(aMote.w, 4.0), uEarth);
    gl_PointSize = min(40.0, size * uPixels / -mv.z);
    gl_Position = projectionMatrix * mv;
  }`;

export const moteFragment = /* glsl */ `
  uniform float uEarth, uGhost;
  varying float vSpark, vRand;
  void main() {
    vec2 p = gl_PointCoord * 2.0 - 1.0;
    float a = atan(p.y, p.x);
    float lumpy = 1.0 + uEarth * (1.0 - vSpark) * 0.28 * sin(a * 3.0 + vRand * 40.0) * sin(a * 5.0 + vRand * 9.0);
    float d = length(p) * lumpy;
    vec3 sky = vec3(0.45, 0.55, 0.95);
    vec3 soil = mix(vec3(0.3, 0.12, 0.045), vec3(0.62, 0.34, 0.13), fract(vRand * 7.0));
    vec3 col = vSpark > 0.5 ? vec3(1.5, 0.65, 0.12) : mix(sky, soil, uEarth);
    float soft = smoothstep(1.0, mix(0.0, 0.72, uEarth * (1.0 - vSpark)), d);
    gl_FragColor = vec4(col, soft * (1.0 - uGhost) * (vSpark > 0.5 ? 0.9 : 0.75));
    if (gl_FragColor.a < 0.02) discard;
  }`;

/** Beds of earth around the digger, scrolling past without a floor. */
export const strataFragment = /* glsl */ `
  uniform float uFlow, uEarth, uGhost;
  varying vec3 vWorld;
  varying vec2 vRound;
  ${noise}
  void main() {
    float h = vWorld.y + uFlow;
    float wave = noise(vec3(vRound.x * 3.0, h * 0.25, vRound.y * 3.0), ${PERIOD / 4}.0);
    float bed = noise(vec3(vRound.x * 0.7, h * 0.5 + wave, vRound.y * 0.7), ${PERIOD / 2}.0);
    float seam = smoothstep(0.035, 0.0, abs(fract(bed * 5.0) - 0.5) - 0.02);
    float grain = noise(vec3(vRound.x * 90.0, h * 2.0, vRound.y * 90.0), ${PERIOD * 2}.0);
    vec3 col = mix(vec3(0.018, 0.006, 0.005), vec3(0.085, 0.032, 0.013), smoothstep(0.25, 0.75, bed));
    col *= 0.75 + 0.5 * grain;
    col += vec3(0.075, 0.04, 0.012) * seam;
    gl_FragColor = vec4(col, uEarth * (1.0 - uGhost) * 0.82);
  }`;

/** A flat figure that faces the eye. Each part can swing about a joint of its own. */
export const figureVertex = /* glsl */ `
  uniform float uTurn, uSwing, uSize;
  uniform vec2 uPivot;
  varying vec2 vUv;
  vec2 spin(vec2 p, float a) { return vec2(cos(a) * p.x - sin(a) * p.y, sin(a) * p.x + cos(a) * p.y); }
  void main() {
    vUv = uv;
    vec2 p = uPivot + spin(position.xy - uPivot, uSwing);
    vec4 mv = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
    mv.xy += spin(p, uTurn) * uSize;
    gl_Position = projectionMatrix * mv;
  }`;

export const figureFragment = /* glsl */ `
  uniform sampler2D uPaint, uLine;
  uniform float uGhost, uShown;
  varying vec2 vUv;
  void main() {
    vec4 paint = texture2D(uPaint, vUv);
    vec4 line = texture2D(uLine, vUv);
    vec4 c = mix(vec4(paint.rgb * 0.8, paint.a), vec4(0.82, 0.76, 0.62, line.a), uGhost);
    c.a *= uShown;
    if (c.a < 0.01) discard;
    gl_FragColor = c;
  }`;
