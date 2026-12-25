import {
  BackSide,
  CircleGeometry,
  Color,
  CylinderGeometry,
  DoubleSide,
  EdgesGeometry,
  Group,
  InstancedMesh,
  LineBasicMaterial,
  LineSegments,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  Object3D,
  PlaneGeometry,
  Quaternion,
  ShaderMaterial,
  SphereGeometry,
  Vector2,
  Vector3,
  Vector4,
} from 'three';
import type { BufferGeometry, IUniform, Vector3Tuple } from 'three';
import { seeded } from '../../stage/random';
import { clamp, Glide } from '../../stage/tween';
import { globe } from '../shared/bodies';
import type { Label, Pickable, SceneContext, Shot, WorldScene } from '../types';
import * as shapes from './geometry';
import { HEARTH, heightAt, HILL, IRON, KITCHEN, LAKE, LAKE_SIZE, LEDGE, open } from './land';
import { breaksAt, EXAMPLE, members, proves, reasons, speech, standing, STEPS } from './model';
import type { ReasonId } from './model';
import * as shaders from './shaders';
import { Thread } from './thread';
import type { Tone } from './thread';

const FLOOR = 0.1;
/** Points the threads are tied to. */
const SMOKE: Vector3Tuple = [1.65, 6, -3.8];
const CLAIM: Vector3Tuple = [0.5, 2.6, -0.7];
const KEYSTONE: Vector3Tuple = [0.5, 3.75, -1.1];
const JAMB: Vector3Tuple = [-0.72, 2.3, -0.4];
const COOKING: Vector3Tuple = [KITCHEN[0] + 0.05, 1.25, KITCHEN[1] + 0.5];
const CHIMNEY: Vector3Tuple = [KITCHEN[0] - 0.05, 3.25, KITCHEN[1]];
const WATER: Vector3Tuple = [LAKE[0], 0.35, LAKE[1]];
const HOT: Vector3Tuple = [IRON[0], heightAt(...IRON) + 0.85, IRON[1]];

const wide: Shot = { position: [-0.4, 3.7, 14.9], target: [0, 3.05, 0] };
const arrival: Shot = { position: [-0.2, 3.1, 13.2], target: [0, 2.95, 0] };

export function createReason(ctx: SceneContext): WorldScene {
  const root = new Group();
  const random = seeded(1132);
  const n = (count: number) => Math.round(count * ctx.detail);
  let reason: ReasonId = 'smoke';
  let step = 1;
  let begun = false;

  const shared = {
    uTime: { value: 0 },
    uGhost: { value: 0 },
    uFlicker: { value: 1 },
    uReveal: { value: 0 },
    uHeat: { value: 0 },
    uMist: { value: 0 },
    uPlume: { value: 1 },
    uKitchen: { value: new Vector3(KITCHEN[0], 0.95, KITCHEN[1] + 0.25) },
    uHearth: { value: new Vector3(HEARTH[0], LEDGE, HEARTH[1]) },
    uIron: { value: new Vector3(...HOT) },
    uPeak: { value: new Vector2(...HILL) },
    uArch: { value: new Vector3(0.5, 1.9, 1.08) },
    uLake: { value: new Vector4(...LAKE, ...LAKE_SIZE) },
    uSummit: { value: new Vector3(HILL[0] + 0.25, 4.7, HILL[1] - 0.35) },
    uChimney: { value: new Vector3(...CHIMNEY) },
    uGild: { value: new Vector4() },
  };
  const ghosting = new Glide(0, 0.9);
  const revealing = new Glide(0, 2.2);
  const misting = new Glide(0, 1.6);
  const heating = new Glide(0, 1.2);
  const claiming = new Glide(0, 1);

  const add = <T extends Object3D>(object: T, parent: Object3D = root) => {
    parent.add(object);
    return object;
  };
  const material = (
    vertexShader: string,
    fragmentShader: string,
    uniforms: Record<string, IUniform> = {},
    extra: Partial<ShaderMaterial> = {},
  ) =>
    Object.assign(
      new ShaderMaterial({ vertexShader, fragmentShader, uniforms: { ...shared, ...uniforms } }),
      extra,
    );
  const misty = { transparent: true, depthWrite: false };
  const solid = (fragment: string, uniforms: Record<string, IUniform> = {}) =>
    material(shaders.worldVertex, fragment, uniforms);

  // Everything here is scenery, and goes when the guesswork does.
  const scenery = add(new Group());

  const ranges = add(
    new Mesh(
      new CylinderGeometry(58, 58, 44, 128, 1, true).translate(0, 18, 0),
      material(shaders.worldVertex, shaders.rangesFragment, {}, { ...misty, side: BackSide }),
    ),
    scenery,
  );
  ranges.renderOrder = -4;
  const plain = add(
    new Mesh(
      new CircleGeometry(58, 64).rotateX(-Math.PI / 2).translate(0, -0.5, 0),
      material(shaders.worldVertex, shaders.plainFragment, {}, misty),
    ),
    scenery,
  );
  plain.renderOrder = -3;
  const moon = globe(1.15, {
    high: '#fff4dc',
    low: '#b9b2ac',
    grain: 2.4,
    contrast: 0.22,
    craters: 0.35,
    gain: 1.25,
    shade: '#26346a',
    ghost: shared.uGhost,
  });
  moon.mesh.position.set(-8.7, 10.6, -20);
  moon.toSun.set(-0.55, 0.3, 0.78).normalize();
  add(moon.mesh, scenery);

  // The land, and the water lying in it.
  const land = add(
    new Mesh(
      shapes.land(ctx.detail),
      material(
        shaders.worldVertex,
        shaders.landFragment,
        {},
        { transparent: true, side: DoubleSide },
      ),
    ),
  );
  land.renderOrder = -1;
  const lake = add(
    new Mesh(
      new CircleGeometry(1.02, 72).rotateX(-Math.PI / 2).scale(LAKE_SIZE[0], 1, LAKE_SIZE[1]),
      material(shaders.worldVertex, shaders.lakeFragment, {}, { transparent: true }),
    ),
  );
  lake.position.set(LAKE[0], 0.02, LAKE[1]);
  const ledge = add(
    new Mesh(
      new CylinderGeometry(1.7, 1.5, 0.12, 40).translate(HEARTH[0], LEDGE - 0.08, HEARTH[1]),
      solid(shaders.ledgeFragment),
    ),
  );

  // The kitchen.
  const kitchen = add(new Group(), scenery);
  kitchen.position.set(KITCHEN[0], FLOOR, KITCHEN[1]);
  kitchen.rotation.y = 0.34;
  const wallShape = shapes.walls();
  const thatchShape = shapes.thatch();
  add(
    new Mesh(wallShape, solid(shaders.wallFragment, { uTint: { value: new Color('#b5562c') } })),
    kitchen,
  );
  const roof = add(new Mesh(thatchShape, solid(shaders.thatchFragment)), kitchen);
  roof.material.side = DoubleSide;
  const clay = (tint: string, glow: IUniform<number> = { value: 0 }) =>
    solid(shaders.claysFragment, { uTint: { value: new Color(tint) }, uGlow: glow });
  const potShape = shapes.pot();
  const pots: [number, number, number, number, string][] = [
    [-0.78, 0.16, 0.5, 1.15, '#a3482a'],
    [-1.02, 0.16, 0.12, 0.85, '#c98a4a'],
    [0.86, 0.16, 0.46, 1, '#7a3a26'],
    [0.3, 0.86, -0.12, 0.8, '#c07a3a'],
    [1.05, 0.16, 0.9, 0.7, '#a3482a'],
  ];
  for (const [x, y, z, size, tint] of pots) {
    const pot = add(new Mesh(potShape, clay(tint)), kitchen);
    pot.position.set(x, y, z);
    pot.scale.setScalar(size);
  }

  // The iron ball, brought out only when it is wanted.
  const forge = add(new Group());
  forge.position.set(IRON[0], heightAt(...IRON), IRON[1]);
  const block = add(new Mesh(shapes.anvil(), clay('#4a4a50')), forge);
  const ball = add(new Mesh(new SphereGeometry(0.4, 40, 28), clay('#3a3036', shared.uHeat)), forge);
  ball.position.y = 0.82;

  const grove = add(new InstancedMesh(shapes.tree(), solid(shaders.treeFragment), n(150)), scenery);
  grove.frustumCulled = false;
  plant(grove, random);

  // Fire, then smoke in front of it.
  const flames = add(
    new Mesh(
      shapes.flames(random),
      material(shaders.flameVertex, shaders.flameFragment, {}, { ...misty, side: DoubleSide }),
    ),
  );
  const puffs = add(
    new Mesh(
      shapes.puffs(n(74), n(26), n(22), random),
      material(shaders.puffVertex, shaders.puffFragment, {}, misty),
    ),
  );
  const claim = add(
    new Mesh(
      new PlaneGeometry(2, 2),
      material(
        shaders.claimVertex,
        shaders.claimFragment,
        { uSize: { value: 1.35 }, uShown: { value: 0 }, uSmoke: { value: 0 } },
        { ...misty, depthTest: false },
      ),
    ),
  );
  for (const mesh of [flames, puffs, claim]) mesh.frustumCulled = false;
  flames.renderOrder = 2;
  puffs.renderOrder = 3;
  claim.renderOrder = 5;

  // Line drawings that stand in for the kitchen when the guesswork is hidden.
  const outline = add(new Group());
  outline.position.copy(kitchen.position);
  outline.rotation.copy(kitchen.rotation);
  const ruled = new LineBasicMaterial({ color: '#d8b070' });
  for (const shape of [wallShape, thatchShape])
    add(new LineSegments(new EdgesGeometry(shape, 24), ruled), outline);

  const threads = {
    reason: new Thread(SMOKE, KEYSTONE, 0.5),
    kitchen: new Thread(SMOKE, CHIMNEY, 1.1),
    cooking: new Thread(CHIMNEY, COOKING, 0),
    lake: new Thread(SMOKE, WATER, 1.3),
    iron: new Thread(COOKING, HOT, 1.2),
    application: new Thread(COOKING, JAMB, 1.5),
  };
  for (const thread of Object.values(threads)) {
    add(thread.group);
    thread.group.traverse((o) => (o.renderOrder = 6));
  }

  // Labels.
  const labels: Label[] = [];
  const label = (text: string, at: Vector3Tuple, minor = false) => {
    const anchor = add(new Object3D());
    anchor.position.set(...at);
    const entry: Label = { text, anchor, minor };
    labels.push(entry);
    return entry;
  };
  const member = label('', CLAIM);
  const claimLabel = label('', [CLAIM[0] + 1.75, CLAIM[1] + 0.35, CLAIM[2]]);
  const plumeLabel = label('Smoke', [3.6, 7.1, -3.9]);
  label('Kitchen', [KITCHEN[0] - 0.1, -0.15, KITCHEN[1] + 1.9]);
  label('Lake', [LAKE[0], 0, LAKE[1] + 2.1]);
  const ironLabel = label('Red-hot iron', [HOT[0] + 1.25, HOT[1], HOT[2]]);

  // Things to point at.
  const hidden = new MeshBasicMaterial({ visible: false });
  const target = (shape: BufferGeometry, at: Vector3Tuple) => {
    const mesh = add(new Mesh(shape, hidden));
    mesh.position.set(...at);
    return mesh;
  };
  const pickables: Pickable[] = [
    {
      object: target(new SphereGeometry(1.1, 12, 8), [2, 6.6, -3.9]),
      name: 'Smoke, the reason',
      detail: 'The hetu, or sign. It can be seen, and the fire can’t.',
    },
    {
      object: target(new CylinderGeometry(1.2, 1.5, 3, 12), [KITCHEN[0], 1.5, KITCHEN[1]]),
      name: 'Kitchen, the case that agrees',
      detail: 'A familiar place where smoke and fire are seen together.',
    },
    {
      object: lake,
      name: 'Lake, the case that differs',
      detail: 'A familiar place known to have no fire. It has no smoke either.',
    },
    {
      object: forge,
      name: 'Red-hot iron ball',
      detail: 'Fire without smoke. It shows that fire is no sure sign of smoke.',
    },
    {
      object: land,
      name: 'The hill, the thing in question',
      detail: 'Whether it has fire is in doubt, so it can’t serve as its own example.',
    },
  ];

  function tone(id: keyof typeof threads): Tone {
    // The lake agrees by lacking both, except when the reason is as true of it as of the kitchen.
    return id === 'lake' && reason !== 'knowable' ? 'silver' : 'gold';
  }

  function arrange(immediate: boolean) {
    const broken = breaksAt(reason);
    const shown = proves(reason, step);
    const spoken = (at: number) => step >= at;
    const example = spoken(EXAMPLE);
    threads.reason.aim(spoken(2), false, immediate);
    threads.kitchen.aim(example && reason !== 'fire', false, immediate);
    threads.cooking.aim(example, false, immediate, 1.1);
    threads.lake.aim(example && reason !== 'fire', reason === 'knowable', immediate, 0.5);
    threads.iron.aim(example && reason === 'fire', true, immediate, 0.4);
    threads.application.aim(
      spoken(4) && (broken === null || broken === 4),
      broken === 4,
      immediate,
    );

    // When fire is the reason it isn't hidden: it is what the argument starts from.
    revealing.aim(shown || reason === 'fire' ? 1 : 0, immediate);
    misting.aim(reason === 'mist' ? 1 : 0, immediate);
    heating.aim(reason === 'fire' ? 1 : 0, immediate);
    claiming.aim(shown ? 0 : 1, immediate);

    claim.material.uniforms.uSmoke!.value = reason === 'fire' ? 1 : 0;
    if (reason === 'fire') claim.position.set(HILL[0] + 0.35, 5.9, HILL[1]);
    else claim.position.set(...CLAIM);

    const { name, gloss } = members[step - 1]!;
    const state = standing(reason, step, step);
    member.text =
      state === 'broken'
        ? `${name} fails`
        : state === 'idle'
          ? 'Already broken'
          : `${name}, ${gloss}`;
    member.anchor.position.set(...memberSpot());
    claimLabel.text = shown || reason === 'fire' ? 'Fire' : 'Fire?';
    plumeLabel.text = reason === 'mist' ? 'Mist' : reason === 'fire' ? 'Smoke?' : 'Smoke';
    plumeLabel.anchor.position.set(...(reason === 'mist' ? MISTY : PLUME));
    ironLabel.visible = forge.visible = reason === 'fire';
    claimLabel.visible = step > 1 || reason === 'fire';
    gild();
  }

  const MISTY: Vector3Tuple = [3.7, 4.3, -3.2];
  const PLUME: Vector3Tuple = [3.6, 7.1, -3.9];

  /** The member's name sits by the thing it speaks of. */
  function memberSpot(): Vector3Tuple {
    if (step === 1) return [CLAIM[0], reason === 'fire' ? 4.35 : 1.2, CLAIM[2] + 0.4];
    if (step === 2) return add3(threads.reason.middle, [0, 0.75, 0]);
    if (step === EXAMPLE) {
      if (breaksAt(reason) !== EXAMPLE) return add3(threads.kitchen.middle, [0, 0.5, 0]);
      return reason === 'fire'
        ? add3(threads.iron.middle, [0, 0.75, 0])
        : add3(threads.lake.middle, [0.4, 0.6, 0]);
    }
    if (step === 4) return add3(threads.application.middle, [0, 0.55, 0]);
    return [CLAIM[0], 1.0, CLAIM[2] + 0.6];
  }

  /** Smoke catches gold where it is being used as the sign. */
  function gild() {
    const smoky = reason === 'smoke';
    shared.uGild.value.set(
      step >= 2 && smoky ? 1 : 0,
      step >= EXAMPLE && reason !== 'fire' ? 0.55 : 0,
      step >= EXAMPLE && reason === 'knowable' ? 0.5 : 0,
      0,
    );
  }

  function paintThreads() {
    const whole = proves(reason, step);
    for (const [id, thread] of Object.entries(threads) as [keyof typeof threads, Thread][])
      thread.paint(tone(id), whole ? 1.55 : 1.15);
  }

  function showGlides() {
    shared.uReveal.value = revealing.value;
    shared.uMist.value = misting.value;
    shared.uHeat.value = heating.value;
    shared.uPlume.value = 1 - 0.72 * heating.value;
    claim.material.uniforms.uShown!.value = claiming.value;
    ledge.visible = revealing.value > 0.001;
  }

  function showGuesswork() {
    shared.uGhost.value = ghosting.value;
    scenery.visible = block.visible = ghosting.value < 0.5;
    outline.visible = !scenery.visible;
  }

  arrange(true);
  paintThreads();
  showGlides();
  showGuesswork();

  return {
    root,
    labels,
    pickables,
    set(id, value) {
      const before = proves(reason, step);
      if (id === 'member') {
        const next = clamp(Math.round(Number(value)), 1, STEPS);
        if (next === step) return;
        step = next;
      } else if (id === 'reason') {
        if (value === reason || !(String(value) in reasons)) return;
        reason = value as ReasonId;
      } else return;
      const immediate = ctx.reducedMotion || !begun;
      arrange(immediate);
      paintThreads();
      showGlides();
      const now = proves(reason, step);
      if (now !== before) ctx.flyTo(now ? arrival : wide, 3.2);
    },
    hideGuesswork(hide) {
      ghosting.aim(hide ? 1 : 0, ctx.reducedMotion);
      showGuesswork();
    },
    readout: () => speech(reason, step),
    update(dt, elapsed) {
      begun = true;
      shared.uTime.value = elapsed + 40;
      shared.uFlicker.value =
        1 + 0.08 * Math.sin(elapsed * 7.3) + 0.06 * Math.sin(elapsed * 12.7 + 1);
      let moving = false;
      for (const id in threads) moving = threads[id as keyof typeof threads].step(dt) || moving;
      if (moving) paintThreads();
      const a = revealing.step(dt);
      const b = misting.step(dt);
      const c = heating.step(dt);
      if (claiming.step(dt) || a || b || c) showGlides();
      if (ghosting.step(dt)) showGuesswork();
    },
    dispose() {},
  };
}

const add3 = (a: Vector3Tuple, b: Vector3Tuple): Vector3Tuple => [
  a[0] + b[0],
  a[1] + b[1],
  a[2] + b[2],
];

/** Trees in loose groves, thicker at the foot of the hills and smaller as they climb. */
function plant(mesh: InstancedMesh, random: () => number) {
  const matrix = new Matrix4();
  const turn = new Quaternion();
  const up = new Vector3(0, 1, 0);
  let placed = 0;
  while (placed < mesh.count) {
    const x = (random() * 2 - 1) * 10.5;
    const z = -7 + random() * 12.5;
    const y = heightAt(x, z);
    const near = z > 3 && Math.abs(x) < 6.5;
    if (!open(x, z) || y > 3.4 || near || Math.hypot(x * 0.86, z) > 9.4) continue;
    if (Math.sin(x * 1.3 + 2) + Math.sin(z * 1.7 + x * 0.6) < -0.2) continue;
    const size = (0.75 + 0.75 * random()) * (1 - 0.14 * y);
    turn.setFromAxisAngle(up, random() * Math.PI * 2);
    mesh.setMatrixAt(
      placed++,
      matrix.compose(new Vector3(x, y - 0.03, z), turn, new Vector3(size, size * 1.12, size)),
    );
  }
}
