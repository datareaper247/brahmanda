import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  CircleGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  Object3D,
  PlaneGeometry,
  Points,
  ShaderMaterial,
  SphereGeometry,
  SRGBColorSpace,
  Vector2,
  Vector3,
} from 'three';
import type { IUniform } from 'three';
import { seeded } from '../../stage/random';
import { clamp, ease, Glide, lerp } from '../../stage/tween';
import type { Label, Pickable, SceneContext, WorldScene } from '../types';
import * as art from './art';
import { CANVAS, fullness, HEART, held, isMoment, onFigure, shots, SPACE } from './model';
import type { Moment } from './model';
import * as shaders from './shaders';

export function createHeart(ctx: SceneContext): WorldScene {
  const root = new Group();
  const uTime = { value: 0 };
  const uGhost = { value: 0 };
  const uFull = { value: 0.6 };
  const ratio = { value: Math.min(2, devicePixelRatio) };
  const ghosting = new Glide(0, 0.9);
  /** 0 is the body alone, 1 the lotus showing. */
  const flower = new Glide(0, 2.4);
  /** 0 is the small space, 1 the sky inside it. */
  const opening = new Glide(0, 4.5);
  /** How strongly the breath is shown. */
  const breathing = new Glide(0, 1.6);
  let moment: Moment = 'sit';
  let begun = false;

  const sharp = ctx.detail < 1 ? 0.65 : 1;
  const textures: CanvasTexture[] = [];
  const texture = (canvas: HTMLCanvasElement) => {
    const t = new CanvasTexture(canvas);
    t.colorSpace = SRGBColorSpace;
    t.anisotropy = 8;
    textures.push(t);
    return t;
  };
  const material = (
    vertexShader: string,
    fragmentShader: string,
    uniforms: Record<string, IUniform>,
    extra: Partial<ShaderMaterial> = {},
  ) =>
    Object.assign(
      new ShaderMaterial({
        vertexShader,
        fragmentShader,
        uniforms: { uTime, uGhost, ...uniforms },
        transparent: true,
        depthWrite: false,
        depthTest: false,
      }),
      extra,
    );

  // The seated one.
  const seated = art.painting(CANVAS.width, CANVAS.height, art.paintSeated, sharp);
  const uBody = { value: 1 };
  const uWarm = { value: 0.4 };
  const figure = new Mesh(
    new PlaneGeometry(CANVAS.width / CANVAS.unit, CANVAS.height / CANVAS.unit),
    material(shaders.flatVertex, shaders.figureFragment, {
      uPaint: { value: texture(seated.paint) },
      uLine: { value: texture(seated.line) },
      uAlpha: uBody,
      uWarm,
      uHeart: {
        value: new Vector2(0.5, (HEART[1] * CANVAS.unit + CANVAS.height - CANVAS.ground) / 1500),
      },
    }),
  );
  figure.position.set(0, (CANVAS.ground - CANVAS.height / 2) / CANVAS.unit, 0);
  figure.renderOrder = 1;
  root.add(figure);

  // The breath.
  const random = seeded(29);
  const count = Math.round(520 * ctx.detail);
  const seeds = new Float32Array(count * 4);
  for (let i = 0; i < seeds.length; i++) seeds[i] = random();
  const motes = new BufferGeometry();
  motes.setAttribute('position', new BufferAttribute(new Float32Array(count * 3), 3));
  motes.setAttribute('seed', new BufferAttribute(seeds, 4));
  const uBreathShown = { value: 0 };
  const breath = new Points(
    motes,
    material(
      shaders.breathVertex,
      shaders.breathFragment,
      {
        uFull,
        uAlpha: uBreathShown,
        uRatio: ratio,
        uFar: { value: new Vector3(1.5, 3.55, 0.6) },
        uNose: { value: new Vector3(...onFigure(800, 482, 0.05)) },
        uBrow: { value: new Vector3(...onFigure(800, 600, 0.05)) },
        uHeart: { value: new Vector3(...HEART) },
      },
      { blending: AdditiveBlending },
    ),
  );
  breath.frustumCulled = false;
  breath.renderOrder = 4;
  root.add(breath);

  // The lotus, with the small space at its centre.
  const uLotus = { value: 0 };
  const uHole = { value: 0.3 };
  const uUnfold = { value: 0 };
  const lotus = new Mesh(
    new PlaneGeometry(2, 2),
    material(shaders.flatVertex, shaders.lotusFragment, { uAlpha: uLotus, uHole, uUnfold }),
  );
  lotus.position.set(...HEART);
  lotus.renderOrder = 2;
  root.add(lotus);

  // The sky inside it.
  const sky = art.painting(art.SKY, art.SKY, art.paintSky, ctx.detail < 1 ? 0.5 : 0.75);
  const uSky = { value: 0 };
  const inside = new Group();
  inside.position.set(HEART[0], HEART[1], 0.02);
  const roundel = new Mesh(
    new CircleGeometry(1, 128),
    material(shaders.flatVertex, shaders.skyFragment, {
      uPaint: { value: texture(sky.paint) },
      uLine: { value: texture(sky.line) },
      uAlpha: uSky,
    }),
  );
  roundel.renderOrder = 3;
  const stars = Math.round(300 * ctx.detail);
  const spot = new Float32Array(stars * 3);
  const look = new Float32Array(stars * 2);
  for (let i = 0; i < stars; i++) {
    const a = random() * Math.PI * 2;
    const r = Math.sqrt(random()) * 0.95;
    spot.set([Math.cos(a) * r, Math.abs(Math.sin(a)) * r * 0.9 - 0.05, 0], i * 3);
    look.set([1.5 + random() ** 4 * 8, random()], i * 2);
  }
  const field = new BufferGeometry();
  field.setAttribute('position', new BufferAttribute(spot, 3));
  field.setAttribute('look', new BufferAttribute(look, 2));
  const twinkle = new Points(
    field,
    material(
      shaders.starVertex,
      shaders.starFragment,
      { uAlpha: uSky, uRatio: ratio },
      { blending: AdditiveBlending },
    ),
  );
  twinkle.renderOrder = 4;
  inside.add(roundel, twinkle);
  root.add(inside);

  // Names.
  const labels: Label[] = [];
  const shown: { label: Label; when: Moment[] }[] = [];
  const name = (
    parent: Object3D,
    at: [number, number, number],
    text: string,
    when: Moment[],
    minor = false,
  ) => {
    const anchor = new Object3D();
    anchor.position.set(...at);
    parent.add(anchor);
    const label: Label = { text, anchor, minor, visible: false };
    labels.push(label);
    shown.push({ label, when });
  };
  name(root, onFigure(1240, 1180), 'Chest, neck and head upright', ['sit'], true);
  name(root, [1.35, 3.95, 0.3], 'The breath', ['breath']);
  name(root, [0, HEART[1] - 0.62, 0.1], 'The lotus of the heart', ['lotus']);
  name(root, [0, HEART[1] + 0.2, 0.1], 'A small space', ['lotus'], true);
  for (const { name: text, at } of held) name(inside, [at[0], at[1], 0], text, ['sky']);

  // Things to point at.
  const unseen = new MeshBasicMaterial({ visible: false });
  const ball = new SphereGeometry(1, 10, 8);
  const pickables: Pickable[] = [];
  const point = (
    at: [number, number, number],
    size: [number, number, number],
    title: string,
    detail: string,
  ) => {
    const object = new Mesh(ball, unseen);
    object.position.set(...at);
    object.scale.set(...size);
    root.add(object);
    pickables.push({ object, name: title, detail });
    return object;
  };
  const headTarget = point(
    onFigure(800, 420),
    [0.45, 0.6, 0.3],
    'The one who sits',
    'No one in particular. The Śvetāśvatara asks that chest, neck and head be held upright.',
  );
  const heartTarget = point(
    HEART,
    [0.4, 0.4, 0.3],
    'The space in the heart',
    'Chāndogya 8.1: a small lotus, a small space in it, as large as the space outside.',
  );

  function arrange() {
    const f = flower.value;
    const o = ease(opening.value);
    const radius = lerp(SPACE.small, SPACE.open, o);
    // The lotus grows with the space, and frames it when open.
    const size = lerp(0.62 * f, SPACE.open * 1.42, o);
    lotus.scale.setScalar(Math.max(0.001, size));
    uHole.value = clamp(radius / Math.max(radius, size), 0.05, 0.97);
    uUnfold.value = clamp(f);
    uLotus.value = clamp(f * 1.6);
    inside.scale.setScalar(radius);
    uSky.value = clamp(o * 7);
    inside.visible = o > 0.001;
    lotus.visible = f > 0.01;
    uBody.value = 1 - 0.55 * clamp(o * 1.6);
    uBreathShown.value = breathing.value * (1 - o);
    headTarget.visible = o < 0.2;
    heartTarget.visible = f > 0.5;
    for (const { label, when } of shown)
      label.visible =
        when.includes(moment) && (moment !== 'sky' || opening.value > 0.85) && !opening.moving;
  }

  function aim(next: Moment) {
    moment = next;
    const now = ctx.reducedMotion || !begun;
    flower.aim(next === 'sit' ? 0 : next === 'breath' ? 0.28 : 1, now);
    opening.aim(next === 'sky' ? 1 : 0, now);
    breathing.aim(next === 'sit' ? 0.35 : next === 'breath' ? 1 : 0.5, now);
    arrange();
  }
  aim('sit');

  const readouts: Record<Moment, string> = {
    sit: 'A person sits on level ground, chest, neck and head upright, eyes closed.',
    breath: 'The breath goes in gently by the nose, and out again.',
    lotus: 'In the middle of the chest a small lotus opens, with a small space at its centre.',
    sky: 'The small space opens. Heaven and earth are in it, fire and air, sun and moon, lightning and stars.',
  };

  return {
    root,
    labels,
    pickables,
    set(id, value) {
      if (id !== 'moment' || !isMoment(value) || value === moment) return;
      aim(value);
      ctx.flyTo(shots[value], value === 'sky' ? 4.5 : 3);
    },
    hideGuesswork(hide) {
      ghosting.aim(hide ? 1 : 0, ctx.reducedMotion);
      uGhost.value = ghosting.value;
    },
    readout: () => readouts[moment],
    update(dt, elapsed) {
      begun = true;
      uTime.value = ctx.reducedMotion ? 2 : elapsed;
      uFull.value = ctx.reducedMotion ? 0.75 : fullness(elapsed);
      uWarm.value = 0.25 + 0.75 * uFull.value * (moment === 'sit' ? 0.4 : 1);
      const a = flower.step(dt);
      const b = opening.step(dt);
      const c = breathing.step(dt);
      if (ghosting.step(dt)) uGhost.value = ghosting.value;
      if (a || b || c) arrange();
    },
    dispose() {
      for (const t of textures) t.dispose();
    },
  };
}
