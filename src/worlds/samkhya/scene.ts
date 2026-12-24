import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  DoubleSide,
  Group,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  LatheGeometry,
  Mesh,
  MeshBasicMaterial,
  Object3D,
  PlaneGeometry,
  RingGeometry,
  ShaderMaterial,
  SphereGeometry,
  Vector2,
  Vector3,
} from 'three';
import { pigment } from '../../stage/palette';
import { seeded } from '../../stage/random';
import { Glide } from '../../stage/tween';
import type { Label, Pickable, SceneContext, WorldScene } from '../types';
import { BUDDHI_Y, byId, FLOWER_Y, LAST_STAGE, petals, stem, tattvas, winding } from './model';
import type { Guna, Petal, Tattva } from './model';
import {
  petalFragment,
  petalVertex,
  threadFragment,
  threadVertex,
  witnessFragment,
  witnessVertex,
} from './shaders';

const gunas: Guna[] = ['sattva', 'rajas', 'tamas'];

const strandColor: Record<Guna, string> = {
  sattva: '#f6e3b4',
  rajas: '#e2502f',
  tamas: '#3f6fd0',
};

/** Colour and shadow for each petal. The gross elements get a pigment apiece. */
const paint: Record<string, [color: string, deep: string]> = {
  sense: ['#e2a23a', '#5e1f2c'],
  mind: ['#f3dfb0', '#8a4a1c'],
  action: ['#c23a4c', '#4a1030'],
  subtle: ['#2d4f9c', '#101a44'],
  ether: ['#7d6bc4', '#2a1c54'],
  air: ['#79c2ae', '#17473f'],
  fire: ['#e4552c', '#6b1612'],
  water: ['#3f8fc4', '#123760'],
  earth: ['#b98a45', '#4a2a14'],
};

const WITNESS = new Vector3(5.75, 3.95, -0.6);

/** Where the other witnesses stand: seat and size. */
const others: [number, number, number, number][] = [
  [-5.9, 4.4, -2.5, 1.5],
  [8.3, 1.1, -4.5, 1.7],
  [-8, 0.9, -5.5, 1.9],
  [2.9, 6.3, -6.5, 1.8],
  [-3.1, 6.7, -7.5, 1.6],
  [8.6, 8.6, -9, 1.9],
  [-10.8, 5.4, -10, 2],
  [11.2, -3, -8, 1.6],
  [-9.8, -2.2, -8, 1.6],
];

/** Every thread of the cloth and stem in one mesh: ribbons the vertex shader turns to the camera. */
function threadGeometry(perStrand: number, segments: number) {
  const threads = perStrand * gunas.length;
  const total = threads * (segments + 1) * 2;
  const position = new Float32Array(total * 3);
  const tangent = new Float32Array(total * 3);
  const thread = new Float32Array(total * 4);
  const index: number[] = [];
  const random = seeded(24);
  const here = new Vector3();
  const ahead = new Vector3();

  const at = (guna: Guna, turn: number, s: number, out: Vector3) => {
    const [radius, y] = stem(Math.min(3, s));
    const a = turn + winding[guna] * Math.PI * 2 * (s * 0.8 + 0.6 * Math.max(0, s - 1));
    const weave = 1 + 0.05 * Math.sin(s * 22 + turn * 9);
    return out.set(Math.cos(a) * radius * weave, y, Math.sin(a) * radius * weave);
  };

  let v = 0;
  // Drawn in shuffled order, so that no one strand ends up on top everywhere.
  for (let n = 0; n < perStrand; n++) {
    const k = (n * 29) % perStrand;
    gunas.forEach((guna, g) => {
      const turn = ((k + g / 3) / perStrand) * Math.PI * 2;
      // One thread in three is marked by a low phase. Those are the ones left in the bare view.
      const phase = ((k % 3) + random()) / 3;
      for (let i = 0; i <= segments; i++, v += 2) {
        const s = (i / segments) * 3;
        at(guna, turn, s, here);
        at(guna, turn, s + 0.01, ahead).sub(here);
        if (i === segments) ahead.set(0, 1, 0);
        for (const side of [0, 1]) {
          here.toArray(position, (v + side) * 3);
          ahead.toArray(tangent, (v + side) * 3);
          thread.set([side * 2 - 1, s, g, phase], (v + side) * 4);
        }
        if (i < segments) index.push(v, v + 1, v + 2, v + 1, v + 3, v + 2);
      }
    });
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(position, 3));
  geometry.setAttribute('tangent', new BufferAttribute(tangent, 3));
  geometry.setAttribute('thread', new BufferAttribute(thread, 4));
  geometry.setIndex(index);
  return geometry;
}

const family = (t: Tattva) => (t.group === 'gross' ? 2 : t.group === 'subtle' ? 1 : 0);

function petalGeometry(all: Petal[], across: number, along: number) {
  const base = new PlaneGeometry(2, 1, across, along).translate(0, 0.5, 0);
  const geometry = new InstancedBufferGeometry();
  geometry.setAttribute('position', base.getAttribute('position'));
  geometry.setIndex(base.getIndex());
  const random = seeded(16);
  const place: number[] = [];
  const traits: number[] = [];
  const color: number[] = [];
  const deep: number[] = [];
  for (const p of all) {
    const [light, dark] = paint[p.tattva.id] ?? paint[p.tattva.group] ?? paint.mind!;
    place.push(p.angle, p.from, p.to, p.halfWidth);
    traits.push(p.tattva.order, p.depth, family(p.tattva), random());
    color.push(...new Color(light).toArray());
    deep.push(...new Color(dark).toArray());
  }
  const instanced = (name: string, data: number[], size: number) =>
    geometry.setAttribute(name, new InstancedBufferAttribute(new Float32Array(data), size));
  instanced('place', place, 4);
  instanced('traits', traits, 4);
  instanced('color', color, 3);
  instanced('deep', deep, 3);
  geometry.instanceCount = all.length;
  return geometry;
}

function witnessGeometry() {
  const base = new PlaneGeometry(1, 1);
  const geometry = new InstancedBufferGeometry();
  geometry.setAttribute('position', base.getAttribute('position'));
  geometry.setIndex(base.getIndex());
  const seats = [[...WITNESS.toArray(), 2.1], ...others];
  geometry.setAttribute('seat', new InstancedBufferAttribute(new Float32Array(seats.flat()), 4));
  geometry.setAttribute(
    'rank',
    new InstancedBufferAttribute(new Float32Array(seats.map((_, i) => i)), 1),
  );
  geometry.instanceCount = seats.length;
  return geometry;
}

const onPetal = (p: Petal, along: number, out: Vector3) => {
  const r = p.from + (p.to - p.from) * along;
  const curl = family(p.tattva) === 0 ? 1.5 : 0.75;
  const z = p.depth + curl * (r / 5.4) ** 2;
  return out.set(Math.sin(p.angle) * r, FLOWER_Y + Math.cos(p.angle) * r, z);
};

export function createSamkhya(ctx: SceneContext): WorldScene {
  const root = new Group();
  const flower = petals();
  const stage = new Glide(1, 6);
  const many = new Glide(0, 2.2);
  const ghosting = new Glide(0, 0.9);
  const strands = gunas.map(() => new Glide(1, 0.9));
  let shownStage = 1;
  let follow = 'all';

  const uniforms = {
    uTime: { value: 0 },
    uTurn: { value: 0 },
    uStage: { value: 1 },
    uGhost: { value: 0 },
    uMany: { value: 0 },
    uFollow: { value: new Vector3(1, 1, 1) },
    uFlowerY: { value: FLOWER_Y },
    uWitness: { value: WITNESS },
    uHeart: { value: new Vector3(0, FLOWER_Y, 0.9) },
    uSattva: { value: new Color(strandColor.sattva) },
    uRajas: { value: new Color(strandColor.rajas) },
    uTamas: { value: new Color(strandColor.tamas) },
  };

  const threads = new Mesh(
    threadGeometry(Math.round(32 + 38 * ctx.detail), Math.round(90 + 110 * ctx.detail)),
    new ShaderMaterial({
      vertexShader: threadVertex,
      fragmentShader: threadFragment,
      uniforms,
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
    }),
  );
  const petalMesh = new Mesh(
    petalGeometry(flower, 12, Math.round(28 + 24 * ctx.detail)),
    new ShaderMaterial({
      vertexShader: petalVertex,
      fragmentShader: petalFragment,
      uniforms,
      side: DoubleSide,
    }),
  );
  const witnesses = new Mesh(
    witnessGeometry(),
    new ShaderMaterial({
      vertexShader: witnessVertex,
      fragmentShader: witnessFragment,
      uniforms,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
    }),
  );
  for (const mesh of [threads, petalMesh, witnesses]) mesh.frustumCulled = false;
  witnesses.renderOrder = -1;
  threads.renderOrder = 1;

  const budShape = [0, 0.16, 0.25, 0.27, 0.22, 0.11, 0].map(
    (r, i) => new Vector2(r, -0.34 + i * 0.125),
  );
  const budColor = new Color(pigment.orpiment);
  const bud = new Mesh(new LatheGeometry(budShape, 24), new MeshBasicMaterial({ color: budColor }));
  bud.position.y = BUDDHI_Y;
  root.add(witnesses, petalMesh, bud, threads);

  const labels: Label[] = [];
  const pickables: Pickable[] = [];
  const unfolding: { order: number; target: Object3D; label: Label }[] = [];

  function register(t: Tattva, anchor: Vector3, target: Mesh, minor: boolean) {
    const mark = new Object3D();
    mark.position.copy(anchor);
    root.add(mark, target);
    const label: Label = { text: t.label, anchor: mark, minor };
    labels.push(label);
    pickables.push({ object: target, name: t.name, detail: t.gloss });
    if (t.group !== 'witness') unfolding.push({ order: t.order, target, label });
  }

  const unseen = new MeshBasicMaterial({ visible: false, side: DoubleSide });
  const ball = (y: number, radius: number) => {
    const mesh = new Mesh(new SphereGeometry(radius, 12, 8), unseen);
    mesh.position.y = y;
    return mesh;
  };
  const cloth = new Mesh(new RingGeometry(0.4, 6, 32), unseen);
  cloth.rotation.x = -Math.PI / 2;
  cloth.position.y = -4;
  const witnessTarget = new Mesh(new SphereGeometry(0.95, 12, 8), unseen);
  witnessTarget.position.copy(WITNESS);

  register(byId('purusha'), WITNESS.clone().add(new Vector3(0, -1.2, 0)), witnessTarget, false);
  register(byId('prakriti'), new Vector3(0, -4.5, 3.1), cloth, false);
  register(byId('buddhi'), new Vector3(1.35, BUDDHI_Y - 0.1, 0.5), ball(BUDDHI_Y, 0.7), false);
  register(byId('ahamkara'), new Vector3(0, FLOWER_Y - 0.28, 1), ball(FLOWER_Y - 0.1, 0.42), false);

  const spot = new Vector3();
  for (const p of [...flower].sort((a, b) => a.tattva.order - b.tattva.order)) {
    const outer = family(p.tattva) === 0;
    const target = new Mesh(new SphereGeometry(1, 10, 6), unseen);
    onPetal(p, 0.58, target.position);
    target.scale.set(p.halfWidth * 0.85, (p.to - p.from) * 0.42, 0.12);
    target.rotation.z = -p.angle;
    register(p.tattva, onPetal(p, outer ? 1.06 : 0.62, spot), target, !outer);
  }

  /** Names and hit areas arrive with their petals. */
  function settle() {
    for (const { order, target, label } of unfolding) {
      const out = order <= stage.value + 0.35;
      label.visible = out;
      target.layers.set(out ? 0 : 1);
    }
  }

  function apply() {
    settle();
    uniforms.uStage.value = stage.value;
    uniforms.uMany.value = many.value;
    uniforms.uGhost.value = ghosting.value;
    uniforms.uFollow.value.set(strands[0]!.value, strands[1]!.value, strands[2]!.value);
    bud.scale.setScalar(Math.max(1e-3, Math.min(1, Math.max(0, stage.value - 1.3) * 1.6)));
  }
  apply();

  return {
    root,
    labels,
    pickables,
    set(id, value) {
      if (id === 'stage' && value !== shownStage) {
        shownStage = value as number;
        stage.aim(shownStage, ctx.reducedMotion);
      }
      if (id === 'strand' && value !== follow) {
        follow = value as string;
        gunas.forEach((g, i) =>
          strands[i]!.aim(follow === 'all' || follow === g ? 1 : 0, ctx.reducedMotion),
        );
      }
      if (id === 'many') many.aim(value ? 1 : 0, ctx.reducedMotion);
      apply();
    },
    hideGuesswork(hidden) {
      ghosting.aim(hidden ? 1 : 0, ctx.reducedMotion);
      bud.visible = !hidden;
      apply();
    },
    readout() {
      return `${describeStage(shownStage)} ${describeStrand(follow)}`.trim();
    },
    update(dt, elapsed) {
      uniforms.uTime.value = elapsed;
      uniforms.uTurn.value = elapsed * 0.025;
      let changed = stage.step(dt);
      changed = many.step(dt) || changed;
      changed = ghosting.step(dt) || changed;
      for (const s of strands) changed = s.step(dt) || changed;
      if (changed) apply();
    },
    dispose() {
      unseen.dispose();
    },
  };
}

function describeStage(stage: number) {
  if (stage === 1)
    return 'Only prakṛti, unmanifest. Its three strands are in balance and nothing has appeared.';
  if (stage === LAST_STAGE)
    return 'All twenty-four are out, from prakṛti to earth. Puruṣa, the twenty-fifth, only watches.';
  const t = tattvas[stage - 1]!;
  return `${stage} of 24. ${t.name} has come out of ${byId(t.parent!).name}.`;
}

function describeStrand(strand: string) {
  if (strand === 'sattva')
    return 'Sattva is strongest in the mind, senses and capacities of action.';
  if (strand === 'tamas') return 'Tamas is strongest in the five subtle elements.';
  if (strand === 'rajas')
    return 'Rajas sets both the others moving, so it has a part in every branch.';
  return '';
}
