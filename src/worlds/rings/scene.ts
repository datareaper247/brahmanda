import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  Group,
  IcosahedronGeometry,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  PointLight,
  Quaternion,
  RingGeometry,
  ShaderMaterial,
  Sprite,
  SpriteMaterial,
  Vector3,
  HemisphereLight,
} from 'three';
import type { BufferGeometry as Geometry } from 'three';
import { pigment } from '../../stage/palette';
import { seeded } from '../../stage/random';
import { Glide, lerp } from '../../stage/tween';
import type { Label, Pickable, SceneContext, WorldScene } from '../types';
import { bandFragment, bandVertex } from './shaders';
import { bands, displayRadii, oceanOrder } from './model';
import type { Liquid, RingScale, Tradition } from './model';

const landColor: [string, string][] = [
  ['#d9a441', '#5a3a16'],
  ['#7fa650', '#2a4420'],
  ['#c4633c', '#54221a'],
  ['#9fb84f', '#39491d'],
  ['#a08a78', '#40332e'],
  ['#4f9a68', '#1c4030'],
  ['#c9607f', '#5a2140'],
];

const liquidColor: Record<Liquid, [string, string]> = {
  salt: ['#2f6fb0', '#0c2348'],
  cane: ['#7fb58a', '#24523f'],
  liquor: ['#a8324a', '#3d0d22'],
  ghee: ['#eebc3f', '#80501a'],
  milk: ['#e9ecf2', '#8290b0'],
  curd: ['#e3cfa3', '#8a6a4c'],
  fresh: ['#48b7c4', '#0f4560'],
};

const shot = {
  even: { position: [0, 8.4, 13.4], target: [0, 0, 0] },
  doubling: { position: [0, 11.5, 11.4], target: [0, 0, 0] },
} as const;

/** A ring as (cos, across, sin). The vertex shader gives it its radii and height. */
function bandGeometry(around: number) {
  const rows = [-0.001, 0, 0.06, 0.5, 0.94, 1, 1.001];
  const position = new Float32Array((around + 1) * rows.length * 3);
  const index: number[] = [];
  rows.forEach((across, row) => {
    for (let i = 0; i <= around; i++) {
      const a = (i / around) * Math.PI * 2;
      const k = row * (around + 1) + i;
      position.set([Math.cos(a), across, Math.sin(a)], k * 3);
      if (row > 0 && i < around) {
        const below = k - around - 1;
        index.push(below, below + 1, k, below + 1, k + 1, k);
      }
    }
  });
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(position, 3));
  geometry.setIndex(index);
  return geometry;
}

function glowTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const g = canvas.getContext('2d')!;
  const fill = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (let i = 0; i <= 16; i++) {
    const r = i / 16;
    fill.addColorStop(r, `rgba(255,${205 - 40 * r},${130 - 60 * r},${0.8 * (1 - r) ** 3})`);
  }
  g.fillStyle = fill;
  g.fillRect(0, 0, 128, 128);
  return new CanvasTexture(canvas);
}

interface Planting {
  mesh: InstancedMesh;
  band: number;
  size: number;
  spots: { angle: number; across: number; size: number; spin: number }[];
}

export function createRings(ctx: SceneContext): WorldScene {
  const root = new Group();
  const time = { value: 0 };
  const ghost = { value: 0 };
  const ghosting = new Glide(0, 0.9);
  const spread = new Glide(0, 2.6);
  const pour = new Glide(1, 2.4);
  let tradition: Tradition = 'bhagavata';
  let scale: RingScale = 'even';

  const geometry = bandGeometry(Math.round(300 * ctx.detail) + 60);
  const model = bands(tradition);

  const rings = model.map((band, i) => {
    const water = band.kind === 'ocean';
    const [color, deep] = water
      ? liquidColor[oceanOrder[tradition][band.index]!]
      : landColor[band.index]!;
    const material = new ShaderMaterial({
      vertexShader: bandVertex,
      fragmentShader: bandFragment,
      side: DoubleSide,
      uniforms: {
        uTime: time,
        uGhost: ghost,
        uInner: { value: 0 },
        uOuter: { value: 1 },
        uHeight: { value: 0.1 },
        uWater: { value: water ? 1 : 0 },
        uRivers: { value: !water && band.index > 0 && band.index < 6 ? 7 : 0 },
        uColor: { value: new Color(color) },
        uDeep: { value: new Color(deep) },
        uNext: { value: new Color(color) },
        uNextDeep: { value: new Color(deep) },
        uPour: { value: 1 },
        uGlow: { value: 1 },
        uHover: { value: 0 },
      },
    });
    const mesh = new Mesh(geometry, material);
    mesh.frustumCulled = false;
    root.add(mesh);

    const target = new Mesh(new RingGeometry(0, 1), new MeshBasicMaterial({ visible: false }));
    target.rotation.x = -Math.PI / 2;
    root.add(target);

    const anchor = new Object3D();
    root.add(anchor);
    return { band, material, target, anchor, water, i };
  });

  // Meru stands at the centre, far taller than its true share of this figure.
  const lamp = new Group();
  const gold = new MeshStandardMaterial({
    color: pigment.orpiment,
    emissive: '#c87a1a',
    emissiveIntensity: 0.9,
    roughness: 0.35,
    metalness: 0.6,
  });
  const peak = new Mesh(new CylinderGeometry(0.23, 0.115, 0.84, 48, 1), gold);
  peak.position.y = 0.52;
  const halo = new Sprite(
    new SpriteMaterial({
      map: glowTexture(),
      blending: AdditiveBlending,
      depthWrite: false,
      opacity: 0.5,
    }),
  );
  halo.scale.setScalar(4.6);
  halo.position.y = 0.8;
  const light = new PointLight('#ffca7a', 26, 14, 1.6);
  light.position.y = 1.7;
  lamp.add(peak, halo, light);
  root.add(lamp, new HemisphereLight('#7c94d0', '#1a1016', 0.9));

  const meruAnchor = new Object3D();
  meruAnchor.position.y = 1.25;
  lamp.add(meruAnchor);

  // Seven mountains to a continent, then the plant it is named after.
  const random = seeded(7);
  const plantings: Planting[] = [];
  const plant = (
    shape: Geometry,
    color: string,
    band: number,
    count: number,
    size: number,
    tidy: boolean,
  ) => {
    const mesh = new InstancedMesh(
      shape,
      new MeshStandardMaterial({ color, roughness: 0.85, flatShading: true }),
      count,
    );
    mesh.frustumCulled = false;
    root.add(mesh);
    const spots = Array.from({ length: count }, (_, k) => ({
      angle: tidy ? ((k + 0.5) / count) * Math.PI * 2 : random() * Math.PI * 2,
      across: tidy ? 0.5 : 0.16 + 0.68 * random(),
      size: tidy ? 1 : 0.6 + 0.7 * random(),
      spin: random() * 6.28,
    }));
    plantings.push({ mesh, band, size, spots });
  };
  const n = (count: number) => Math.round(count * ctx.detail);
  const mountain = new ConeGeometry(1, 1.5, 6, 1).translate(0, 0.7, 0);
  const canopy = new IcosahedronGeometry(1, 0).scale(1, 0.85, 1).translate(0, 1, 0);
  const blade = new ConeGeometry(0.28, 2.6, 4, 1).translate(0, 1.2, 0);
  const lotus = new ConeGeometry(1, 0.9, 8, 1, true).rotateX(Math.PI).translate(0, 0.5, 0);
  [1, 2, 3, 4, 5].forEach((land) =>
    plant(mountain, '#c79f73', land * 2, 7, land === 4 ? 0.17 : 0.12, true),
  );
  plant(canopy, '#5f9448', 2, n(150), 0.04, false);
  plant(canopy, '#d3583a', 4, n(210), 0.045, false);
  plant(blade, '#a9c45a', 6, n(460), 0.04, false);
  plant(canopy, '#8d8a63', 8, n(160), 0.034, false);
  plant(canopy, '#3f9a66', 10, n(330), 0.05, false);
  plant(lotus, '#ef86a4', 12, n(300), 0.055, false);

  const matrix = new Matrix4();
  const up = new Vector3(0, 1, 0);
  const spin = new Quaternion();

  const radiiAt = (i: number): [number, number] => {
    const [a, b] = displayRadii(i, 'even');
    const [c, d] = displayRadii(i, 'doubling');
    return [lerp(a, c, spread.value), lerp(b, d, spread.value)];
  };

  function layout() {
    for (const ring of rings) {
      const [inner, outer] = radiiAt(ring.i);
      const width = outer - inner;
      const u = ring.material.uniforms;
      u.uInner!.value = inner;
      u.uOuter!.value = outer;
      u.uHeight!.value = ring.water ? 0.01 : 0.11 * Math.min(1, width / 0.42);
      const angle = ring.water ? 1.22 : 2.02;
      const r = ring.i === 0 ? outer * 0.8 : (inner + outer) / 2;
      ring.anchor.position.set(Math.cos(angle) * r, 0.16, Math.sin(angle) * r);
    }
    for (const { mesh, band, size, spots } of plantings) {
      const [inner, outer] = radiiAt(band);
      const s = size * Math.min(1.25, (outer - inner) / 0.46);
      const ground = 0.1 * Math.min(1, (outer - inner) / 0.42);
      spots.forEach((spot, k) => {
        const r = lerp(inner, outer, spot.across);
        spin.setFromAxisAngle(up, spot.spin);
        matrix.compose(
          new Vector3(Math.cos(spot.angle) * r, ground, Math.sin(spot.angle) * r),
          spin,
          new Vector3().setScalar(Math.max(1e-4, s * spot.size)),
        );
        mesh.setMatrixAt(k, matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
    }
    lamp.scale.setScalar(lerp(1, 0.16, spread.value));
    light.intensity = lerp(26, 3, spread.value);
    // At true widths the inner rings crowd under the lamp and would burn out.
    for (const ring of rings) ring.material.uniforms.uGlow!.value = lerp(1, 0.45, spread.value);
  }

  function refreshTargets() {
    for (const ring of rings) {
      const [inner, outer] = radiiAt(ring.i);
      ring.target.geometry.dispose();
      ring.target.geometry = new RingGeometry(inner, outer, 64, 1);
      ring.target.position.y = ring.water ? 0.01 : 0.08;
    }
  }

  const labels: Label[] = rings.map((ring) => ({
    text: ring.band.name,
    anchor: ring.anchor,
    minor: ring.water,
  }));
  labels.unshift({ text: 'Meru', anchor: meruAnchor });

  const pickables: Pickable[] = rings.map((ring) => ({
    object: ring.target,
    get name() {
      return bands(tradition)[ring.i]!.name;
    },
    get detail() {
      const b = bands(tradition)[ring.i]!;
      const size = `${b.breadth.toLocaleString('en')} yojanas ${b.index === 0 && b.kind === 'land' ? 'across' : 'wide'}`;
      return `${b.gloss}. ${size}.`;
    },
  }));

  layout();
  refreshTargets();

  function setTradition(next: Tradition) {
    if (next === tradition) return;
    tradition = next;
    const now = bands(next);
    for (const ring of rings) {
      if (!ring.water) continue;
      const u = ring.material.uniforms;
      const [color, deep] = liquidColor[oceanOrder[next][ring.band.index]!];
      u.uColor!.value.copy(u.uNext!.value);
      u.uDeep!.value.copy(u.uNextDeep!.value);
      u.uNext!.value.set(color);
      u.uNextDeep!.value.set(deep);
      labels[ring.i + 1]!.text = now[ring.i]!.name;
    }
    pour.aim(0, true);
    pour.aim(1, ctx.reducedMotion);
  }

  return {
    root,
    labels,
    pickables,
    set(id, value) {
      if (id === 'text') setTradition(value as Tradition);
      if (id === 'scale' && value !== scale) {
        scale = value as RingScale;
        spread.aim(scale === 'doubling' ? 1 : 0, ctx.reducedMotion);
        if (ctx.reducedMotion) {
          layout();
          refreshTargets();
        }
        const { position, target } = shot[scale];
        ctx.flyTo({ position: [...position], target: [...target] }, 3);
      }
    },
    hideGuesswork(hidden) {
      ghosting.aim(hidden ? 1 : 0, ctx.reducedMotion);
      ghost.value = ghosting.value;
      for (const p of plantings) p.mesh.visible = !hidden;
      halo.visible = !hidden;
      gold.wireframe = hidden;
    },
    readout() {
      const [fifth, sixth] = tradition === 'bhagavata' ? ['milk', 'curds'] : ['curds', 'milk'];
      const work = tradition === 'bhagavata' ? 'Bhāgavata' : 'Viṣṇu';
      const swap = `In the ${work} Purāṇa the fifth ocean is ${fifth} and the sixth is ${sixth}.`;
      return scale === 'even'
        ? `${swap} Rings are drawn at equal widths so you can see them all.`
        : `${swap} At the stated widths, Jambūdvīpa shrinks to a dot 1/507 of the way across.`;
    },
    update(dt, elapsed) {
      time.value = elapsed;
      if (ghosting.step(dt)) ghost.value = ghosting.value;
      if (pour.step(dt) || pour.value === 1)
        for (const ring of rings) if (ring.water) ring.material.uniforms.uPour!.value = pour.value;
      if (spread.step(dt)) {
        layout();
        if (!spread.moving) refreshTargets();
      }
      peak.rotation.y = elapsed * 0.08;
    },
    dispose() {
      halo.material.map?.dispose();
    },
  };
}
