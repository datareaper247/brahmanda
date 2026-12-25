export const faceVertex = /* glsl */ `
  varying vec2 vP;
  void main() {
    vP = position.xy;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }`;

/** The miniature. It turns from the first picture into the second round the clock face. */
export const paintingFragment = /* glsl */ `
  uniform sampler2D uBefore, uAfter;
  uniform float uDone, uGhost, uRadius, uTime;
  varying vec2 vP;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),
               mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  void main() {
    vec2 p = vP / uRadius;
    float r = length(p);
    vec2 uv = p * 0.5 + 0.5;
    // Clockwise from the top, with a ragged edge, as the hand of a clock would sweep it.
    float turn = fract(atan(p.x, p.y) / 6.2831853);
    float front = uDone * 1.16 - 0.08;
    float ragged = turn + (noise(p * 7.0) - 0.5) * 0.14;
    float changed = smoothstep(ragged - 0.02, ragged + 0.02, front);
    vec3 col = mix(texture2D(uBefore, uv).rgb, texture2D(uAfter, uv).rgb, changed);
    float seam = exp(-pow((front - ragged) * 28.0, 2.0)) * step(0.001, uDone) * step(uDone, 0.999);
    col += vec3(1.0, 0.7, 0.3) * seam * 0.6 * smoothstep(0.05, 0.3, r);
    col *= 0.82 * (1.0 - 0.45 * smoothstep(0.72, 1.0, r));
    float px = fwidth(r);
    float inside = smoothstep(1.0, 1.0 - px * 1.5, r);
    gl_FragColor = vec4(col, inside * (1.0 - uGhost));
  }`;

/**
 * The dial round each painting: a hairline that fills as time goes by and, where the text
 * gives no number, an unbroken drift of dust in place of beads.
 */
export const dialFragment = /* glsl */ `
  uniform float uDone, uCounted, uGhost, uTime, uRadius;
  uniform vec3 uTint;
  varying vec2 vP;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  void main() {
    float r = length(vP);
    float turn = fract(atan(vP.x, vP.y) / 6.2831853);
    float px = fwidth(r);
    float gone = step(turn, uDone) * step(0.0005, uDone);
    float rim = smoothstep(0.012 + px, 0.012 - px * 0.3, abs(r - uRadius));
    vec3 col = mix(uTint * 0.35, vec3(1.0, 0.7, 0.28), gone) * rim;
    float alpha = rim;
    if (uCounted < 0.5) {
      // Grains far too many to count.
      vec2 cell = vec2(turn * 520.0 + uTime * 0.35, (r - uRadius) * 38.0);
      vec2 id = floor(cell);
      id.x = mod(id.x, 520.0);
      vec2 f = fract(cell) - 0.5 - (vec2(hash(id), hash(id + 7.0)) - 0.5) * 0.6;
      float band = smoothstep(0.17, 0.07, abs(r - uRadius));
      float grain = smoothstep(0.42, 0.12, length(f)) * band * step(0.35, hash(id + 3.0));
      float twinkle = 0.7 + 0.3 * sin(uTime * 1.7 + hash(id) * 30.0);
      vec3 dust = mix(uTint * 0.45, vec3(1.0, 0.76, 0.36) * twinkle, gone);
      col = mix(col, dust, grain * (1.0 - rim));
      alpha = max(alpha, grain * mix(1.0, 0.6, uGhost));
    }
    gl_FragColor = vec4(col, alpha);
  }`;
