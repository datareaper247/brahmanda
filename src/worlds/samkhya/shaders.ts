const noise = /* glsl */ `
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),
               mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }`;

export const threadVertex = /* glsl */ `
  attribute vec3 tangent;
  attribute vec4 thread; // side, s, guna, phase
  uniform float uStage, uTime, uTurn, uGhost;
  uniform vec3 uFollow;
  varying float vSide, vS, vPulse, vFollow, vNear, vPhase;
  varying vec3 vTint;
  uniform vec3 uSattva, uRajas, uTamas;

  void main() {
    float c = cos(uTurn), d = sin(uTurn);
    mat3 turn = mat3(c, 0.0, -d, 0.0, 1.0, 0.0, d, 0.0, c);
    vec4 view = modelViewMatrix * vec4(turn * position, 1.0);
    vec3 along = mat3(modelViewMatrix) * (turn * tangent);
    vec3 across = normalize(cross(along, view.xyz));

    vSide = thread.x;
    vS = thread.y;
    vec3 pick = vec3(equal(vec3(0.0, 1.0, 2.0), vec3(thread.z)));
    vTint = pick.x * uSattva + pick.y * uRajas + pick.z * uTamas;
    vFollow = dot(pick, uFollow);
    // Rajas is the one that moves, so its light runs fastest. Tamas barely stirs.
    float speed = dot(pick, vec3(0.16, 0.34, 0.06));
    vPulse = pow(0.5 + 0.5 * sin(6.2831 * (vS * 1.5 - uTime * speed + thread.w)), 6.0);

    // Threads on the far side of the stem are dimmer, which is what makes it look round.
    vec3 outward = normalize(mat3(modelViewMatrix) * (turn * vec3(position.x, 0.0, position.z)));
    float stem = smoothstep(0.8, 1.05, vS);
    vNear = mix(1.0, smoothstep(-0.25, 0.75, dot(outward, normalize(-view.xyz))), stem);
    vPhase = thread.w;

    float pixel = -view.z * 0.00105;
    float width = max(0.011 + 0.008 * smoothstep(1.0, 0.0, vS), pixel * 0.85);
    view.xyz += across * thread.x * width * mix(1.0, 0.75, uGhost);
    gl_Position = projectionMatrix * view;
  }`;

export const threadFragment = /* glsl */ `
  uniform float uStage, uGhost;
  varying float vSide, vS, vPulse, vFollow, vNear, vPhase;
  varying vec3 vTint;

  void main() {
    float grown = min(uStage, 3.0);
    if (vS > grown) discard;
    float edge = 1.0 - smoothstep(0.35, 1.0, abs(vSide));
    // The cloth has no rim. It thins into the dark, since the unmanifest can't be seen.
    float rim = smoothstep(0.02, 0.42, vS);
    float tip = exp(-(grown - vS) * 26.0) * step(uStage, 2.98) * step(1.02, uStage);
    float gathered = smoothstep(0.55, 1.0, vS);
    vec3 col = vTint * (0.4 + 0.12 * gathered + 0.7 * vPulse) * mix(0.35, 1.0, vNear);
    col += tip * vec3(1.6, 1.2, 0.7);
    col = mix(col, vec3(0.6, 0.5, 0.33), uGhost);
    float alpha = edge * rim * mix(0.12, 1.0, vFollow) * mix(0.12, 1.0, vNear);
    alpha *= 1.0 - uGhost * step(0.3334, vPhase);
    gl_FragColor = vec4(col, alpha * mix(0.9, 0.7, uGhost));
  }`;

export const petalVertex = /* glsl */ `
  attribute vec4 place; // angle, from, to, half width
  attribute vec4 traits; // order, depth, family, seed
  attribute vec3 color, deep;
  uniform float uStage, uTime, uFlowerY;
  uniform vec3 uWitness;
  varying vec2 vUv2;
  varying vec3 vColor, vDeep, vNormal2, vWorld, vTraits;
  varying float vHalf, vLength, vGrown;

  float profile(float v, float family) {
    // Gross elements are the fullest petals, the subtle ones the slimmest.
    float swell = family > 1.5 ? 1.25 : 1.6;
    return pow(max(0.0, sin(3.14159 * pow(v, swell))), 0.92) + 0.035 * (1.0 - v);
  }

  vec3 shape(float u, float v, float open) {
    float breath = 0.02 * sin(uTime * 0.5 + traits.w * 6.28) * v;
    float reach = mix(place.y, place.z, v * open);
    float across = u * profile(v, traits.z) * place.w * smoothstep(0.1, 1.0, open);
    float curl = traits.z < 0.5 ? 1.5 : 0.75;
    float t = reach / 5.4;
    float z = traits.y + curl * t * t + breath * 3.0;
    z += (0.34 - 0.1 * traits.z) * u * u * profile(v, traits.z) * open;
    float a = place.x * mix(0.72, 1.0, open) + breath * 0.25;
    vec2 dir = vec2(sin(a), cos(a));
    return vec3(dir * reach + vec2(dir.y, -dir.x) * across, z) + vec3(0.0, uFlowerY, 0.0);
  }

  void main() {
    float raw = clamp(uStage - traits.x + 1.0, 0.0, 1.0);
    float open = raw * raw * (3.0 - 2.0 * raw);
    float u = position.x, v = position.y;
    vec3 p = shape(u, v, open);
    vec3 du = shape(u + 0.02, v, open) - p;
    vec3 dv = shape(u, min(v + 0.01, 1.01), open) - p;
    vNormal2 = normalize(cross(du, dv) * 1000.0 + vec3(0.0, 0.0, 1e-5));
    vUv2 = vec2(u, v);
    vColor = color;
    vDeep = deep;
    vTraits = traits.xzw;
    vHalf = profile(v, traits.z) * place.w * open;
    vLength = (place.z - place.y) * open;
    vGrown = open;
    vec4 world = modelMatrix * vec4(p, 1.0);
    vWorld = world.xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
    if (raw <= 0.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  }`;

export const petalFragment = /* glsl */ `
  uniform vec3 uWitness, uSattva, uRajas, uTamas, uFollow, uHeart;
  uniform float uGhost, uTime;
  varying vec2 vUv2;
  varying vec3 vColor, vDeep, vNormal2, vWorld, vTraits;
  varying float vHalf, vLength, vGrown;
  ${noise}

  float line(float x, float width) {
    float w = fwidth(x) + 1e-5;
    return 1.0 - smoothstep(width, width + w * 1.3, abs(x));
  }

  void main() {
    float u = vUv2.x, v = vUv2.y;
    float family = vTraits.y;
    vec3 n = normalize(vNormal2) * (gl_FrontFacing ? 1.0 : -1.0);
    vec3 view = normalize(cameraPosition - vWorld);

    // Painted ground: dark at the throat, full colour at the shoulder, pale towards the tip.
    float grain = noise(vec2(u * 26.0, v * vLength * 24.0) + vTraits.z * 90.0);
    float wash = noise(vec2(u * 2.6, v * vLength * 2.2) + vTraits.z * 31.0);
    vec3 col = mix(vDeep, vColor, smoothstep(0.22, 0.84, v + 0.3 * (wash - 0.5)));
    float blush = smoothstep(0.62, 1.0, v) * (0.35 + 0.65 * abs(u));
    col = mix(col, mix(vColor, vec3(1.0, 0.92, 0.8), 0.62), blush * 0.72);
    col *= 0.86 + 0.28 * grain;

    // The warp. The three strands of the stem carry on up every petal.
    float count = family < 0.5 ? 15.0 : 11.0;
    float lane = u * count * 0.5 + 0.5;
    float index = floor(lane);
    float near = fwidth(lane);
    float warp = (1.0 - smoothstep(0.055, 0.055 + near * 1.3, abs(fract(lane) - 0.5))) * (1.0 - smoothstep(0.35, 0.9, near));
    float kind = mod(index + 30.0, 3.0);
    vec3 strand = kind < 0.5 ? uRajas : kind < 1.5 ? uSattva : uTamas;
    float carried = kind < 0.5 ? uFollow.y : kind < 1.5 ? uFollow.x : uFollow.z;
    float run = pow(0.5 + 0.5 * sin(6.2831 * (v * 1.2 - uTime * (kind < 0.5 ? 0.3 : 0.12) + index * 0.37 + vTraits.z)), 8.0);
    float over = 0.6 + 0.4 * sin(v * vLength * 38.0 + index * 3.14159);
    col = mix(col, strand * 0.95 + 0.04, warp * (0.22 + 0.3 * over) * carried);

    // The weft, fine enough to notice only close up.
    float pick = v * vLength * 12.0 - u * u * 1.4;
    float weft = (1.0 - smoothstep(0.12, 0.12 + fwidth(pick) * 1.4, abs(fract(pick) - 0.5))) * (1.0 - smoothstep(0.25, 0.6, fwidth(pick)));
    col = mix(col, col * 1.45 + 0.03, weft * 0.35 * (1.0 - warp));

    float rim = (1.0 - abs(u)) * vHalf;
    float outline = line(rim - 0.016, 0.009);
    float inner = line(rim - 0.062, 0.003) * step(0.16, vHalf);
    float gilt = max(outline, inner * 0.75) * smoothstep(0.0, 0.05, v);

    // Cool light from the witness on one side, warm light from the heart of the flower.
    vec3 toWitness = normalize(uWitness - vWorld);
    vec3 toHeart = uHeart - vWorld;
    float cool = 0.5 + 0.5 * dot(n, toWitness);
    float warm = (0.35 + 0.65 * max(0.0, dot(n, normalize(toHeart + vec3(0.0, 0.0, 2.2))))) / (1.0 + dot(toHeart, toHeart) * 0.13);
    vec3 lit = col * (vec3(0.82, 0.88, 1.12) * (0.13 + 0.5 * cool * cool) + vec3(1.3, 0.84, 0.5) * warm * 0.62);
    lit += vec3(0.7, 0.8, 1.0) * pow(max(0.0, dot(reflect(-toWitness, n), view)), 18.0) * 0.16;
    // A petal in front shades the throat of the one behind it.
    lit *= mix(1.0, smoothstep(0.0, 0.75, v), family < 0.5 ? 0.72 : 0.35);
    lit = mix(lit, vec3(0.98, 0.66, 0.28) * (0.34 + 0.36 * cool + 0.3 * warm), gilt * 0.88);
    lit += strand * warp * run * 0.5 * carried;
    lit += vec3(1.3, 0.95, 0.5) * exp(-(1.0 - v) * 9.0) * (1.0 - smoothstep(0.7, 1.0, vGrown)) * 0.9;

    // Kārikā 25: sattva predominates in the eleven, tamas in the five, and rajas drives both.
    float share = family < 0.5 ? uFollow.x : uFollow.z;
    float all = step(2.5, dot(uFollow, vec3(1.0)));
    lit *= mix(mix(0.1, 1.0, max(share, uFollow.y * 0.42)), 1.0, all);
    lit += gilt * uRajas * uFollow.y * (1.0 - all) * 0.9;

    float midrib = line(u * vHalf, 0.007) * (1.0 - smoothstep(0.86, 0.9, v));
    vec3 bare = mix(vec3(0.005, 0.006, 0.01), vec3(0.82, 0.66, 0.4), max(outline * smoothstep(0.0, 0.05, v), midrib * 0.75));
    lit = mix(lit, bare * mix(0.3, 1.0, max(max(share, uFollow.y), all)), uGhost);
    gl_FragColor = vec4(lit, 1.0);
  }`;

export const witnessVertex = /* glsl */ `
  attribute vec4 seat; // position, size
  attribute float rank;
  varying vec2 vPoint;
  varying float vRank;
  void main() {
    vPoint = position.xy * 2.0;
    vRank = rank;
    // Always face-on, so it looks the same from wherever you stand.
    vec4 view = modelViewMatrix * vec4(seat.xyz, 1.0);
    view.xy += position.xy * 2.0 * seat.w;
    gl_Position = projectionMatrix * view;
  }`;

export const witnessFragment = /* glsl */ `
  uniform float uMany, uGhost;
  varying vec2 vPoint;
  varying float vRank;
  void main() {
    float r = length(vPoint);
    float w = fwidth(r);
    float ring = 1.0 - smoothstep(0.004, 0.004 + w * 1.4, abs(r - 0.42));
    float inside = smoothstep(0.1, 0.42, r) * step(r, 0.42);
    float outside = step(0.42, r) * pow(max(0.0, 1.0 - (r - 0.42) / 0.58), 3.0);
    float glow = pow(inside, 5.0) * 0.16 + outside * outside * 0.2;
    float present = vRank < 0.5 ? 1.0 : clamp(uMany * 9.0 - vRank + 1.0, 0.0, 1.0) * 0.72;
    float light = ring * 0.9 + glow * (1.0 - uGhost);
    gl_FragColor = vec4(vec3(0.86, 0.92, 1.0) * light * present, 1.0);
  }`;
