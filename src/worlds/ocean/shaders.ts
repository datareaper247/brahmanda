const noise = /* glsl */ `
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),
               mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }`;

export const flatVertex = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vWorld;
  void main() {
    vUv = uv;
    vec4 w = modelMatrix * vec4(position, 1.0);
    vWorld = w.xyz;
    gl_Position = projectionMatrix * viewMatrix * w;
  }`;

/** A painted figure. The line painting takes its place when the guesswork is hidden. */
export const figureFragment = /* glsl */ `
  uniform sampler2D uPaint, uLine;
  uniform float uGhost, uAlpha, uGain;
  varying vec2 vUv;
  void main() {
    vec4 c = mix(texture2D(uPaint, vUv), texture2D(uLine, vUv), uGhost);
    float a = c.a * uAlpha;
    if (a < 0.03) discard;
    gl_FragColor = vec4(c.rgb * uGain, a);
  }`;

/** The same figure seen from very far out: a body of night, drawn in gold, full of pores. */
export const cosmicFragment = /* glsl */ `
  uniform sampler2D uPaint, uLine;
  uniform float uGhost, uAlpha, uTime, uBreath;
  uniform vec2 uTexel;
  varying vec2 vUv;
  ${noise}
  void main() {
    vec4 paint = texture2D(uPaint, vUv);
    float ring = 0.0;
    for (int i = 0; i < 8; i++) {
      float a = float(i) * 0.7854;
      ring += texture2D(uPaint, vUv + vec2(cos(a), sin(a)) * uTexel * 16.0).a;
    }
    ring /= 8.0;
    float aura = max(0.0, ring - paint.a) + 0.35 * paint.a * (1.0 - ring);
    vec4 line = texture2D(uLine, vUv);
    float gold = smoothstep(0.08, 0.45, line.r) * line.a;
    float lum = dot(paint.rgb, vec3(0.3, 0.6, 0.1));
    float cloud = noise(vUv * vec2(18.0, 10.0) + uTime * 0.04);
    vec3 body = mix(vec3(0.008, 0.016, 0.07), vec3(0.03, 0.08, 0.27), cloud) + paint.rgb * 0.2 + lum * 0.06;
    body = mix(body, vec3(0.008, 0.01, 0.022), uGhost);
    vec3 col = mix(body, vec3(1.0, 0.66, 0.24) * 0.85, gold);
    vec3 halo = mix(vec3(0.25, 0.42, 1.0), vec3(1.0, 0.7, 0.3), 0.25) * aura * (1.2 + 0.5 * uBreath) * (1.0 - uGhost);
    float a = max(paint.a, min(1.0, aura * 1.4) * (1.0 - uGhost));
    if (a * uAlpha < 0.02) discard;
    gl_FragColor = vec4(mix(halo, col, paint.a), a * uAlpha);
  }`;

export const serpentVertex = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vWorld, vNormal;
  void main() {
    vUv = uv;
    vec4 w = modelMatrix * vec4(position, 1.0);
    vWorld = w.xyz;
    vNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * w;
  }`;

/** Scales laid like tiles, each ringed in gold, with a pale belly underneath. */
export const serpentFragment = /* glsl */ `
  uniform float uGhost, uAlpha, uGain;
  varying vec2 vUv;
  varying vec3 vWorld, vNormal;
  ${noise}
  void main() {
    vec3 n = normalize(vNormal);
    vec3 view = normalize(cameraPosition - vWorld);
    float facing = max(0.0, dot(n, view));
    // uv.x runs along the body in units of length, uv.y once round it from the back.
    vec2 g = vec2(vUv.x * 6.0, vUv.y * 14.0);
    g.x += 0.5 * mod(floor(g.y), 2.0);
    vec2 f = fract(g) - vec2(0.5, 0.5);
    float d = length(vec2(max(0.0, f.x) * 1.2 + min(0.0, f.x) * 0.55, f.y));
    float px = fwidth(g.x) + fwidth(g.y) + 1e-3;
    float edge = smoothstep(0.1 + px * 0.5, 0.1 - px * 0.3, abs(d - 0.45)) * clamp(1.4 - px, 0.0, 1.0);
    float side = abs(vUv.y - 0.5) * 2.0;
    float belly = smoothstep(0.32, 0.24, side);
    float band = smoothstep(0.06, 0.02, abs(side - 0.29));
    vec3 hide = mix(vec3(0.008, 0.075, 0.11), vec3(0.03, 0.32, 0.3), smoothstep(0.55, 0.0, d));
    hide = mix(hide, vec3(0.012, 0.05, 0.16), smoothstep(0.6, 1.0, side));
    float ridge = smoothstep(0.45, 0.2, abs(fract(vUv.x * 7.0) - 0.5));
    vec3 cream = mix(vec3(0.36, 0.23, 0.09), vec3(0.72, 0.55, 0.27), ridge);
    vec3 col = mix(hide, cream, belly);
    float light = 0.34 + 0.85 * max(0.0, dot(n, normalize(vec3(0.3, 0.85, 0.55))));
    col *= light;
    col = mix(col, vec3(1.0, 0.56, 0.16) * (0.2 + 0.6 * light), max(edge * (1.0 - belly) * 0.75, band));
    col += vec3(0.1, 0.45, 0.65) * pow(1.0 - facing, 3.0) * 0.7;
    col += vec3(1.0, 0.85, 0.6) * pow(max(0.0, dot(reflect(-normalize(vec3(0.3, 0.8, 0.5)), n), view)), 30.0) * 0.35;
    float rim = smoothstep(0.34, 0.16, facing);
    // Its outline, the line of its belly and a faint memory of scales.
    float drawn = max(rim, max(band * 0.8, edge * (1.0 - belly) * 0.22));
    vec3 bare = mix(vec3(0.004, 0.005, 0.012), vec3(1.0, 0.72, 0.34) * 0.8, drawn);
    gl_FragColor = vec4(mix(col * uGain, bare * min(1.0, uGain), uGhost), uAlpha);
  }`;

/** Water as the painters drew it: row upon row of curled wavelets. */
export const waterFragment = /* glsl */ `
  uniform float uGhost, uAlpha, uTime, uRim, uGain;
  varying vec2 vUv;
  varying vec3 vWorld;
  ${noise}
  void main() {
    vec2 p = (vUv - 0.5) * 28.0;
    float r = length(p * vec2(1.0, 1.35));
    float rim = 1.0 - smoothstep(uRim * 0.72, uRim, r);
    if (rim <= 0.0) discard;
    vec2 g = vec2(p.x * 1.5, p.y * 2.6);
    g.x += uTime * 0.07 * (mod(floor(g.y), 2.0) * 2.0 - 1.0) + 0.5 * mod(floor(g.y), 2.0);
    vec2 f = vec2(fract(g.x) - 0.5, fract(g.y));
    float d = length(f * vec2(1.0, 0.9));
    float px = fwidth(g.x) + fwidth(g.y) + 1e-3;
    float thin = clamp(1.5 - px * 1.6, 0.0, 1.0);
    float arc = smoothstep(0.035 + px * 0.5, 0.02, abs(d - 0.48));
    float inner = smoothstep(0.02 + px * 0.5, 0.01, abs(d - 0.3)) * 0.6;
    float swell = noise(p * 0.5 + vec2(uTime * 0.06, 0.0));
    vec3 deep = mix(vec3(0.004, 0.012, 0.05), vec3(0.012, 0.055, 0.15), swell);
    vec3 foam = mix(vec3(0.05, 0.22, 0.42), vec3(0.46, 0.38, 0.2), smoothstep(0.55, 0.85, noise(p * 0.9 - uTime * 0.05)));
    vec3 col = deep + foam * (arc + inner) * thin * (0.35 + 0.6 * swell);
    col += vec3(0.5, 0.25, 0.07) * exp(-dot(p * vec2(0.3, 0.8), p * vec2(0.3, 0.8))) * 0.35;
    float ripple = smoothstep(0.02 + fwidth(r) * 0.8, 0.0, abs(fract(r * 0.55) - 0.5) / 0.55);
    vec3 bare = vec3(1.0, 0.72, 0.34) * ripple * 0.3;
    vec3 shown = mix(col * uGain, bare, uGhost);
    float a = rim * uAlpha * mix(0.94, max(0.05, ripple * 0.8), uGhost);
    gl_FragColor = vec4(shown, a);
  }`;

export const petalVertex = /* glsl */ `
  attribute vec3 aPetal; // angle round the flower, which ring, phase
  uniform float uOpen;
  varying vec2 vP;
  varying float vRing;
  varying vec3 vWorld;
  void main() {
    float across = position.x, v = position.y;
    float ring = aPetal.y;
    vP = vec2(across, v);
    vRing = ring;
    float len = 0.98 - ring * 0.16;
    float open = mix(1.42 - ring * 0.04, 0.2 + ring * 0.38, uOpen);
    float wide = len * 0.3 * pow(max(0.0, sin(3.14159 * pow(v, 0.72))), 0.8) * mix(0.75, 1.0, uOpen);
    // The petal leaves the heart at a low angle and turns upward towards its tip.
    float lift = open + (v - 0.55) * mix(0.35, 1.15, uOpen);
    float out_ = 0.1 + len * v * cos(lift);
    float up = len * v * sin(lift) + across * across * wide * 0.55 ;
    float a = aPetal.x;
    vec3 p = vec3(cos(a) * out_ - sin(a) * across * wide, up, sin(a) * out_ + cos(a) * across * wide);
    vec4 w = modelMatrix * vec4(p, 1.0);
    vWorld = w.xyz;
    gl_Position = projectionMatrix * viewMatrix * w;
  }`;

export const petalFragment = /* glsl */ `
  uniform float uGhost, uAlpha;
  varying vec2 vP;
  varying float vRing;
  varying vec3 vWorld;
  void main() {
    float across = vP.x, v = vP.y;
    float px = fwidth(across) + 1e-4;
    float edge = smoothstep(1.0 - max(0.12, px * 1.8), 1.0 - max(0.04, px), abs(across));
    edge = max(edge, smoothstep(0.93, 0.97, v));
    vec3 n = normalize(cross(dFdx(vWorld), dFdy(vWorld)));
    float light = 0.62 + 0.5 * abs(dot(n, normalize(vec3(0.25, 0.8, 0.55))));
    vec3 pale = vec3(0.9, 0.66, 0.5);
    vec3 rose = vec3(0.78, 0.13, 0.22);
    vec3 col = mix(pale, rose, smoothstep(0.2, 0.95, v + abs(across) * 0.2 + vRing * 0.04));
    col *= 0.8 + 0.25 * smoothstep(0.0, 0.3, v);
    float vein = smoothstep(0.75, 1.0, abs(sin(across * 14.0))) * smoothstep(0.9, 0.3, v);
    col *= (1.0 - vein * 0.18) * light * (1.0 - vRing * 0.07);
    col = mix(col, vec3(1.0, 0.62, 0.2) * (0.6 + 0.5 * light), edge);
    vec3 bare = mix(vec3(0.004, 0.005, 0.012), vec3(1.0, 0.72, 0.34) * 0.85, edge);
    gl_FragColor = vec4(mix(col, bare, uGhost), uAlpha);
  }`;

export const billboardVertex = /* glsl */ `
  uniform float uRadius;
  varying vec2 vP;
  void main() {
    vP = position.xy * uRadius;
    vec4 mv = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
    float scale = length(modelMatrix[0].xyz);
    mv.xy += position.xy * uRadius * scale;
    gl_Position = projectionMatrix * mv;
  }`;

/** The egg and its seven coverings, seen as rings one outside the other. */
export const shellFragment = /* glsl */ `
  uniform vec3 uTints[7];
  uniform float uAlpha, uGhost, uTime, uEgg, uStep, uShow;
  varying vec2 vP;
  ${noise}
  void main() {
    float r = length(vP);
    float a = atan(vP.y, vP.x);
    float px = fwidth(r) + 1e-4;
    vec3 col = vec3(0.0);
    float alpha = 0.0;
    float gold = 0.0;
    float t = (r - uEgg) / uStep;
    if (t >= 0.0 && t < 7.0) {
      int i = int(floor(t));
      float f = fract(t);
      float on = clamp(uShow - float(i), 0.0, 1.0);
      vec3 tint = uTints[i];
      // Each covering drifts in its own manner: a slow grain turning one way or the other.
      float way = mod(float(i), 2.0) * 2.0 - 1.0;
      vec2 q = vec2(cos(a + uTime * 0.02 * way), sin(a + uTime * 0.02 * way)) * r;
      float grain = noise(q * 7.0 + float(i) * 13.0) * 0.6 + noise(q * 19.0) * 0.4;
      col = tint * (0.16 + 0.55 * grain * grain + 0.45 * pow(f, 3.0));
      alpha = (0.62 + 0.3 * f) * on;
      float n = floor(34.0 + float(i) * 9.0);
      float bead = length(vec2((fract(a / 6.28318 * n) - 0.5) * 6.28318 * r / n, (f - 0.5) * uStep));
      gold = smoothstep(0.019 + px, 0.019 - px, bead) * 0.8 * on;
      float line = min(f, 1.0 - f) * uStep;
      gold = max(gold, smoothstep(0.008 + px, 0.008 - px * 0.5, line) * on);
    }
    // The shell of the egg itself, lit from within.
    float shell = smoothstep(0.045 + px, 0.045 - px, abs(r - uEgg + 0.04));
    gold = max(gold, shell);
    float within = smoothstep(uEgg, uEgg - 0.02, r);
    float glow = pow(clamp(r / uEgg, 0.0, 1.0), 6.0) * within;
    col += vec3(1.0, 0.55, 0.16) * glow * 0.6;
    alpha = max(alpha, glow * 0.8);
    col = mix(col, vec3(1.0, 0.62, 0.22) * 1.15, gold);
    alpha = max(alpha, gold);
    float ruled = max(shell, step(0.0, t) * step(t, 7.02) * smoothstep(0.006 + px, 0.006 - px * 0.5, abs(fract(t + 0.5) - 0.5) * uStep));
    col = mix(col, vec3(1.0, 0.76, 0.4) * 0.8, uGhost);
    alpha = mix(alpha, ruled, uGhost);
    if (alpha * uAlpha < 0.01) discard;
    gl_FragColor = vec4(col, alpha * uAlpha);
  }`;

export const universeVertex = /* glsl */ `
  attribute vec3 aFrom, aTo;
  attribute vec3 aLook; // size, delay, tint
  uniform float uTime, uBreath;
  varying vec2 vP;
  varying float vTint, vOut, vPixels, vSeed;
  uniform float uHeight;
  void main() {
    float out_ = clamp((uBreath - aLook.y) / 0.45, 0.0, 1.0);
    float eased = 1.0 - (1.0 - out_) * (1.0 - out_);
    vec3 p = mix(aFrom, aTo, eased);
    float seed = fract(aLook.z * 91.7);
    p += vec3(sin(uTime * 0.23 + seed * 40.0), cos(uTime * 0.19 + seed * 70.0), sin(uTime * 0.17 + seed * 20.0))
      * 0.07 * eased;
    // They leave the pore small and swell as they go.
    float size = aLook.x * (0.18 + 0.82 * eased) * smoothstep(0.0, 0.08, out_);
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    float scale = length(modelMatrix[0].xyz);
    mv.xy += position.xy * size * scale;
    vP = position.xy;
    vTint = aLook.z;
    vOut = eased;
    vSeed = seed;
    gl_Position = projectionMatrix * mv;
    vPixels = size * scale * projectionMatrix[1][1] / max(0.1, -mv.z) * uHeight;
  }`;

/** A universe: an egg of gold inside its coverings, clear as a bubble. */
export const universeFragment = /* glsl */ `
  uniform float uAlpha, uGhost;
  varying vec2 vP;
  varying float vTint, vOut, vPixels, vSeed;
  void main() {
    float r = length(vP);
    if (r > 1.0) discard;
    float px = fwidth(r) + 1e-4;
    vec3 a = vec3(1.0, 0.62, 0.2), b = vec3(1.0, 0.28, 0.4), c = vec3(0.2, 0.75, 0.9), d = vec3(0.35, 0.42, 1.0);
    vec3 tint = vTint < 0.3 ? a : vTint < 0.5 ? b : vTint < 0.78 ? c : d;
    float rim = smoothstep(1.0, 1.0 - px * 1.5, r) * smoothstep(0.6, 1.0, r);
    float skin = smoothstep(0.55, 1.0, r) * 0.3 * smoothstep(1.0, 1.0 - px, r);
    float core = exp(-r * r * 14.0);
    vec3 col = tint * (rim * 0.9 + skin) + mix(tint, vec3(1.0, 0.86, 0.55), 0.75) * core * 1.25;
    if (vPixels > 11.0) {
      // Seven rings, drawn once there is room to count them.
      float rings = smoothstep(px * 1.2, 0.0, abs(fract((r - 0.3) * 10.0 + 0.5) - 0.5) / 10.0);
      col += tint * rings * step(0.3, r) * step(r, 0.95) * 0.45 * smoothstep(11.0, 22.0, vPixels);
      float shine = exp(-dot(vP - vec2(-0.45, 0.5), vP - vec2(-0.45, 0.5)) * 40.0);
      col += vec3(0.9, 0.95, 1.0) * shine * 0.8;
    }
    vec3 bare = vec3(1.0, 0.76, 0.4) * (smoothstep(px * 1.6, 0.0, abs(r - 0.92)) * 0.55 + smoothstep(0.2, 0.1, r) * 0.6);
    col = mix(col, bare, uGhost);
    float far = 0.55 + 0.45 * vSeed;
    gl_FragColor = vec4(col * uAlpha * smoothstep(0.0, 0.35, vOut) * far * 0.78, 1.0);
  }`;

export const poreVertex = /* glsl */ `
  uniform float uTime, uBreath, uRatio;
  varying float vLight;
  void main() {
    float seed = fract(sin(dot(position.xy, vec2(12.9, 78.2))) * 4375.85);
    vLight = 0.35 + 0.65 * pow(0.5 + 0.5 * sin(uTime * (0.6 + seed) + seed * 30.0), 3.0);
    vLight *= 0.55 + 0.45 * uBreath;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = (2.0 + seed * 3.5) * uRatio;
  }`;

export const poreFragment = /* glsl */ `
  uniform float uAlpha, uGhost;
  varying float vLight;
  void main() {
    float a = smoothstep(0.5, 0.0, length(gl_PointCoord - 0.5));
    vec3 col = mix(vec3(1.0, 0.82, 0.48), vec3(1.0, 0.74, 0.36) * 0.7, uGhost);
    gl_FragColor = vec4(col * a * vLight * uAlpha, 1.0);
  }`;
