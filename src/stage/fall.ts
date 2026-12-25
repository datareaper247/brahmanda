import {
  FramebufferTexture,
  LinearFilter,
  Mesh,
  OrthographicCamera,
  PlaneGeometry,
  RGBFormat,
  Scene,
  ShaderMaterial,
  Vector2,
} from 'three';
import type { WebGLRenderer } from 'three';
import { clamp, ease } from './tween';

/**
 * The passage from one world into the next: a still of the old one, grown around the point
 * we fall into, with a widening round opening through which the new one is seen.
 */
export function createFall() {
  const uniforms = {
    uMap: { value: null as FramebufferTexture | null },
    uFrom: { value: new Vector2() },
    uTo: { value: new Vector2() },
    uAspect: { value: 1 },
    uT: { value: 0 },
  };
  const material = new ShaderMaterial({
    uniforms,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap;
      uniform vec2 uFrom, uTo;
      uniform float uAspect, uT;
      varying vec2 vUv;
      float hash(float n) { return fract(sin(n * 91.3458) * 47453.5453); }
      void main() {
        float k = uT * uT * (3.0 - 2.0 * uT);
        vec2 centre = mix(uFrom, uTo, smoothstep(0.0, 0.7, uT));
        float zoom = exp(k * 2.3);
        vec2 rel = (vUv - centre) / zoom;
        // A few samples along the line of fall, for the rush of it.
        vec3 old = vec3(0.0);
        float rush = sin(uT * 3.14159) * 0.09;
        for (int i = 0; i < 6; i++)
          old += texture2D(uMap, uFrom + rel * (1.0 - rush * float(i) / 5.0)).rgb;
        old /= 6.0;
        vec2 d = (vUv - centre) * vec2(uAspect, 1.0);
        float r = length(d);
        float far = length(vec2(uAspect, 1.0)) * 1.15;
        float open = pow(smoothstep(0.04, 1.0, uT), 2.0) * far;
        float soft = 0.02 + open * 0.16;
        float alpha = smoothstep(open - soft, open + soft, r);
        alpha *= 1.0 - smoothstep(0.82, 1.0, uT);
        float there = smoothstep(0.02, 0.18, uT) * (1.0 - smoothstep(0.6, 0.95, uT));
        float ring = exp(-pow((r - open) / (0.006 + open * 0.035), 2.0)) * there;
        float angle = atan(d.y, d.x);
        float ray = pow(hash(floor(angle * 55.0)), 14.0);
        float streak = ray * smoothstep(open, open + 0.12, r) * exp(-(r - open) * 2.6)
          * sin(uT * 3.14159);
        vec3 gold = vec3(1.0, 0.78, 0.42);
        vec3 col = old * alpha + gold * (ring * 0.85 + streak * 0.5);
        float a = clamp(alpha + ring * 0.7 + streak * 0.4, 0.0, 1.0);
        gl_FragColor = vec4(col / max(a, 0.001), a);
      }`,
  });
  const scene = new Scene();
  const quad = new Mesh(new PlaneGeometry(2, 2), material);
  quad.frustumCulled = false;
  scene.add(quad);
  const camera = new OrthographicCamera();
  const size = new Vector2();
  let seconds = 0;
  let t = 1;

  return {
    /** How far the new world has come clear, 0 to 1. */
    get clear() {
      return clamp((t - 0.7) / 0.3);
    },
    /** Take the still. Call right after rendering the world that is being left. */
    start(renderer: WebGLRenderer, from: Vector2, to: Vector2, duration: number) {
      renderer.getDrawingBufferSize(size);
      uniforms.uMap.value?.dispose();
      const still = new FramebufferTexture(size.x, size.y);
      still.format = RGBFormat;
      still.internalFormat = 'RGB8';
      still.minFilter = still.magFilter = LinearFilter;
      renderer.copyFramebufferToTexture(still);
      uniforms.uMap.value = still;
      uniforms.uFrom.value.copy(from);
      uniforms.uTo.value.copy(to);
      uniforms.uAspect.value = size.x / size.y;
      seconds = duration;
      t = 0;
    },
    stop() {
      t = 1;
      uniforms.uMap.value?.dispose();
      uniforms.uMap.value = null;
    },
    render(renderer: WebGLRenderer, dt: number) {
      if (t >= 1) return;
      t = Math.min(1, t + dt / seconds);
      uniforms.uT.value = ease(t) * 0.55 + t * 0.45;
      renderer.autoClear = false;
      renderer.render(scene, camera);
      renderer.autoClear = true;
      if (t >= 1) this.stop();
    },
  };
}
