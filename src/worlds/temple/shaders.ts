/** Carved stone, gilt and painted niches, lit by a low sun and by lamps. */
export const stoneVertex = /* glsl */ `
  attribute vec4 aData; // order of building, kind, seed, inside the sanctum
  attribute vec3 aTint;
  uniform float uBuild, uMoving;
  varying vec3 vWorld, vTint;
  varying float vKind, vSeed, vInside, vLocal, vNew;
  void main() {
    float k = clamp((uBuild - aData.x) / 0.12, 0.0, 1.0);
    if (uMoving < 0.5) k = step(1e-4, uBuild - aData.x);
    vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0);
    float e = 1.0 - pow(1.0 - k, 3.0);
    w.y += (1.0 - e) * 0.9;
    vWorld = w.xyz;
    vTint = aTint;
    vKind = aData.y;
    vSeed = aData.z;
    vInside = aData.w;
    vLocal = position.y;
    vNew = 1.0 - e;
    gl_Position = projectionMatrix * viewMatrix * w;
    if (k <= 0.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  }`;

export const stoneFragment = /* glsl */ `
  uniform float uGhost, uFlicker;
  uniform vec3 uInner;
  varying vec3 vWorld, vTint;
  varying float vKind, vSeed, vInside, vLocal, vNew;

  float hash(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
  float noise(vec3 p) {
    vec3 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
      mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y),
      f.z);
  }
  float dither() { return fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(0.0671, 0.00584)))); }

  // Relief: rosettes in lozenges, the kind of ground carvers cover a band with.
  float carving(vec2 p) {
    vec2 q = fract(p) - 0.5;
    float r = length(q), a = atan(q.y, q.x);
    float flower = smoothstep(0.04, -0.02, r - 0.22 - 0.07 * abs(cos(a * 4.0)));
    float eye = smoothstep(0.09, 0.05, r);
    float loz = smoothstep(0.07, 0.02, abs(abs(q.x) + abs(q.y) - 0.5));
    return flower * 0.7 + eye * 0.5 + loz * 0.8;
  }

  void main() {
    if (dither() < uGhost) discard;
    vec3 n = normalize(cross(dFdx(vWorld), dFdy(vWorld)));
    vec3 view = normalize(cameraPosition - vWorld);
    n *= sign(dot(n, view));

    float along = abs(n.x) > abs(n.z) ? vWorld.z : vWorld.x;
    float relief = 0.0;
    if (vKind > 2.5 && abs(n.y) < 0.6) {
      vec2 cp = vec2(along, vWorld.y) * 1.9;
      // Far off, the relief is smoothed away before it can turn to speckle.
      float sharp = clamp(1.5 - 11.0 * max(fwidth(cp.x), fwidth(cp.y)), 0.0, 1.0);
      float h = carving(cp) * sharp;
      relief = h;
      vec3 px = dFdx(vWorld), py = dFdy(vWorld);
      vec3 r1 = cross(py, n), r2 = cross(n, px);
      float det = dot(px, r1);
      n = normalize(abs(det) * n - sign(det) * (dFdx(h) * r1 + dFdy(h) * r2) * 0.05);
    }
    float grain = noise(vWorld * 9.0);
    n = normalize(n + (vec3(grain, noise(vWorld * 11.0 + 3.0), noise(vWorld * 13.0 + 7.0)) - 0.5) * 0.09);

    bool gilt = vKind > 0.5 && vKind < 1.5;
    bool paint = vKind > 1.5 && vKind < 2.5;
    vec3 base = vTint * (0.82 + 0.36 * noise(vWorld * 1.7 + vSeed * 9.0)) * (0.92 + 0.16 * vSeed);
    base *= 1.0 + relief * 0.12;
    // Each course shades the foot of itself, which is what makes mouldings read as cut.
    float ao = mix(0.55, 1.08, smoothstep(0.0, 0.75, vLocal));
    if (gilt || paint) ao = 0.95;

    vec3 sun = normalize(vec3(0.55, 0.38, 0.75));
    vec3 west = normalize(vec3(-0.85, 0.22, -0.3));
    float key = max(0.0, dot(n, sun));
    float back = max(0.0, dot(n, west));
    vec3 light = vec3(1.0, 0.6, 0.32) * key * 1.12
      + vec3(1.0, 0.3, 0.16) * back * 1.25
      + vec3(0.25, 0.3, 0.62) * (0.36 + 0.28 * n.y)
      + vec3(0.3, 0.14, 0.08) * max(0.0, -n.y);
    // Lamps at the foot of the wall.
    light += vec3(1.0, 0.55, 0.18) * uFlicker * 0.55 * exp(-max(0.0, vWorld.y - 0.2) * 1.1);

    if (vInside > 0.5) {
      vec3 to = uInner - vWorld;
      float fall = 1.0 / (1.0 + dot(to, to) * 0.45);
      light = vec3(1.0, 0.58, 0.22) * (0.25 + 0.75 * max(0.0, dot(n, normalize(to)))) * fall * 3.6 * uFlicker
        + vec3(0.055, 0.045, 0.085);
    }

    vec3 col = base * light * ao;
    float spec = pow(max(0.0, dot(reflect(-sun, n), view)), 24.0);
    float rim = pow(1.0 - max(0.0, dot(n, view)), 3.0);
    if (gilt) {
      col = base * (light * 0.75 + 0.16) + vec3(1.0, 0.78, 0.42) * spec * 1.6 + vec3(1.0, 0.45, 0.12) * rim * 0.5;
      if (vInside > 0.5) col = base * (light * 0.55 + 0.07);
    } else if (vInside < 0.5) {
      col += vec3(1.0, 0.38, 0.16) * rim * back * 0.55 + vec3(0.25, 0.3, 0.7) * rim * 0.06;
    }
    if (paint) col += base * 0.16;
    col += vec3(1.0, 0.68, 0.25) * vNew * 0.8;
    gl_FragColor = vec4(col, 1.0);
  }`;

export const flameVertex = /* glsl */ `
  attribute vec4 place; // position and size
  attribute float seed;
  uniform float uTime, uLit;
  varying vec2 vUv;
  varying float vSeed;
  void main() {
    vUv = uv;
    vSeed = seed;
    vec4 mv = modelViewMatrix * vec4(place.xyz, 1.0);
    float s = place.w * (0.9 + 0.1 * sin(uTime * 9.0 + seed * 20.0)) * uLit;
    vec2 p = position.xy;
    p.x += sin(uTime * 5.0 + seed * 9.0) * 0.08 * max(0.0, p.y);
    mv.xy += p * s;
    mv.z += s * 0.7;
    gl_Position = projectionMatrix * mv;
  }`;

export const flameFragment = /* glsl */ `
  uniform float uGhost;
  varying vec2 vUv;
  varying float vSeed;
  void main() {
    vec2 p = (vUv - vec2(0.5, 0.5)) * 2.0;
    float drop = length(vec2(p.x * (2.6 + 3.2 * max(0.0, p.y)), p.y * 1.5 - 0.1));
    float core = smoothstep(0.75, 0.15, drop);
    float halo = exp(-dot(p, p) * 4.5) * 0.34;
    vec3 col = mix(vec3(1.0, 0.3, 0.04), vec3(1.0, 0.86, 0.5), core * core);
    gl_FragColor = vec4(col * (core * 1.8 + halo) * (1.0 - uGhost), 1.0);
  }`;

export const skyVertex = /* glsl */ `
  varying vec3 vWorld;
  void main() {
    vec4 w = modelMatrix * vec4(position, 1.0);
    vWorld = w.xyz;
    gl_Position = projectionMatrix * viewMatrix * w;
  }`;

/** Dusk: the last red in the west, hills, and the dark coming down. */
export const duskFragment = /* glsl */ `
  uniform float uGhost;
  varying vec3 vWorld;
  float hill(float a) { return 3.2 + 1.5 * sin(a * 3.0 + 1.0) + 0.8 * sin(a * 7.0) + 0.4 * sin(a * 17.0 + 2.0); }
  void main() {
    float a = atan(vWorld.z, vWorld.x);
    float y = vWorld.y;
    float westward = pow(max(0.0, -cos(a - 0.35)), 1.6);
    float low = exp(-max(0.0, y) / 11.0);
    vec3 col = mix(vec3(0.2, 0.05, 0.13), vec3(0.85, 0.22, 0.07), westward) * low;
    col += vec3(1.0, 0.55, 0.14) * westward * exp(-max(0.0, y - 2.0) / 4.0) * 0.55;
    float alpha = smoothstep(34.0, 2.0, y) * 0.96;
    for (int i = 0; i < 2; i++) {
      float f = float(i);
      float h = hill(a * (1.0 + f) + f * 2.0) * (1.25 - 0.5 * f);
      float in_ = smoothstep(0.1, -0.1, y - h);
      col = mix(col, mix(vec3(0.055, 0.02, 0.07), vec3(0.02, 0.012, 0.03), f), in_);
      alpha = max(alpha, in_);
    }
    alpha *= smoothstep(-6.0, 0.5, y);
    gl_FragColor = vec4(col, alpha * (1.0 - uGhost));
  }`;

export const groundFragment = /* glsl */ `
  uniform float uGhost, uFlicker, uMoving, uPlan;
  varying vec3 vWorld;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  void main() {
    vec2 p = vWorld.xz;
    float r = length(p);
    vec2 slab = p / 1.6 + vec2(0.0, 0.5 * step(1.0, mod(p.x / 1.6, 2.0)));
    vec2 e = 0.5 - abs(fract(slab) - 0.5);
    float joint = smoothstep(0.0, 0.035, min(e.x, e.y));
    float tone = 0.8 + 0.4 * hash(floor(slab));
    vec3 col = vec3(0.085, 0.052, 0.05) * tone * mix(0.45, 1.0, joint);
    float near = max(abs(p.x), abs(p.y));
    col += vec3(0.34, 0.13, 0.035) * exp(-max(0.0, near - 4.6) * 0.75) * uFlicker * 0.4;
    col *= 1.0 - 0.6 * uPlan;
    float alpha = smoothstep(34.0, 14.0, r);
    gl_FragColor = vec4(col, alpha * (1.0 - uGhost));
  }`;

export const waterFragment = /* glsl */ `
  uniform float uGhost, uTime;
  varying vec3 vWorld;
  void main() {
    vec2 p = vWorld.xz;
    float a = sin(p.x * 3.1 + uTime * 0.8 + sin(p.y * 2.0)) * sin(p.y * 4.3 - uTime * 0.6);
    float b = sin((p.x + p.y) * 7.0 + uTime * 1.3);
    vec3 view = normalize(cameraPosition - vWorld);
    float graze = pow(1.0 - clamp(view.y, 0.0, 1.0), 2.0);
    vec3 col = mix(vec3(0.008, 0.03, 0.07), vec3(0.28, 0.1, 0.12), graze);
    col += vec3(1.0, 0.48, 0.16) * smoothstep(0.55, 1.0, a) * 0.16 + vec3(0.25, 0.4, 0.8) * smoothstep(0.8, 1.0, b) * 0.07;
    gl_FragColor = vec4(col, 1.0 - uGhost);
  }`;
