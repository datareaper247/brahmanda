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

/**
 * The ground opens as a wedge centred on the south. Every shader on the ground
 * uses this same test, so hills and rivers are cut where the land is.
 */
const wedge = /* glsl */ `
  uniform float uOpen;
  float wedgeEdge(vec2 p) {
    float turn = abs(atan(p.x, p.y)) - uOpen;
    return uOpen < 0.004 ? 1.0 : length(p) * sin(clamp(turn, -1.57, 1.57));
  }`;

const goldRamp = /* glsl */ `
  vec3 goldRamp(float h) {
    vec3 root = vec3(0.30, 0.085, 0.045);
    vec3 low = vec3(0.52, 0.17, 0.045);
    vec3 mid = vec3(0.88, 0.40, 0.07);
    vec3 high = vec3(1.0, 0.62, 0.16);
    vec3 c = mix(root, low, smoothstep(-0.18, 0.12, h));
    c = mix(c, mid, smoothstep(0.08, 0.5, h));
    return mix(c, high, smoothstep(0.55, 1.0, h));
  }`;

export const meruVertex = /* glsl */ `
  attribute vec2 crag;
  uniform float uGhost;
  varying vec3 vWorld, vNormal;
  varying vec2 vCrag;
  void main() {
    // Without the guesswork the crags flatten into a plain straight-sided form.
    float full = 0.928 + 0.08 * position.y;
    vec2 radial = normalize(position.xz);
    vec3 p = position;
    p.xz = mix(p.xz, radial * full, uGhost);
    vec4 world = modelMatrix * vec4(p, 1.0);
    vWorld = world.xyz;
    vNormal = normalize(mix(normal, vec3(radial.x, -0.08, radial.y), uGhost));
    vCrag = crag;
    gl_Position = projectionMatrix * viewMatrix * world;
  }`;

export const meruFragment = /* glsl */ `
  uniform float uGhost, uTime, uOpen;
  varying vec3 vWorld, vNormal;
  varying vec2 vCrag;
  ${noise}
  ${goldRamp}

  /** Lines at whole numbers. The slope comes from the unwrapped value, so the wrap leaves no mark. */
  float ruled(float x, float width) {
    float w = fwidth(x) + 1e-5;
    return 1.0 - smoothstep(width * w, (width + 1.1) * w, abs(fract(x + 0.5) - 0.5));
  }

  float rule(float d, float width) {
    float w = fwidth(d) + 1e-5;
    return 1.0 - smoothstep(max(0.0, width - 0.4) * w, (width + 1.1) * w, abs(d));
  }

  void main() {
    // The far water is translucent, so the root would show through it.
    if (uOpen < 0.004 && vWorld.y < -0.02) discard;
    float h = vWorld.y / 8.4;
    float angle = atan(vWorld.x, vWorld.z);
    vec2 uv = vec2(angle * 1.25, vWorld.y) * 3.2;

    float veins = noise(uv * vec2(1.2, 2.6) + 3.0 * noise(uv * 0.7));
    float grain = noise(uv * 11.0);
    vec2 fissure = uv * vec2(4.4, 1.5);
    vec3 n = normalize(vNormal + 0.6 * vec3(fbm(fissure) - 0.47, 0.5 * (fbm(uv * 3.0 + 40.0) - 0.47), fbm(fissure + 80.0) - 0.47));
    vec3 view = normalize(cameraPosition - vWorld);

    float edge = vCrag.x;
    float crease = smoothstep(0.02, 0.2, edge);
    vec3 col = goldRamp(h) * (0.80 + 0.22 * veins + 0.10 * (grain - 0.5));
    col = mix(col, col * vec3(0.62, 0.40, 0.34), smoothstep(0.35, 0.95, vCrag.y) * 0.75);
    col = mix(col, vec3(1.0, 0.80, 0.42) * dot(col, vec3(0.5)), smoothstep(0.45, 0.05, vCrag.y) * 0.5);
    // Painted rock is hatched with lines that follow its outline.
    float hatch = 0.5 + 0.5 * sin((edge + 0.10 * noise(uv * 1.5)) * 62.0);
    col *= 1.0 - 0.34 * pow(hatch, 3.0) * smoothstep(0.75, 0.15, edge);
    col *= mix(0.12, 1.0, crease);

    // A low warm light rakes across from the right. The city lights the upper crags from above.
    vec3 key = normalize(vec3(0.93, 0.26, 0.24));
    float raking = max(0.0, dot(n, key));
    float cool = max(0.0, dot(n, normalize(vec3(-0.85, 0.15, 0.3))));
    float bounce = max(0.0, -n.y) * smoothstep(0.5, 0.0, h);
    float summit = smoothstep(0.62, 1.0, h);
    vec3 lit = col * (vec3(1.0, 0.83, 0.6) * raking * 1.3
      + vec3(0.24, 0.36, 0.85) * cool * 0.62
      + vec3(1.0, 0.55, 0.25) * (0.05 + 0.14 * summit * summit)
      + vec3(0.2, 0.42, 0.6) * bounce * 0.3);
    float shine = pow(max(0.0, dot(reflect(-key, n), view)), 22.0);
    lit += vec3(1.0, 0.78, 0.42) * shine * 0.42 * crease;
    float rim = pow(1.0 - max(0.0, dot(n, view)), 3.5);
    lit += vec3(0.30, 0.42, 0.95) * rim * 0.22 * (1.0 - 0.5 * h);

    // Gold leaf along the outline of each crag.
    float leaf = smoothstep(0.05, 0.10, edge) * smoothstep(0.22, 0.13, edge);
    lit += vec3(1.0, 0.72, 0.30) * leaf * (0.06 + 0.42 * raking + 0.14 * summit);

    float buried = smoothstep(0.02, -0.02, vWorld.y);
    float ember = pow(noise(uv * vec2(1.3, 2.4) + 20.0), 5.0) * (0.75 + 0.25 * sin(uTime * 0.7 + angle * 3.0));
    lit = mix(lit, lit * 1.35 + vec3(1.0, 0.36, 0.10) * (ember * 1.4 + 0.05), buried);
    lit += vec3(1.0, 0.8, 0.5) * rule(vWorld.y, 1.0) * step(0.01, uOpen);

    // Bare version: the straight sides, ruled every 10,000 yojanas.
    float lines = max(ruled(vWorld.y, 0.0) * 0.42, rule(vWorld.y, 1.2));
    lines = max(lines, ruled(angle / 6.2831853 * 16.0, 0.0) * 0.26);
    lines = max(lines, pow(1.0 - abs(dot(normalize(vNormal), view)), 6.0) * 0.7);
    lines = max(lines, smoothstep(8.36, 8.39, vWorld.y) + smoothstep(-1.57, -1.59, vWorld.y));
    vec3 bare = vec3(0.022, 0.020, 0.026) + vec3(1.0, 0.86, 0.55) * lines * 0.9;

    gl_FragColor = vec4(mix(lit, bare, uGhost), 1.0);
  }`;

export const summitVertex = /* glsl */ `
  varying vec3 vWorld;
  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorld = world.xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
  }`;

/** Top of the mountain: a golden plain with the city's circle marked on it. */
export const summitFragment = /* glsl */ `
  uniform float uGhost;
  varying vec3 vWorld;
  ${noise}
  void main() {
    float r = length(vWorld.xz);
    float w = fwidth(r) + 1e-4;
    vec3 col = mix(vec3(0.70, 0.40, 0.12), vec3(0.30, 0.13, 0.04), smoothstep(0.35, 1.6, r));
    col *= 0.7 + 0.5 * noise(vWorld.xz * 16.0);
    float line = 1.0 - smoothstep(w, 2.0 * w, abs(r - 0.7));
    line = max(line, 1.0 - smoothstep(w, 2.0 * w, abs(r - 1.585)));
    vec3 bare = vec3(0.022, 0.020, 0.026) + vec3(1.0, 0.86, 0.55) * line;
    gl_FragColor = vec4(mix(col, bare, uGhost), 1.0);
  }`;

export const groundVertex = summitVertex;

export const groundFragment = /* glsl */ `
  uniform float uTime, uGhost;
  varying vec3 vWorld;
  ${noise}
  ${wedge}
  ${goldRamp}

  const float SHORE = 5.0;

  float rule(float d, float width) {
    float w = fwidth(d) + 1e-5;
    return 1.0 - smoothstep(max(0.0, width - 0.4) * w, (width + 1.1) * w, abs(d));
  }

  // Overlapping scallops, after the way painted manuscripts draw water.
  float scallops(vec2 p) {
    float row = floor(p.y);
    for (int k = 0; k < 3; k++) {
      float r = row - float(k);
      float shift = mod(r, 2.0) * 0.5;
      vec2 q = p - vec2(floor(p.x - shift) + 0.5 + shift, r);
      q.x *= 2.0;
      float d = length(q);
      if (d < 1.0) {
        float w = fwidth(d) * 1.2 + 0.03;
        float line = 0.0;
        for (int j = 1; j <= 3; j++) {
          float ring = 1.0 - float(j - 1) * 0.29;
          line = max(line, (1.0 - smoothstep(0.0, w, abs(d - ring + 0.03))) * (1.15 - 0.3 * float(j)));
        }
        return line;
      }
    }
    return 0.0;
  }

  // The mountain seen in the water: follow the mirrored ray until it meets the cone.
  vec3 mirrored(vec3 from, vec3 ray) {
    float a = 0.90, b = 0.08;
    float qa = dot(ray.xz, ray.xz) - b * b * ray.y * ray.y;
    float qb = dot(from.xz, ray.xz) - b * ray.y * (a + b * from.y);
    float qc = dot(from.xz, from.xz) - pow(a + b * from.y, 2.0);
    float d = qb * qb - qa * qc;
    vec3 closest = from + ray * max(0.0, -dot(from.xz, ray.xz) / max(1e-4, dot(ray.xz, ray.xz)));
    float miss = length(closest.xz);
    vec3 glow = vec3(1.0, 0.55, 0.20) * 0.30 * exp(-pow(distance(vec2(miss, closest.y), vec2(0.0, 9.2)) * 0.45, 2.0));
    if (d < 0.0) return glow;
    vec3 hit = from + ray * (-qb - sqrt(d)) / qa;
    if (hit.y < 0.0 || hit.y > 8.4) return glow;
    float angle = atan(hit.z, hit.x);
    float raking = max(0.0, dot(normalize(vec3(hit.x, 0.0, hit.z)), normalize(vec3(0.93, 0.0, 0.24))));
    float rock = noise(vec2(angle * 6.0, hit.y * 2.2));
    float h = hit.y / 8.4;
    return smoothstep(1.0, 0.82, h) * goldRamp(h) * (0.10 + 1.0 * raking + 0.2 * h * h) * (0.4 + 0.9 * rock);
  }

  // Nine regions, each its own flat pigment, with the four rivers running out to the salt water.
  vec3 land(vec2 p, float r) {
    float n = p.y;
    float a = abs(n);
    vec3 col = vec3(0.17, 0.30, 0.12);
    if (a < 1.8) {
      col = p.x > 1.83 ? vec3(0.13, 0.30, 0.22) : p.x < -1.83 ? vec3(0.34, 0.24, 0.10) : vec3(0.36, 0.33, 0.10);
    } else if (a < 2.9) {
      col = n > 0.0 ? vec3(0.30, 0.16, 0.10) : vec3(0.12, 0.23, 0.30);
    } else if (a < 4.0) {
      col = n > 0.0 ? vec3(0.14, 0.27, 0.15) : vec3(0.31, 0.27, 0.15);
    } else {
      col = n > 0.0 ? vec3(0.33, 0.27, 0.09) : vec3(0.13, 0.28, 0.17);
    }
    float field = fbm(p * 2.6);
    float grain = noise(p * 26.0);
    col *= 0.55 + 0.85 * field + 0.35 * (grain - 0.5);

    vec2 q = abs(p.x) > abs(p.y) ? p : p.yx;
    float sway = 0.16 * sin(abs(q.x) * 2.7 + sign(q.x) * 1.3) * smoothstep(1.7, 2.6, abs(q.x));
    float wide = 0.018 + 0.012 * abs(q.x);
    float river = 1.0 - smoothstep(wide, wide + 0.02, abs(q.y + sway));
    river *= smoothstep(1.55, 1.7, abs(q.x));
    float glint = 0.6 + 0.4 * noise(vec2(abs(q.x) * 9.0 - uTime * 0.9, q.y * 40.0));
    return mix(col, vec3(0.42, 0.72, 0.92) * glint * 1.5, river * 0.9);
  }

  void main() {
    vec2 p = vWorld.xz;
    float cut = wedgeEdge(p);
    if (cut < 0.0) discard;
    float r = length(p);
    vec3 view = normalize(vWorld - cameraPosition);
    float reach = 1.0 / (1.0 + r * r * 0.10);

    vec3 lit;
    float lines;
    if (r < SHORE) {
      vec3 warm = vec3(1.0, 0.66, 0.34);
      vec3 col = land(p, r);
      float side = 0.72 + 0.42 * dot(normalize(p + 1e-4), normalize(vec2(0.86, 0.42)));
      float foot = smoothstep(0.86, 1.35, r);
      lit = col * (warm * (0.55 + 2.6 * reach) * side + vec3(0.22, 0.32, 0.72) * 0.55) * mix(0.25, 1.0, foot);
      float shore = SHORE - r;
      float ruled = max(rule(shore - 0.02, 0.6), rule(shore - 0.08, 0.3) * 0.7);
      lit += vec3(1.0, 0.80, 0.45) * ruled * 0.55;
    } else {
      float around = 84.0;
      vec2 s = vec2(atan(p.y, p.x) / 6.2831853 * around, (r - SHORE) * 3.1);
      s.x += 0.09 * sin(s.y * 1.3 + uTime * 0.5) + uTime * 0.03;
      s.y -= uTime * 0.06;
      float ink = scallops(s) * (1.0 - smoothstep(0.3, 1.0, max(fwidth(s.x), fwidth(s.y))));
      float swell = fbm(p * 0.9 + vec2(uTime * 0.05, 0.0));
      vec3 deep = vec3(0.008, 0.030, 0.075), blue = vec3(0.035, 0.125, 0.27);
      vec3 col = mix(deep, blue, swell);
      vec3 n = normalize(vec3(
        (noise(p * vec2(3.0, 7.0) + uTime * 0.35) - 0.5) * 0.09 + (ink - 0.4) * 0.018, 1.0,
        (noise(p * vec2(3.0, 7.0) - uTime * 0.3 + 30.0) - 0.5) * 0.09));
      vec3 bounce = reflect(view, n);
      bounce.y = abs(bounce.y);
      float fresnel = 0.22 + 0.78 * pow(1.0 - max(0.0, bounce.y), 3.0);
      lit = col + mirrored(vWorld, bounce) * fresnel * 0.95;
      lit += vec3(0.16, 0.36, 0.60) * ink * (0.16 + 1.6 * reach);
      lit += vec3(0.75, 0.9, 1.0) * 0.35 * rule(r - SHORE - 0.05, 0.7);
    }
    // The land is laid open: a bright lip where it has been cut.
    float lip = smoothstep(0.07, 0.0, cut);
    lit += vec3(1.0, 0.62, 0.26) * lip * 0.8;

    lines = max(rule(r - SHORE, 1.0), rule(r - 0.928, 0.8));
    if (r < SHORE) {
      float a = abs(p.y);
      float ranges = max(max(rule(a - 1.7, 0.4), rule(a - 1.9, 0.4)),
        max(max(rule(a - 2.8, 0.4), rule(a - 3.0, 0.4)), max(rule(a - 3.9, 0.4), rule(a - 4.1, 0.4))));
      lines = max(lines, ranges * 0.5);
    }
    vec3 bare = vec3(0.014, 0.016, 0.026) + vec3(1.0, 0.86, 0.55) * max(lines, lip * step(cut, 0.03)) * 0.62;

    float fade = 1.0 - smoothstep(12.5, 15.0, r);
    gl_FragColor = vec4(mix(lit, bare, uGhost), fade);
  }`;

export const wallVertex = /* glsl */ `
  uniform float uOpen, uSide;
  varying vec2 vCut;
  void main() {
    // position holds (distance from the axis, height). The wall swings with the opening.
    float a = uOpen * uSide;
    vCut = position.xy;
    vec3 p = vec3(sin(a) * position.x, position.y, cos(a) * position.x);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }`;

export const wallFragment = /* glsl */ `
  uniform float uGhost, uTime;
  varying vec2 vCut;
  ${noise}
  void main() {
    float r = vCut.x, y = vCut.y;
    float bend = fbm(vec2(r * 0.7, y * 0.6)) * 0.55;
    float bed = (y + bend) * 5.2;
    float band = fract(bed);
    float layer = hash(vec2(floor(bed), 5.0));
    vec3 earth = mix(vec3(0.20, 0.075, 0.045), vec3(0.42, 0.22, 0.10), layer);
    earth *= 0.55 + 0.7 * noise(vec2(r * 9.0, y * 22.0));
    earth = mix(earth, vec3(0.86, 0.55, 0.22), (1.0 - smoothstep(0.03, 0.10, band)) * 0.5);
    float vein = 1.0 - abs(2.0 * fbm(vec2(r * 1.1 + y * 0.8, y * 1.9) + 3.0) - 1.0);
    earth += vec3(1.0, 0.55, 0.16) * smoothstep(0.965, 0.995, vein) * 0.55;
    float glow = exp(-max(0.0, r - 0.9) * 0.75);
    vec3 lit = earth * (0.30 + 1.9 * glow);

    float sea = step(5.0, r) * smoothstep(-0.42 - 0.12 * noise(vec2(r * 1.4, 0.0)), -0.38, y);
    float wave = 0.6 + 0.4 * noise(vec2(r * 7.0 + uTime * 0.2, y * 18.0));
    lit = mix(lit, vec3(0.03, 0.17, 0.27) * wave, sea);

    float depth = smoothstep(-2.4, -1.5, y);
    lit *= depth;
    vec3 bare = vec3(0.012, 0.014, 0.022) + vec3(1.0, 0.86, 0.55) * smoothstep(-0.03, 0.0, y) * 0.6;
    float fade = (1.0 - smoothstep(8.0, 13.0, r)) * depth;
    gl_FragColor = vec4(mix(lit, bare, uGhost), fade);
  }`;

export const reliefVertex = /* glsl */ `
  uniform vec3 uTint, uTop;
  varying vec3 vWorld;
  varying float vRise;
  uniform float uTall;
  void main() {
    vec4 local = vec4(position, 1.0);
    #ifdef USE_INSTANCING
      local = instanceMatrix * local;
    #endif
    vec4 world = modelMatrix * local;
    vWorld = world.xyz;
    vRise = world.y / uTall;
    gl_Position = projectionMatrix * viewMatrix * world;
  }`;

/** Ranges, hills and trees: flat pigment, lit by the gold of the mountain they surround. */
export const reliefFragment = /* glsl */ `
  uniform vec3 uTint, uTop;
  uniform float uGhost;
  varying vec3 vWorld;
  varying float vRise;
  ${noise}
  ${wedge}
  void main() {
    if (wedgeEdge(vWorld.xz) < 0.0) discard;
    vec3 n = normalize(cross(dFdx(vWorld), dFdy(vWorld)));
    vec3 view = normalize(cameraPosition - vWorld);
    if (dot(n, view) < 0.0) n = -n;
    vec3 toMeru = normalize(vec3(-vWorld.x, 2.2, -vWorld.z));
    float r = length(vWorld.xz);
    float warm = max(0.0, dot(n, toMeru)) / (1.0 + r * r * 0.05);
    float raking = max(0.0, dot(n, normalize(vec3(0.86, 0.3, 0.42))));
    float cool = max(0.0, dot(n, normalize(vec3(-0.6, 0.5, 0.6))));
    vec3 col = mix(uTint, uTop, smoothstep(0.35, 0.95, vRise + 0.3 * (noise(vWorld.xz * 14.0 + vWorld.y * 9.0) - 0.5)));
    vec3 lit = col * (vec3(1.0, 0.68, 0.36) * (warm * 1.5 + raking * 0.95) + vec3(0.26, 0.38, 0.85) * (cool * 0.6 + 0.10));
    gl_FragColor = vec4(lit * (1.0 - uGhost), 1.0);
  }`;

export const fallVertex = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vWorld, vNormal;
  void main() {
    vUv = uv;
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorld = world.xyz;
    vNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * world;
  }`;

/** The Gaṅgā. `uv.x` runs downstream. */
export const fallFragment = /* glsl */ `
  uniform float uTime, uGhost, uSky;
  varying vec2 vUv;
  varying vec3 vWorld, vNormal;
  ${noise}
  ${wedge}
  void main() {
    if (uSky < 0.5 && wedgeEdge(vWorld.xz) < 0.0 && vWorld.y < 0.0) discard;
    float facing = abs(dot(normalize(vNormal), normalize(cameraPosition - vWorld)));
    float body = pow(facing, 1.6);
    float thread = smoothstep(0.82, 0.95, facing);
    float run = vWorld.y * 1.5 + uTime * 1.1;
    float strands = 0.45 + 0.9 * noise(vec2(vUv.y * 22.0, run)) * noise(vec2(vUv.y * 9.0, run * 0.4 + 7.0));
    float ends = uSky > 0.5
      ? smoothstep(0.0, 0.75, vUv.x)
      : smoothstep(0.0, 0.04, vUv.x) * (1.0 - smoothstep(0.80, 1.0, vUv.x) * 0.7);
    vec3 col = mix(vec3(0.42, 0.66, 0.95), vec3(1.0, 0.97, 0.9), strands);
    float alpha = mix(body * strands * ends * (uSky > 0.5 ? 0.55 : 0.95), 0.4 * ends * thread, uGhost);
    gl_FragColor = vec4(col * alpha, alpha);
  }`;

export const cloudVertex = /* glsl */ `
  attribute vec4 puff;
  uniform float uTime;
  varying vec2 vUv;
  varying float vSeed, vHeight, vSun;
  void main() {
    // puff is (angle, radius, height, size). Each belt drifts at its own slow pace.
    float a = puff.x + uTime * 0.012 * (1.4 - 0.12 * puff.z);
    vec3 centre = vec3(cos(a) * puff.y, puff.z, sin(a) * puff.y);
    vec4 view = modelViewMatrix * vec4(centre, 1.0);
    view.xy += position.xy * puff.w * vec2(2.5, 0.72);
    vUv = position.xy;
    vSeed = puff.x * 13.0;
    vHeight = puff.z;
    vSun = dot(vec2(cos(a), sin(a)), normalize(vec2(0.86, 0.42)));
    gl_Position = projectionMatrix * view;
  }`;

export const cloudFragment = /* glsl */ `
  uniform float uTime, uShow;
  varying vec2 vUv;
  varying float vSeed, vHeight, vSun;
  ${noise}
  void main() {
    float d = length(vUv);
    float body = fbm(vUv * vec2(3.4, 1.9) + vSeed + vec2(uTime * 0.02, 0.0));
    float alpha = smoothstep(0.30, 0.78, body + 0.42 * (1.0 - d) - 0.10) * smoothstep(1.0, 0.45, d);
    float crown = smoothstep(-0.5, 0.7, vUv.y + body - 0.5);
    vec3 shade = vec3(0.075, 0.095, 0.20);
    vec3 warm = mix(vec3(0.34, 0.24, 0.30), vec3(1.0, 0.66, 0.36), smoothstep(-0.4, 0.9, vSun));
    gl_FragColor = vec4(mix(shade, warm, crown * 0.8), alpha * 0.62 * uShow);
  }`;

export const lightsVertex = /* glsl */ `
  attribute float phase;
  uniform float uTime, uRatio, uHeight;
  varying float vLight;
  void main() {
    vLight = 0.72 + 0.28 * sin(uTime * (0.8 + phase) + phase * 40.0);
    vec4 view = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * view;
    gl_PointSize = clamp((1.0 + phase) * 26.0 / -view.z, 1.4, 5.0) * uRatio;
  }`;

export const lightsFragment = /* glsl */ `
  uniform float uShow;
  varying float vLight;
  void main() {
    float a = smoothstep(0.5, 0.05, length(gl_PointCoord - 0.5));
    gl_FragColor = vec4(vec3(1.0, 0.76, 0.42) * 1.5 * vLight * a * uShow, a * uShow);
  }`;

export const nimbusVertex = /* glsl */ `
  uniform float uSize;
  varying vec2 vUv;
  void main() {
    vUv = position.xy;
    vec4 view = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
    view.xy += position.xy * uSize;
    gl_Position = projectionMatrix * view;
  }`;

/** Glory behind the summit, with fine rays like the gilded halos in painted manuscripts. */
export const nimbusFragment = /* glsl */ `
  uniform float uShow, uTime;
  varying vec2 vUv;
  ${noise}
  void main() {
    float r = length(vUv);
    float a = atan(vUv.y, vUv.x);
    float ray = pow(0.5 + 0.5 * cos(a * 64.0), 10.0) * (0.55 + 0.45 * sin(a * 16.0 + uTime * 0.15));
    float soft = pow(max(0.0, 1.0 - r), 2.6);
    float rays = ray * smoothstep(0.16, 0.30, r) * pow(max(0.0, 1.0 - r), 2.0) * 0.30;
    vec3 col = mix(vec3(0.95, 0.42, 0.13), vec3(1.0, 0.80, 0.46), soft) * (soft * 0.34 + rays);
    col += (hash(gl_FragCoord.xy) - 0.5) / 160.0 * step(r, 1.0);
    gl_FragColor = vec4(max(col, 0.0) * uShow, 1.0);
  }`;

export const ordinaryVertex = /* glsl */ `
  varying vec3 vWorld;
  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorld = world.xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
  }`;

/** Contour lines of a mountain with everyday slopes. */
export const ordinaryFragment = /* glsl */ `
  uniform float uShow;
  varying vec3 vWorld;
  void main() {
    float level = vWorld.y / 0.525;
    float w = fwidth(level);
    float line = 1.0 - smoothstep(w * 0.7, w * 1.7, abs(fract(level + 0.5) - 0.5));
    vec3 n = normalize(cross(dFdx(vWorld), dFdy(vWorld)));
    float rim = pow(1.0 - abs(dot(n, normalize(cameraPosition - vWorld))), 3.0);
    // The contours are drawn from the bottom up.
    float drawn = smoothstep(0.0, 0.08, uShow * 1.08 - vWorld.y / 8.4);
    float a = (line * 0.42 + rim * 0.16 + 0.018) * drawn;
    gl_FragColor = vec4(vec3(0.40, 0.72, 0.95) * a, a);
  }`;
