export const flatVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }`;

/** The painted figure, lit from the heart as the breath fills. */
export const figureFragment = /* glsl */ `
  uniform sampler2D uPaint, uLine;
  uniform float uGhost, uAlpha, uWarm;
  uniform vec2 uHeart;
  varying vec2 vUv;
  void main() {
    vec4 c = mix(texture2D(uPaint, vUv), texture2D(uLine, vUv), uGhost);
    float a = c.a * uAlpha;
    if (a < 0.01) discard;
    vec2 d = (vUv - uHeart) * vec2(1.066, 1.0);
    // Held under the bloom's threshold, so the gold lines stay lines.
    vec3 col = c.rgb * 0.74 + vec3(1.0, 0.55, 0.22) * exp(-dot(d, d) * 75.0) * uWarm * 0.16;
    gl_FragColor = vec4(col, a);
  }`;

/** A lotus seen from above, drawn in polar coordinates, with a round space at its centre. */
export const lotusFragment = /* glsl */ `
  uniform float uTime, uGhost, uAlpha, uHole, uUnfold;
  varying vec2 vUv;
  const float PI = 3.14159265;

  // How far a ring of petals reaches in this direction.
  float reach(float a, float count, float turn, float inner, float tip) {
    float t = abs(fract((a + turn) / (2.0 * PI) * count) - 0.5) * 2.0;
    float point = pow(1.0 - t, 2.2) * 0.16;
    float round = sqrt(max(0.0, 1.0 - t * t * 0.92));
    return inner + (tip - inner) * (0.45 + 0.39 * round + point);
  }

  void main() {
    vec2 p = vUv * 2.0 - 1.0;
    float r = length(p);
    float a = atan(p.x, p.y);
    float px = fwidth(r) * 1.4;
    vec3 col = vec3(0.0);
    float alpha = 0.0;
    for (int i = 0; i < 3; i++) {
      float k = float(i);
      float count = 8.0 + 4.0 * step(k, 0.5) + 4.0 * step(k, 1.5) * step(k, 0.5);
      float turn = k * PI / 12.0 + uTime * 0.012 * (k - 1.0);
      float tip = uHole + (1.0 - uHole) * (1.0 - k * 0.2) * uUnfold;
      float edge = reach(a, count, turn, uHole * 0.9, tip);
      float inside = smoothstep(edge + px, edge - px, r);
      float along = clamp((r - uHole) / max(0.001, edge - uHole), 0.0, 1.0);
      float t = abs(fract((a + turn) / (2.0 * PI) * count) - 0.5) * 2.0;
      vec3 deep = mix(vec3(0.30, 0.04, 0.16), vec3(0.50, 0.09, 0.24), k * 0.5);
      vec3 pale = mix(vec3(0.88, 0.34, 0.48), vec3(1.0, 0.70, 0.66), k * 0.5);
      vec3 petal = mix(deep, pale, along * along);
      petal *= 0.82 + 0.18 * (1.0 - t);
      petal += vec3(1.0, 0.78, 0.45) * (1.0 - smoothstep(0.0, 0.07, t)) * 0.3 * along;
      float vein = abs(fract(t * 3.0 + 0.5) - 0.5);
      petal += vec3(0.9, 0.6, 0.35) * (1.0 - smoothstep(0.0, 0.08, vein)) * 0.1 * (1.0 - along);
      petal = mix(petal, vec3(0.035, 0.04, 0.09), uGhost);
      float rim = 1.0 - smoothstep(px, px * 2.6, abs(r - edge));
      col = mix(col, petal, inside);
      col = mix(col, vec3(0.82, 0.60, 0.30), rim);
      alpha = max(alpha, max(inside, rim));
    }
    float hole = smoothstep(uHole + px, uHole - px, r);
    col = mix(col, vec3(0.015, 0.02, 0.07), hole);
    float lip = 1.0 - smoothstep(px, px * 3.0, abs(r - uHole));
    col = mix(col, vec3(1.0, 0.76, 0.38), lip);
    alpha = max(alpha, max(hole, lip));
    if (alpha * uAlpha < 0.01) discard;
    gl_FragColor = vec4(col * 0.72, alpha * uAlpha);
  }`;

export const skyFragment = /* glsl */ `
  uniform sampler2D uPaint, uLine;
  uniform float uTime, uGhost, uAlpha;
  varying vec2 vUv;
  float blob(vec2 at, float size) {
    vec2 d = vUv - at;
    return exp(-dot(d, d) / (size * size));
  }
  void main() {
    vec4 c = mix(texture2D(uPaint, vUv), texture2D(uLine, vUv), uGhost);
    float a = c.a * uAlpha;
    if (a < 0.01) discard;
    float live = 1.0 - uGhost;
    float flicker = 0.6 + 0.25 * sin(uTime * 9.0) + 0.15 * sin(uTime * 23.0 + 1.0);
    float flash = pow(max(0.0, sin(uTime * 0.9)), 40.0);
    vec3 col = c.rgb;
    col += vec3(1.0, 0.45, 0.15) * blob(vec2(0.51, 0.30), 0.085) * flicker * 0.3 * live;
    col += vec3(0.7, 0.82, 1.0) * blob(vec2(0.76, 0.45), 0.16) * flash * 0.55 * live;
    col += vec3(1.0, 0.75, 0.35) * blob(vec2(0.266, 0.672), 0.09) * (0.5 + 0.5 * sin(uTime * 0.7)) * 0.18 * live;
    gl_FragColor = vec4(col * 0.7, a);
  }`;

export const starVertex = /* glsl */ `
  attribute vec2 look;
  uniform float uTime, uRatio;
  varying float vLight;
  void main() {
    vLight = 0.5 + 0.5 * sin(uTime * (0.8 + look.y * 1.7) + look.y * 40.0);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = look.x * uRatio;
  }`;

export const starFragment = /* glsl */ `
  uniform float uAlpha;
  varying float vLight;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.0, d) * uAlpha;
    gl_FragColor = vec4(vec3(1.0, 0.93, 0.78) * (0.25 + vLight * 0.8), a * vLight * 0.8);
  }`;

/** Motes of breath: in from the air before the face, up the nose and down to the heart. */
export const breathVertex = /* glsl */ `
  attribute vec4 seed;
  uniform float uFull, uTime, uRatio;
  uniform vec3 uFar, uNose, uBrow, uHeart;
  varying float vLight;
  vec3 path(float s) {
    if (s < 0.5) {
      float t = s * 2.0;
      vec3 bend = mix(uNose, uFar, 0.4) + vec3(0.0, -0.3, 0.1);
      vec3 from = uFar + vec3((seed.x - 0.5) * 1.7, (seed.y - 0.5) * 0.9, 0.0);
      return mix(mix(from, bend, t), mix(bend, uNose, t), t);
    }
    float t = (s - 0.5) * 2.0;
    return mix(mix(uNose, uBrow, t), mix(uBrow, uHeart, t), t);
  }
  void main() {
    float s = clamp(uFull * 1.6 - seed.z * 0.6, 0.0, 1.0);
    vec3 p = path(s);
    float loose = 1.0 - smoothstep(0.3, 0.55, s);
    p += vec3(sin(uTime * 0.9 + seed.w * 30.0), cos(uTime * 0.7 + seed.w * 50.0), 0.0) * (0.03 + 0.07 * loose);
    p.x += (seed.x - 0.5) * 0.06;
    vLight = smoothstep(0.0, 0.12, s) * (1.0 - smoothstep(0.9, 1.0, s));
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = (1.5 + seed.w * 5.0) * uRatio * 5.0 / -mv.z;
  }`;

export const breathFragment = /* glsl */ `
  uniform float uAlpha;
  varying float vLight;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.0, d) * vLight * uAlpha;
    gl_FragColor = vec4(vec3(0.55, 0.75, 0.95), a * 0.6);
  }`;
