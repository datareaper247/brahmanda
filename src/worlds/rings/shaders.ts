export const bandVertex = /* glsl */ `
  uniform float uInner, uOuter, uHeight, uTime, uWater;
  varying vec3 vWorld;
  varying float vAcross, vAngle, vRadius, vSide;

  void main() {
    // position holds (cos, across, sin). The ring itself is shaped here, so changing scale is two uniforms.
    float across = clamp(position.y, 0.0, 1.0);
    vSide = step(1.0001, position.y) + step(position.y, -0.0001);
    float radius = mix(uInner, uOuter, across);
    float lift = vSide > 0.5 ? -0.12 * uHeight : uHeight;
    if (uWater < 0.5 && vSide < 0.5) {
      lift *= 0.72 + 0.28 * smoothstep(0.0, 0.12, across) * smoothstep(1.0, 0.88, across);
    }
    float angle = atan(position.z, position.x);
    if (uWater > 0.5 && vSide < 0.5) {
      lift += 0.012 * sin(angle * 38.0 + uTime * 0.9 + across * 6.0) * min(1.0, (uOuter - uInner) * 2.0);
    }
    vAcross = across;
    vAngle = angle;
    vRadius = radius;
    vec4 world = modelMatrix * vec4(position.x * radius, lift, position.z * radius, 1.0);
    vWorld = world.xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
  }`;

export const bandFragment = /* glsl */ `
  uniform vec3 uColor, uNext, uDeep, uNextDeep;
  uniform float uInner, uOuter, uTime, uWater, uPour, uGhost, uGlow, uRivers, uHover;
  varying vec3 vWorld;
  varying float vAcross, vAngle, vRadius, vSide;

  const float TAU = 6.2831853;

  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),
               mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }

  // Overlapping scallops, after the way painted manuscripts draw water.
  float scallops(vec2 p) {
    float row = floor(p.y);
    float line = 0.0;
    for (int k = 0; k < 3; k++) {
      float r = row - float(k);
      float shift = mod(r, 2.0) * 0.5;
      vec2 c = vec2(floor(p.x - shift) + 0.5 + shift, r);
      vec2 q = p - c;
      q.x *= 2.0;
      float d = length(q);
      if (d < 1.0) {
        float w = fwidth(d) * 1.2 + 0.03;
        for (int j = 1; j <= 3; j++) {
          float edge = 1.0 - float(j - 1) * 0.29;
          line = max(line, (1.0 - smoothstep(0.0, w, abs(d - edge + 0.03))) * (1.15 - 0.3 * float(j)));
        }
        break;
      }
    }
    return line;
  }

  void main() {
    float width = uOuter - uInner;
    float turn = fract(vAngle / TAU + 0.5);
    float edge = 1.0 - smoothstep(0.0, 0.02, abs(turn - uPour));
    float poured = step(turn, uPour);
    vec3 base = mix(uColor, uNext, poured);
    vec3 deep = mix(uDeep, uNextDeep, poured);

    vec3 col;
    float lineInk = 0.0;
    vec3 normal = vec3(0.0, 1.0, 0.0);

    if (uWater > 0.5) {
      float cell = clamp(width / 3.0, 0.02, 0.17);
      float around = max(6.0, floor(TAU * (uInner + uOuter) * 0.5 / (cell * 2.4)));
      vec2 p = vec2(vAngle / TAU * around, (vRadius - uInner) / cell * 1.35);
      p.x += uTime * 0.05 + 0.09 * sin(p.y * 1.3 + uTime * 0.5);
      p.y -= uTime * 0.045;
      lineInk = scallops(p);
      float fade = 1.0 - smoothstep(0.35, 1.1, max(fwidth(p.x), fwidth(p.y)));
      lineInk *= fade;
      float swell = noise(vec2(vAngle * 14.0, vRadius * 5.0 - uTime * 0.12));
      col = mix(deep, base, 0.34 + 0.4 * swell);
      col = mix(col, base * 1.5 + 0.1, lineInk * 0.62);
      normal = normalize(vec3((swell - 0.5) * 0.5, 1.0, (lineInk - 0.3) * 0.3));
    } else {
      float grain = noise(vec2(vAngle * vRadius * 22.0, vRadius * 22.0));
      float field = noise(vec2(vAngle * 9.0, vRadius * 4.0));
      col = mix(deep, base, 0.4 + 0.45 * field + 0.22 * (grain - 0.5));
      if (uRivers > 0.5) {
        float lane = fract(turn * uRivers + 0.10 * sin(vAcross * 9.0 + floor(turn * uRivers) * 2.1)) - 0.5;
        float dist = abs(lane) / uRivers * TAU * vRadius;
        float wide = clamp(width * 0.022, 0.002, 0.02);
        float river = 1.0 - smoothstep(wide, wide + fwidth(dist) * 1.5 + 0.002, dist);
        col = mix(col, vec3(0.16, 0.5, 0.78) * 1.3, river * 0.9);
      }
      normal = normalize(vec3((grain - 0.5) * 0.7, 1.0, (field - 0.5) * 0.7));
    }

    // Ruled double line at each shore.
    float rim = min(vAcross, 1.0 - vAcross) * width;
    float w = fwidth(rim) + 0.003;
    float ruled = 1.0 - smoothstep(0.0, w, abs(rim - 0.012));
    if (uWater < 0.5) {
      ruled = max(ruled, 0.7 * (1.0 - smoothstep(0.0, w, abs(rim - 0.04))) * step(0.12, width));
      col = mix(col, vec3(1.0, 0.86, 0.55), ruled * 0.75);
    }

    // Light spills outward from Meru, with a cool moonlit fill from above.
    vec3 toLamp = vec3(0.0, 1.9, 0.0) - vWorld;
    float reach = 1.0 / (1.0 + dot(toLamp, toLamp) * 0.085);
    float lamp = max(0.0, dot(normal, normalize(toLamp))) * reach;
    float moon = max(0.0, dot(normal, normalize(vec3(-0.4, 0.8, 0.5))));
    vec3 view = normalize(cameraPosition - vWorld);
    float shine = pow(max(0.0, dot(reflect(-normalize(toLamp), normal), view)), uWater > 0.5 ? 26.0 : 60.0);
    vec3 lit = col * (vec3(1.0, 0.8, 0.52) * lamp * 3.6 + vec3(0.36, 0.48, 0.95) * moon * 0.36);
    lit += vec3(1.0, 0.82, 0.55) * shine * reach * (uWater > 0.5 ? 1.7 : 0.15);
    lit += edge * step(0.002, uPour) * step(uPour, 0.998) * vec3(1.4, 1.1, 0.7);
    lit *= vSide > 0.5 ? 0.32 : 1.0;
    lit += base * uHover * 0.28;

    // Guesswork view: colour, relief and pattern drop away. Order and boundaries stay.
    vec3 bare = mix(vec3(0.02, 0.022, 0.035), vec3(1.0, 0.86, 0.55), ruled);
    lit = mix(lit, bare, uGhost);

    gl_FragColor = vec4(lit * uGlow, 1.0);
  }`;
