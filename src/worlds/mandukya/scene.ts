import {
  BufferAttribute,
  BufferGeometry,
  CircleGeometry,
  Color,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  Object3D,
  RingGeometry,
  ShaderMaterial,
  SphereGeometry,
  Vector4,
} from 'three';
import { pigment } from '../../stage/palette';
import { Glide, lerp } from '../../stage/tween';
import type { Label, Pickable, SceneContext, Shot, WorldScene } from '../types';
import { blendForms, forms, profile, quarters, weightsFor } from './model';
import type { StateId, Weights } from './model';
import {
  fieldFragment,
  fieldVertex,
  soundFragment,
  soundVertex,
  waterFragment,
  waterVertex,
} from './shaders';

/** Three states are looked at from above. For the fourth, stand at the water's edge. */
const above: Shot = { position: [0, 7.6, 14.2], target: [0, -0.2, 0] };
const shore: Shot = { position: [0, 1.5, 15], target: [0, 1.7, 0] };

const SOUND_RADIUS = 6.55;
const SOUND_HALF = 0.5;
const SOUND_Y = -1.25;

const wakingPigments = [
  pigment.vermilion,
  pigment.orpiment,
  pigment.lapis,
  pigment.shell,
  pigment.lac,
  pigment.verdigris,
  pigment.ochre,
];

const readouts: Record<StateId, string> = {
  waking:
    'A. Waking looks outward and takes in solid things. Verse 3 gives it seven limbs and nineteen mouths, so the petals come in seven rings of nineteen.',
  dreaming:
    'U. Dreaming looks inward and takes in subtle things. Verse 4 gives it the same seven and nineteen, now lit from within.',
  sleep:
    'M. In deep sleep there is no desire and no dream. Verse 5 calls it a single mass of knowing, made of bliss.',
  fourth:
    'The fourth has no letter. Verse 7 says it isn’t knowing outward, inward or both. It can’t be seen, grasped, described or pointed to.',
};

const fieldNotes: Record<StateId, [name: string, detail: string]> = {
  waking: ['Waking', 'Verse 3. Awareness turned outward. The self here is called Vaiśvānara.'],
  dreaming: ['Dreaming', 'Verse 4. Awareness turned inward. The self here is called Taijasa.'],
  sleep: ['Deep sleep', 'Verse 5. All of it one, undivided. The self here is called Prājña.'],
  fourth: [
    'The fourth',
    'Verse 7 says it is peaceful, auspicious and nondual, and that it is the Self.',
  ],
};

/** A disc or ring as (cos, across, sin). The vertex shaders give it its real shape. */
function polarGeometry(around: number, along: number) {
  const position = new Float32Array((around + 1) * (along + 1) * 3);
  const index: number[] = [];
  for (let j = 0; j <= along; j++) {
    for (let i = 0; i <= around; i++) {
      const a = (i / around) * Math.PI * 2;
      const k = j * (around + 1) + i;
      position.set([Math.cos(a), j / along, Math.sin(a)], k * 3);
      if (i < around && j < along) {
        const next = k + around + 1;
        index.push(k, next, k + 1, k + 1, next, next + 1);
      }
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(position, 3));
  geometry.setIndex(index);
  return geometry;
}

export function createMandukya(ctx: SceneContext): WorldScene {
  const root = new Group();
  let state: StateId = 'waking';
  const from: Weights = weightsFor(state);
  const to: Weights = weightsFor(state);
  const now: Weights = weightsFor(state);
  const change = new Glide(1, 4.2);
  const ghosting = new Glide(0, 0.9);
  const form = { ...forms.waking };
  let breathing = 0;

  const shared = {
    uState: { value: new Vector4(1, 0, 0, 0) },
    uGhost: { value: 0 },
  };
  const uniforms = {
    ...shared,
    uTime: { value: 0 },
    uPhase: { value: 0 },
    uBreath: { value: 0 },
    uLength: { value: form.length },
    uBend: { value: form.bend },
    uLift: { value: form.lift },
    uPigment: { value: wakingPigments.map((c) => new Color(c)) },
  };
  const field = new Mesh(
    polarGeometry(Math.round(152 + 228 * ctx.detail), Math.round(60 + 80 * ctx.detail)),
    new ShaderMaterial({
      vertexShader: fieldVertex,
      fragmentShader: fieldFragment,
      uniforms,
      transparent: true,
      side: DoubleSide,
      forceSinglePass: false,
    }),
  );
  const soundUniforms = { ...shared, uSound: { value: 0 } };
  const sound = new Mesh(
    polarGeometry(192, 1),
    new ShaderMaterial({
      vertexShader: soundVertex,
      fragmentShader: soundFragment,
      defines: { RADIUS: SOUND_RADIUS.toFixed(3), HALF: SOUND_HALF.toFixed(3) },
      uniforms: soundUniforms,
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
    }),
  );
  sound.position.y = SOUND_Y;
  sound.renderOrder = -1;
  const water = new Mesh(
    new CircleGeometry(60, 48),
    new ShaderMaterial({
      vertexShader: waterVertex,
      fragmentShader: waterFragment,
      uniforms: shared,
      transparent: true,
      depthWrite: false,
    }),
  );
  water.rotation.x = -Math.PI / 2;
  water.position.y = forms.fourth.lift;
  water.renderOrder = -2;
  field.frustumCulled = sound.frustumCulled = false;
  root.add(water, sound, field);

  const unseen = new MeshBasicMaterial({ visible: false, side: DoubleSide });
  const labels: Label[] = [];
  const pickables: Pickable[] = [];

  const mark = (text: string, angle: number, radius: number, y: number, minor = false) => {
    const anchor = new Object3D();
    anchor.position.set(Math.sin(angle) * radius, y, -Math.cos(angle) * radius);
    root.add(anchor);
    const label: Label = { text, anchor, minor };
    labels.push(label);
    return label;
  };

  // The three letters, each at the middle of its quarter of the rim.
  const letterLabels = quarters.slice(0, 3).map((q, i) => {
    const middle = (i + 0.5) * (Math.PI / 2);
    const arc = new Mesh(
      new RingGeometry(SOUND_RADIUS - 0.6, SOUND_RADIUS + 0.6, 24, 1, 0, Math.PI / 2),
      unseen,
    );
    arc.rotation.set(-Math.PI / 2, 0, -i * (Math.PI / 2));
    arc.position.y = SOUND_Y;
    root.add(arc);
    pickables.push({ object: arc, name: `${q.letter}`, detail: letterDetail[q.id] });
    return mark(`${q.letter}`, middle, SOUND_RADIUS + 0.85, SOUND_Y);
  });

  const selfLabels = quarters.slice(0, 3).map((q) => {
    const y = q.id === 'waking' ? 1.15 : q.id === 'dreaming' ? 3.3 : 4.6;
    return mark(q.self!, 0, 0, y);
  });
  const countLabels = [
    mark('Seven rings, for seven limbs', Math.PI * 1.12, 2.6, 0.65, true),
    mark('Nineteen petals, for nineteen mouths', Math.PI * 0.94, 4.9, -0.1, true),
  ];

  const field_ = quarters.map((q) => {
    const [radius] = profile(forms[q.id], q.id === 'sleep' ? 0.5 : 1);
    const round = q.id === 'dreaming' || q.id === 'sleep';
    const target = new Mesh(
      round ? new SphereGeometry(radius * 0.95, 16, 12) : new RingGeometry(0, radius, 32),
      unseen,
    );
    if (round) target.position.y = forms[q.id].lift + radius;
    else target.rotation.x = -Math.PI / 2;
    root.add(target);
    const [name, detail] = fieldNotes[q.id];
    pickables.push({ object: target, name, detail });
    return { id: q.id, target };
  });

  function settle() {
    for (const { id, target } of field_) target.layers.set(id === state ? 0 : 1);
    letterLabels.forEach((label) => (label.visible = state !== 'fourth'));
    selfLabels.forEach((label, i) => (label.visible = quarters[i]!.id === state));
    countLabels.forEach((label) => (label.visible = state === 'waking'));
  }

  function apply() {
    for (let i = 0; i < 4; i++) now[i] = lerp(from[i]!, to[i]!, change.value);
    blendForms(now, form);
    shared.uState.value.fromArray(now);
    // The dream cup is see-through at its lip. Its inside is drawn first, then its outside.
    field.material.depthWrite = now[1] === 0;
    water.visible = now[3] > 0;
    field.visible = sound.visible = now[3] < 1;
    uniforms.uLength.value = form.length;
    uniforms.uBend.value = form.bend;
    uniforms.uLift.value = form.lift;
  }
  settle();
  apply();

  return {
    root,
    labels,
    pickables,
    set(id, value) {
      if (id !== 'state' || value === state) return;
      const leaving = state;
      state = value as StateId;
      weightsFor(state).forEach((w, i) => {
        from[i] = now[i]!;
        to[i] = w;
      });
      change.aim(0, true);
      change.aim(1, ctx.reducedMotion);
      apply();
      settle();
      if (state === 'fourth') ctx.flyTo(shore, 5);
      else if (leaving === 'fourth') ctx.flyTo(above, 4);
    },
    hideGuesswork(hidden) {
      ghosting.aim(hidden ? 1 : 0, ctx.reducedMotion);
      shared.uGhost.value = ghosting.value;
    },
    readout: () => readouts[state],
    update(dt, elapsed) {
      if (change.step(dt)) apply();
      if (ghosting.step(dt)) shared.uGhost.value = ghosting.value;
      if (ctx.reducedMotion) return;
      uniforms.uTime.value = elapsed;
      // Kept as a running total so that changing speed never makes the petals jump.
      uniforms.uPhase.value += dt * form.flow;
      soundUniforms.uSound.value = elapsed;
      breathing += dt;
      uniforms.uBreath.value = 0.022 * Math.sin(breathing * 0.75);
    },
    dispose() {
      unseen.dispose();
    },
  };
}

const letterDetail: Record<StateId, string> = {
  waking: 'Verse 9 matches it with waking. It is the first sound, as waking is the first quarter.',
  dreaming: 'Verse 10 matches it with dreaming. It stands between the other two.',
  sleep: 'Verse 11 matches it with deep sleep. It explains the link by measuring and by merging.',
  fourth: '',
};
