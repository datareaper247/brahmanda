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

/** The same two lamps and sky fill that light the enamel rings, so painted parts sit with them. */
const lamplight = /* glsl */ `
  uniform vec3 uSun, uMoon;
  uniform float uGain;
  const vec3 GOLD = vec3(1.0, 0.5, 0.11);
  struct Light { vec3 on; float gloss; };
  Light lamplight(vec3 at, vec3 n) {
    vec3 view = normalize(cameraPosition - at);
    vec3 toSun = uSun - at, toMoon = uMoon - at;
    float sunFall = 1.0 / (1.0 + dot(toSun, toSun) * 0.1);
    float moonFall = 1.0 / (1.0 + dot(toMoon, toMoon) * 0.2);
    Light l;
    l.on = vec3(1.0, 0.76, 0.48) * (0.3 + 0.7 * max(0.0, dot(n, normalize(toSun)))) * sunFall * 3.0
      + vec3(0.7, 0.82, 1.0) * (0.35 + 0.65 * max(0.0, dot(n, normalize(toMoon)))) * moonFall * 1.7
      + vec3(0.5, 0.58, 0.95) * (0.24 + 0.14 * n.y);
    l.gloss = pow(max(0.0, dot(reflect(-normalize(toSun), n), view)), 38.0) * sunFall * 1.5
      + pow(max(0.0, dot(reflect(-normalize(toMoon), n), view)), 46.0) * moonFall * 0.8;
    return l;
  }`;

export const discVertex = /* glsl */ `
  varying vec2 vP;
  varying vec3 vWorld, vNormal;
  void main() {
    vP = vec2(position.x, -position.z);
    vec4 w = modelMatrix * vec4(position, 1.0);
    vWorld = w.xyz;
    vNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * w;
  }`;

/**
 * The painted centre of each wheel. MEDAL picks the subject. Coordinates run to 1 at the
 * edge, and angles are measured anticlockwise from the wheel's own zero mark.
 */
export const discFragment = /* glsl */ `
  uniform float uTime, uGhost, uRadius, uCount, uPhase;
  uniform vec3 uInk[4];
  varying vec2 vP;
  varying vec3 vWorld, vNormal;
  ${noise}
  ${lamplight}
  const float PI = 3.14159265;
  const float TAU = 6.2831853;

  float px;
  float inside(float d) { return smoothstep(px, -px, d); }
  float line(float d, float w) { return smoothstep(w + px, w - px, abs(d)) * min(1.0, 2.2 * w / px + 0.25); }
  vec2 spin(vec2 p, float a) { return mat2(cos(a), -sin(a), sin(a), cos(a)) * p; }

  // One ring of pointed petals, n of them, from r0 to r1. x is the signed distance, y the petal's own length.
  vec3 petals(vec2 p, float n, float r0, float r1, float turn) {
    float a = (atan(p.y, p.x) / TAU + turn / n) * n;
    float k = (fract(a) - 0.5) * TAU / n;
    float r = length(p);
    vec2 q = r * vec2(cos(k), sin(k));
    float v = clamp((q.x - r0) / (r1 - r0), 0.0, 1.0);
    float wide = min(r1 * sin(PI / n) * 1.12, (r1 - r0) * 0.62);
    float w = wide * pow(max(0.0, sin(PI * pow(v, 0.72))), 0.85);
    float d = (abs(q.y) - w) * 0.75;
    d = max(d, max(r0 - q.x, q.x - r1));
    return vec3(d, v, q.y / max(wide, 1e-3));
  }

  void lay(inout vec3 col, inout float gold, vec3 petal, vec3 root, vec3 tip) {
    float in_ = inside(petal.x);
    vec3 ink = mix(root, tip, smoothstep(0.1, 0.95, petal.y));
    ink *= 0.82 + 0.3 * smoothstep(0.5, 0.0, abs(petal.z)) - 0.25 * smoothstep(0.35, 0.0, petal.y);
    float veins = smoothstep(0.7, 1.0, abs(sin(petal.z * 11.0))) * 0.16;
    col = mix(col, ink * (1.0 - veins), in_);
    gold = mix(gold, 0.0, in_);
    gold = max(gold, line(petal.x, 0.006));
  }

  // Four rings of petals round a seed head.
  void lotus(vec2 p, float n, inout vec3 col, inout float gold) {
    lay(col, gold, petals(p, n, 0.40, 0.97, 0.5), uInk[0] * 0.8, uInk[1]);
    lay(col, gold, petals(p, n, 0.30, 0.80, 0.0), uInk[2] * 0.7, uInk[2]);
    float m = max(8.0, floor(n / 2.0 + 0.5));
    lay(col, gold, petals(p, m, 0.18, 0.58, 0.5), uInk[1] * 0.7, uInk[3]);
    lay(col, gold, petals(p, m, 0.12, 0.40, 0.0), uInk[0], uInk[1] * 1.1);
    float r = length(p);
    float seed = inside(r - 0.185);
    col = mix(col, vec3(0.62, 0.40, 0.07), seed);
    vec2 g = spin(p, 0.4) * 22.0;
    float pips = inside((length(fract(g) - 0.5) - 0.26) / 22.0) * inside(r - 0.15);
    col = mix(col, vec3(0.16, 0.24, 0.07), pips);
    gold = mix(gold, 0.0, seed);
    gold = max(gold, line(r - 0.185, 0.009));
  }

  void main() {
    vec2 p = vP / uRadius;
    float r = length(p);
    float a = atan(p.y, p.x);
    float turn = fract(a / TAU);
    px = max(fwidth(p.x), fwidth(p.y)) * 0.75 + 1e-5;
    vec3 col = uInk[0] * 0.4;
    vec3 light = vec3(0.0);
    float gold = 0.0;
    float ruled = 0.0;

    #if MEDAL == 0
      lotus(p, uCount, col, gold);

    #elif MEDAL == 1
      // An eye. The lids fall and lift once every few seconds.
      float beat = fract(uTime / 3.6);
      float open = 1.0 - smoothstep(0.86, 0.92, beat) * (1.0 - smoothstep(0.94, 1.0, beat));
      lay(col, gold, petals(p, 24.0, 0.52, 0.98, 0.0), uInk[1] * 0.5, uInk[1]);
      vec2 e = p * vec2(1.0, 1.0);
      float x = clamp(e.x / 0.86, -1.0, 1.0);
      float bow = 0.40 * pow(max(0.0, 1.0 - x * x), 0.72);
      float upper = mix(-0.16, 1.0, open) * bow;
      float white = max(e.y - upper, -e.y - bow * 0.78);
      float socket = max(e.y - bow * 1.28, -e.y - bow * 1.05);
      col = mix(col, vec3(0.70, 0.36, 0.16), inside(socket));
      gold = mix(gold, 0.0, inside(socket));
      gold = max(gold, line(socket, 0.012));
      vec3 ball = vec3(0.62, 0.57, 0.48) * (0.72 + 0.4 * smoothstep(-0.2, 0.3, e.y + 0.12));
      float iris = length(e) - 0.265;
      float ray = 0.6 + 0.6 * noise(vec2(a * 14.0, r * 7.0));
      ball = mix(ball, mix(vec3(0.09, 0.03, 0.01), vec3(0.42, 0.18, 0.05), smoothstep(0.1, 0.26, r)) * ray * 1.15, inside(iris));
      ball = mix(ball, vec3(0.006), inside(length(e) - 0.125));
      ball = mix(ball, vec3(0.006), line(iris, 0.014));
      ball += vec3(1.0) * inside(length(e - vec2(-0.08, 0.10)) - 0.035) * 0.9;
      col = mix(col, ball, inside(white));
      gold = mix(gold, 0.0, inside(white));
      float kohl = line(white, 0.022) * inside(socket);
      col = mix(col, vec3(0.006, 0.005, 0.01), kohl);
      gold *= 1.0 - kohl;
      gold = max(gold, line(iris + 0.09, 0.004) * inside(white));

    #elif MEDAL == 2
      // Water in a basin, rings spreading from the bowl that floats on it.
      vec2 s = vec2(turn * 40.0, r * 12.0 - uTime * 0.12);
      float row = floor(s.y);
      vec2 q = fract(vec2(s.x + mod(row, 2.0) * 0.5, s.y)) - vec2(0.5, 0.0);
      float scale = line((length(q * vec2(1.7, 1.0)) - 0.82) * 0.07, 0.006) + 0.5 * line((length(q * vec2(1.7, 1.0)) - 0.5) * 0.07, 0.004);
      float ripple = 0.5 + 0.5 * sin(r * 46.0 - uTime * 1.6);
      col = mix(vec3(0.01, 0.10, 0.19), vec3(0.03, 0.30, 0.40), fbm(p * 5.0 + uTime * 0.05));
      col += vec3(0.25, 0.62, 0.66) * scale * 0.65 * smoothstep(0.2, 0.4, r);
      col += vec3(0.16, 0.42, 0.46) * pow(ripple, 6.0) * exp(-r * 2.4);
      light += vec3(1.0, 0.62, 0.25) * pow(ripple, 10.0) * exp(-r * 3.0) * 0.25;
      gold = line(r - 0.975, 0.012);

    #elif MEDAL == 3
      // Day on one side and night on the other, with a twilight between each.
      float side = p.y;
      float dusk = exp(-abs(side) * 9.0);
      float ray = abs(fract(a / TAU * 48.0) - 0.5) * 2.0;
      vec3 day = mix(vec3(0.92, 0.50, 0.07), vec3(0.72, 0.17, 0.05), smoothstep(0.1, 1.0, r));
      day = mix(day, vec3(1.0, 0.72, 0.22), inside((ray - mix(0.9, 0.18, r)) * r * 0.06));
      vec3 night = mix(vec3(0.035, 0.06, 0.20), vec3(0.012, 0.016, 0.07), r);
      vec2 cell = p * 11.0;
      vec2 id = floor(cell);
      vec2 o = fract(cell) - 0.5 - 0.5 * (vec2(hash(id), hash(id + 9.0)) - 0.5);
      float star = max(0.0, 1.0 - (abs(o.x) + abs(o.y)) * (5.0 + 9.0 * hash(id + 3.0)) - 3.0 * abs(o.x * o.y));
      night += vec3(0.95, 0.9, 0.7) * smoothstep(0.1, 0.5, star) * step(0.35, hash(id + 5.0));
      col = mix(night, day, inside(-side));
      col = mix(col, vec3(0.72, 0.13, 0.10), dusk * 0.85);
      light += vec3(0.9, 0.25, 0.06) * dusk * 0.12 + day * inside(-side) * 0.08;
      gold = max(line(side, 0.007), line(r - 0.975, 0.012));
      ruled = line(side, 0.005);

    #elif MEDAL == 4
      // Six seasons of two months, in two halves of six months each.
      float part = turn * 6.0;
      float sector = floor(part);
      // The northern half-year begins in the cold season, so spring comes second.
      float k = mod(sector + 5.0, 6.0);
      float mid = (sector + 0.5) / 6.0 * TAU;
      vec2 q = spin(p, mid - PI * 0.5);
      vec2 b = q - vec2(0.0, 0.62);
      vec3 ground = k < 0.5 ? vec3(0.30, 0.44, 0.10) : k < 1.5 ? vec3(0.80, 0.34, 0.05)
        : k < 2.5 ? vec3(0.05, 0.16, 0.34) : k < 3.5 ? vec3(0.10, 0.36, 0.52)
        : k < 4.5 ? vec3(0.46, 0.30, 0.10) : vec3(0.26, 0.30, 0.44);
      col = pow(ground, vec3(1.25)) * (0.32 + 0.62 * r) * (0.85 + 0.3 * fbm(p * 7.0 + k));
      vec3 mark = vec3(0.0);
      if (k < 0.5) {
        // Spring: a flowering spray.
        for (int i = 0; i < 5; i++) {
          float t = float(i) / 5.0 * TAU;
          vec3 f = petals(b - 0.13 * vec2(cos(t), sin(t)), 5.0, 0.0, 0.075, t);
          col = mix(col, vec3(0.98, 0.62, 0.62), inside(f.x));
          gold = max(gold, line(f.x, 0.004));
        }
        vec3 f = petals(b, 7.0, 0.01, 0.10, 0.0);
        col = mix(col, vec3(0.95, 0.75, 0.20), inside(f.x));
        gold = max(gold, line(f.x, 0.004));
      } else if (k < 1.5) {
        // Summer: the sun at its height.
        vec3 f = petals(b, 16.0, 0.10, 0.26, 0.0);
        col = mix(col, vec3(1.0, 0.72, 0.16), inside(f.x));
        col = mix(col, vec3(1.0, 0.84, 0.36), inside(length(b) - 0.115));
        gold = max(gold, max(line(f.x, 0.004), line(length(b) - 0.115, 0.005)));
        light += vec3(1.0, 0.5, 0.1) * exp(-length(b) * 9.0) * 0.5;
      } else if (k < 2.5) {
        // Rains.
        float cloud = min(length(b - vec2(-0.10, 0.10)) - 0.10, min(length(b - vec2(0.03, 0.13)) - 0.12, length(b - vec2(0.15, 0.09)) - 0.085));
        float fall = line(abs(fract((b.x + b.y * 0.25) * 17.0) - 0.5) / 17.0, 0.0045) * step(-0.22, b.y) * step(b.y, 0.08) * step(abs(b.x + b.y * 0.25), 0.2);
        fall *= step(0.35, fract(b.y * 9.0 + hash(vec2(floor((b.x + b.y * 0.25) * 17.0), 1.0)) + uTime * 0.8));
        col = mix(col, vec3(0.62, 0.80, 0.92), fall);
        col = mix(col, vec3(0.16, 0.20, 0.34), inside(cloud));
        gold = max(gold, line(cloud, 0.005));
      } else if (k < 3.5) {
        // Autumn: a lotus on clear water.
        vec3 f = petals(b, 11.0, 0.02, 0.20, 0.5);
        vec3 g = petals(b, 9.0, 0.0, 0.125, 0.0);
        col = mix(col, mix(vec3(0.84, 0.32, 0.46), vec3(0.80, 0.56, 0.60), f.y), inside(f.x));
        col = mix(col, vec3(0.72, 0.60, 0.54), inside(g.x));
        gold = max(gold, max(line(f.x, 0.004), line(g.x, 0.004)));
      } else if (k < 4.5) {
        // Early winter: ears of grain.
        for (int i = -1; i <= 1; i++) {
          vec2 s = spin(b + vec2(0.0, 0.22), float(i) * 0.38);
          float grain = length(vec2(abs(s.x) - 0.026, mod(s.y, 0.05) - 0.025) * vec2(1.0, 0.7)) - 0.018;
          grain = max(grain, max(0.14 - s.y, s.y - 0.42));
          col = mix(col, vec3(0.98, 0.78, 0.26), inside(grain));
          gold = max(gold, line(s.x, 0.004) * step(0.0, s.y) * step(s.y, 0.42));
        }
      } else {
        // The cold season: frost.
        vec2 s = b;
        float t = atan(s.y, s.x);
        t = mod(t + PI / 6.0, PI / 3.0) - PI / 6.0;
        s = length(s) * vec2(cos(t), sin(t));
        float ice = line(s.y, 0.005) * step(s.x, 0.21);
        ice = max(ice, line(abs(s.y) - (s.x - 0.11) * 0.8, 0.005) * step(0.11, s.x) * step(s.x, 0.165));
        ice = max(ice, line(abs(s.y) - (s.x - 0.05) * 0.8, 0.005) * step(0.05, s.x) * step(s.x, 0.095));
        col = mix(col, vec3(0.90, 0.96, 1.0), ice);
      }
      float bar = (abs(fract(part + 0.5) - 0.5)) / 6.0 * TAU * r;
      gold = max(gold, max(line(bar, 0.006), max(line(r - 0.975, 0.012), line(r - 0.28, 0.007))) );
      vec3 inner = petals(p, 12.0, 0.05, 0.27, 0.0).xyz;
      if (r < 0.28) { col = uInk[1] * 0.4; gold = line(r - 0.28, 0.007); lay(col, gold, inner, uInk[2], uInk[3]); }
      ruled = max(line(bar, 0.003) * 0.5, line(p.y, 0.006));

    #elif MEDAL == 5
      // The gods' day is the sun's half-year in the north, their night its half-year in the south.
      vec3 day = mix(vec3(0.98, 0.70, 0.20), vec3(0.10, 0.34, 0.62), smoothstep(0.15, 0.95, r));
      vec3 night = mix(vec3(0.10, 0.09, 0.30), vec3(0.015, 0.02, 0.09), smoothstep(0.1, 0.9, r));
      col = mix(night, day, inside(-p.y));
      float cloud = petals(p, 20.0, 0.70, 0.94, 0.0).x;
      col = mix(col, mix(vec3(0.20, 0.22, 0.44), vec3(0.62, 0.56, 0.48), inside(-p.y)), inside(cloud));
      gold = line(cloud, 0.005);
      for (int i = 0; i < 6; i++) gold = max(gold, line(r - 0.30 - 0.062 * float(i), 0.003) * 0.8);
      float path = 0.30 + 0.062 * 2.5 + 0.155 * cos(a - PI * 0.5) * 1.0;
      float bead = length(vec2((abs(fract(turn * 36.0) - 0.5)) / 36.0 * TAU * r, r - path)) - 0.014;
      gold = max(gold, inside(bead));
      gold = max(gold, max(line(p.y, 0.006), line(r - 0.975, 0.012)));
      light += day * inside(-p.y) * 0.06;
      ruled = line(p.y, 0.005);

    #elif MEDAL == 6
      // The worlds of one day of Brahmā. At its end they burn, and the sea closes over them.
      float cycle = fract(uPhase);
      float burn = smoothstep(0.38, 0.72, cycle) - smoothstep(0.90, 1.0, cycle);
      float grain = fbm(p * 5.0 + 3.0) * 0.75 + 0.35 * r;
      float edge = grain - mix(1.25, -0.05, burn);
      float lost = smoothstep(-0.004, 0.012, edge);

      vec3 sea = mix(vec3(0.006, 0.018, 0.06), vec3(0.015, 0.07, 0.17), fbm(p * 4.0 + vec2(uTime * 0.04, 0.0)));
      vec2 s = vec2(turn * 72.0, r * 20.0 - uTime * 0.1);
      vec2 q = fract(vec2(s.x + mod(floor(s.y), 2.0) * 0.5, s.y)) - vec2(0.5, 0.0);
      sea += vec3(0.10, 0.32, 0.55) * line((length(q * vec2(1.5, 1.0)) - 0.85) * 0.05, 0.005) * 0.55 * smoothstep(0.42, 0.5, r);
      // The serpent whose coils are Brahmā's bed.
      float coil = r * 15.0 - turn;
      float body = abs(fract(coil) - 0.5) * 2.0;
      float bed = inside(r - 0.40) * step(0.07, r);
      float scales = 0.5 + 0.5 * sin(a * (40.0 + floor(coil) * 26.0)) * sin(coil * TAU * 2.0);
      vec3 snake = mix(vec3(0.05, 0.22, 0.26), vec3(0.40, 0.66, 0.52), smoothstep(0.75, 0.1, body)) * (0.7 + 0.5 * scales);
      sea = mix(sea, snake, bed * smoothstep(0.92, 0.74, body));
      float sleeper = exp(-r * r * 70.0);

      vec3 world;
      float g2 = 0.0;
      float ringId = floor((r - 0.16) / 0.115);
      float land = step(fract((r - 0.16) / 0.115), 0.55) * step(0.16, r) * step(r, 0.96);
      vec3 soil = mix(vec3(0.07, 0.20, 0.08), vec3(0.34, 0.13, 0.05), hash(vec2(ringId, 2.0)));
      soil = mix(soil, vec3(0.26, 0.05, 0.09), step(0.7, hash(vec2(ringId, 7.0))));
      // Mountains and groves in rows along each ring of land, and combed waves between them.
      float belt = fract((r - 0.16) / 0.115) / 0.55;
      float count = floor(14.0 + ringId * 9.0);
      vec2 m = vec2(fract(turn * count + ringId * 0.37) - 0.5, belt);
      float hill = m.y - 0.85 + abs(m.x) * 1.5;
      float hillOn = smoothstep(0.06, -0.06, hill) * step(0.15, m.y);
      vec3 rock = mix(vec3(0.55, 0.30, 0.07), vec3(0.10, 0.26, 0.40), step(0.5, hash(vec2(floor(turn * count + ringId * 0.37), ringId))));
      soil = mix(soil * (0.6 + 0.9 * fbm(p * 26.0)), rock * (0.5 + 0.8 * m.y - 0.7 * m.x), hillOn);
      float comb = 0.5 + 0.5 * sin(r * 330.0 + 2.2 * sin(a * (18.0 + ringId * 8.0) + uTime * 0.3));
      world = mix(vec3(0.015, 0.075, 0.19) + vec3(0.05, 0.20, 0.32) * comb * comb, soil, land);
      float shore = (abs(fract((r - 0.16) / 0.115 - 0.55 * step(0.275, fract((r - 0.16) / 0.115)) + 0.5) - 0.5)) * 0.115;
      g2 = max(g2, line(shore, 0.0035) * step(0.15, r) * step(r, 0.97));
      world = mix(world, vec3(0.26, 0.42, 0.14), inside(r - 0.16));
      lay(world, g2, petals(p, 8.0, 0.0, 0.15, 0.0), vec3(0.9, 0.5, 0.08), vec3(1.0, 0.75, 0.25));

      col = mix(world, sea, lost);
      gold = mix(g2, line(fract(coil) * 0.0 + body * 0.03 - 0.028, 0.002) * bed * 0.6, lost);
      float rim = exp(-abs(edge) * 34.0) * step(0.001, burn) * step(burn, 0.999);
      light += vec3(0.85, 0.20, 0.02) * rim * (1.0 + 0.7 * noise(p * 30.0 + uTime));
      light += vec3(1.0, 0.75, 0.40) * sleeper * lost * (0.85 + 0.15 * sin(uTime * 0.8));
            gold = max(gold, line(r - 0.985, 0.008));
      ruled = line(p.y, 0.005);
    #endif

    vec3 n = normalize(vNormal);
    float weave = noise(p * 90.0);
    vec3 bump = normalize(n + (vec3(noise(p * 38.0), 0.5, noise(p * 38.0 + 7.0)) - 0.5) * 0.14);
    Light l = lamplight(vWorld, bump);
    col *= 0.86 + 0.28 * weave;
    float bevel = clamp((dFdx(gold) - dFdy(gold)) * 1.4, -0.7, 1.4);
    vec3 metal = GOLD * (l.on * 0.75 + 0.08) * (0.62 + 0.76 * noise(p * 17.0)) * (1.0 + bevel) + vec3(1.0, 0.72, 0.36) * l.gloss * 1.6;
    vec3 lit = mix(col * l.on, metal, clamp(gold, 0.0, 1.0)) * uGain + light * min(uGain, 1.0) + vec3(1.0, 0.9, 0.75) * l.gloss * 0.25;
    vec3 bare = vec3(0.012, 0.014, 0.024) + vec3(1.0, 0.82, 0.5) * 0.7 * ruled;
    gl_FragColor = vec4(mix(lit, bare, uGhost), 1.0);
  }`;

/** A strip of parchment with one mark for each part, too many to give each its own cell. */
export const rulerFragment = /* glsl */ `
  uniform float uGhost, uInner, uOuter, uCount, uGroup;
  varying vec2 vP;
  varying vec3 vWorld, vNormal;
  ${noise}
  ${lamplight}
  void main() {
    float r = length(vP);
    float across = (r - uInner) / (uOuter - uInner);
    float turn = fract(atan(vP.y, vP.x) / 6.2831853) * uCount;
    // Width of a pixel in marks, from the radius, since the angle itself wraps.
    float wide = max(length(dFdx(vP)), length(dFdy(vP))) * uCount / (6.2831853 * r);
    float near = floor(turn + 0.5);
    float long_ = mod(near, uGroup) < 0.5 ? 0.96 : mod(near, uGroup * 0.5) < 0.5 ? 0.7 : 0.45;
    float mark = smoothstep(wide * 0.9 + 0.09, wide * 0.25 + 0.05, abs(turn - near)) * step(across, long_);
    // Marks finer than the screen melt into an even tone.
    mark = mix(mark, 0.28 * step(across, long_), smoothstep(0.35, 0.9, wide));
    float w = fwidth(across) * 1.2;
    float edge = 1.0 - smoothstep(0.05, 0.05 + w, min(across, 1.0 - across));
    Light l = lamplight(vWorld, normalize(vNormal));
    vec3 col = vec3(0.60, 0.50, 0.36) * (0.8 + 0.35 * noise(vP * 9.0));
    col = mix(col, vec3(0.05, 0.02, 0.03), mark * 0.9);
    col = mix(col, GOLD * 0.9, edge);
    vec3 bare = vec3(0.012, 0.014, 0.024) + vec3(1.0, 0.82, 0.5) * (0.6 * mark + 0.5 * edge);
    gl_FragColor = vec4(mix(col * l.on * uGain, bare, uGhost), 1.0);
  }`;

export const metalVertex = /* glsl */ `
  varying vec3 vWorld, vNormal, vLocal;
  void main() {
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

/** Beaten metal: a tint, two lamps, and a dark band where a polished thing mirrors the ground. */
export const metalFragment = /* glsl */ `
  uniform vec3 uTint;
  uniform float uGhost, uGlow;
  varying vec3 vWorld, vNormal, vLocal;
  ${noise}
  ${lamplight}
  void main() {
    vec3 n = normalize(vNormal);
    vec3 view = normalize(cameraPosition - vWorld);
    n *= sign(dot(n, view));
    float dents = noise(vLocal.xz * 24.0 + vLocal.y * 17.0);
    n = normalize(n + (dents - 0.5) * 0.18 * (1.0 - uGhost));
    Light l = lamplight(vWorld, n);
    float mirror = smoothstep(-0.25, 0.55, reflect(-view, n).y);
    vec3 col = uTint * l.on * (0.42 + 0.9 * mirror) * (0.8 + 0.4 * dents);
    col += vec3(1.0, 0.74, 0.40) * l.gloss * 1.9 + uTint * uGlow;
    float rim = pow(1.0 - max(0.0, dot(n, view)), 4.0);
    col += vec3(0.35, 0.45, 0.9) * rim * 0.16;
    gl_FragColor = vec4(col * uGain * (1.0 - uGhost) + vec3(1.0, 0.82, 0.5) * rim * uGhost * 0.5, 1.0);
  }`;

export const wallVertex = /* glsl */ `
  attribute vec4 aPlace;
  varying vec4 vPlace;
  varying vec3 vWorld, vNormal;
  void main() {
    // aPlace is (share of the yuga, height or depth on the face, yuga, face).
    vPlace = aPlace;
    vec4 w = modelMatrix * vec4(position, 1.0);
    vWorld = w.xyz;
    vNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * w;
  }`;

/** The yugas as four stretches of arcaded wall, one storey for each thousand years of the gods. */
export const wallFragment = /* glsl */ `
  uniform float uGhost;
  uniform vec3 uInks[4];
  varying vec4 vPlace;
  varying vec3 vWorld, vNormal;
  ${noise}
  ${lamplight}
  void main() {
    float yuga = floor(vPlace.z + 0.5);
    float storeys = 4.0 - yuga;
    vec3 ink = uInks[int(yuga)];
    float along = vPlace.x, up = vPlace.y;
    // A twelfth of each yuga is its dawn and a twelfth its dusk.
    float twilight = step(along, 1.0 / 12.0) + step(11.0 / 12.0, along);
    float w = fwidth(along) + 1e-5;
    float seam = 1.0 - smoothstep(w, 2.2 * w, min(abs(along - 1.0 / 12.0), abs(along - 11.0 / 12.0)));
    vec3 col = ink;
    float gold = seam;
    vec3 light = vec3(0.0);
    float ruled = seam;
    if (vPlace.w < 0.5) {
      // Outer and inner faces: ten niches to a thousand years, a hundred each.
      vec2 cell = vec2(along * storeys * 12.0, up * storeys);
      vec2 f = fract(cell) - vec2(0.5, 0.0);
      float px = max(fwidth(cell.x), fwidth(cell.y)) * 0.8;
      vec2 q = f - vec2(0.0, 0.5);
      float a = atan(q.x, max(q.y, 1e-4));
      float d = q.y < 0.0 ? abs(f.x) - 0.33 : length(q) - 0.33 * (0.95 + 0.35 * exp(-abs(a) * 3.2));
      d = max(d, 0.09 - f.y);
      float niche = smoothstep(px, -px, d);
      float lamp = exp(-dot(f - vec2(0.0, 0.26), f - vec2(0.0, 0.26)) * 26.0);
      col = mix(ink, ink * 0.16, niche);
      gold = max(gold, (1.0 - smoothstep(0.012, 0.012 + 1.3 * px, abs(d))) * 0.8);
      gold = max(gold, 1.0 - smoothstep(0.03, 0.03 + px, min(f.y, 1.0 - f.y)));
      light += vec3(1.0, 0.52, 0.16) * lamp * niche * (0.22 + 0.09 * storeys) * (0.8 + 0.4 * hash(floor(cell) + yuga * 9.0));
      vec2 b = min(vec2(along, up), 1.0 - vec2(along, up));
      vec2 bw = fwidth(b) * 1.4;
      ruled = max(ruled, 1.0 - min(smoothstep(0.0, bw.x, b.x), smoothstep(0.0, bw.y, b.y)));
    } else {
      float t = along * storeys * 12.0;
      float mark = 1.0 - smoothstep(fwidth(t), 2.0 * fwidth(t), abs(t - floor(t + 0.5)));
      col = ink * 0.8;
      col = mix(col, vec3(0.06, 0.02, 0.03), mark * 0.6 * step(up, 0.45));
      float e = min(up, 1.0 - up);
      gold = max(gold, 1.0 - smoothstep(0.06, 0.06 + fwidth(up) * 1.4, e));
      ruled = max(ruled, 1.0 - smoothstep(0.0, fwidth(up) * 1.6, e));
    }
    col = mix(col, col * vec3(1.15, 0.62, 0.62) + vec3(0.10, 0.02, 0.02), twilight * 0.8);
    vec3 n = normalize(vNormal);
    n = normalize(n + (noise(vWorld.xz * 20.0 + vWorld.y * 15.0) - 0.5) * 0.12);
    Light l = lamplight(vWorld, n);
    vec3 metal = GOLD * (l.on * 0.8 + 0.1) + vec3(1.0, 0.72, 0.36) * l.gloss * 1.6;
    vec3 lit = (mix(col * l.on, metal, gold) + light) * uGain;
    vec3 bare = vec3(0.012, 0.014, 0.024) + vec3(1.0, 0.82, 0.5) * 0.75 * ruled;
    gl_FragColor = vec4(mix(lit, bare, uGhost), 1.0);
  }`;
