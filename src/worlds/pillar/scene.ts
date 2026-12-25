import {
  AdditiveBlending,
  BackSide,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  CylinderGeometry,
  DoubleSide,
  Group,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  MeshBasicMaterial,
  Object3D,
  PlaneGeometry,
  Points,
  ShaderMaterial,
  SphereGeometry,
  SRGBColorSpace,
  Vector2,
} from 'three';
import { seeded } from '../../stage/random';
import type { Label, Pickable, SceneContext, WorldScene } from '../types';
import { boar, flower, gander, sheet, words } from './figures';
import type { Part } from './figures';
import { arrange, describe, DRIFT_SPEED, GARLAND_GAP, wrap } from './model';
import type { Account, Drift, Pose, Seeker } from './model';
import {
  figureFragment,
  figureVertex,
  fireFragment,
  fireVertex,
  garlandFragment,
  garlandVertex,
  haloFragment,
  haloVertex,
  moteFragment,
  moteVertex,
  PERIOD,
  strataFragment,
} from './shaders';

const RINGS = 14;
const SPAN = RINGS * GARLAND_GAP;

export async function createPillar(ctx: SceneContext): Promise<WorldScene> {
  // The words are painted onto canvases, so the letters must have arrived.
  await document.fonts.load('80px "Tiro Devanagari Sanskrit"', 'ॐअउमनमः शिवाय').catch(() => []);

  const root = new Group();
  const random = seeded(61);
  const textures: CanvasTexture[] = [];
  const texture = (canvas: HTMLCanvasElement) => {
    const t = new CanvasTexture(canvas);
    t.colorSpace = SRGBColorSpace;
    t.anisotropy = 4;
    textures.push(t);
    return t;
  };

  const flow = { value: 0 };
  const travel = { value: 0 };
  const time = { value: 0 };
  const ghost = { value: 0 };
  const earth = { value: 0 };
  const breath = { value: 0 };
  const pixels = { value: 900 };

  // ---- The pillar. ----
  const fire = (layer: number, radius: number) => {
    const mesh = new Mesh(
      new CylinderGeometry(radius, radius, 260, Math.round(40 + 40 * ctx.detail), 1, true),
      new ShaderMaterial({
        vertexShader: fireVertex,
        fragmentShader: fireFragment,
        defines: { LAYER: layer },
        uniforms: { uFlow: flow, uGhost: ghost },
        ...(layer
          ? { transparent: true, depthWrite: false, blending: AdditiveBlending, side: DoubleSide }
          : // Seen from within when you look down its length.
            { side: DoubleSide }),
      }),
    );
    mesh.frustumCulled = false;
    mesh.renderOrder = layer;
    root.add(mesh);
    return mesh;
  };
  fire(0, 0.66);
  fire(1, 0.86);
  fire(2, 1.18);

  const halo = new Mesh(
    new PlaneGeometry(22, 260),
    new ShaderMaterial({
      vertexShader: haloVertex,
      fragmentShader: haloFragment,
      uniforms: { uGhost: ghost, uBreath: breath },
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      side: DoubleSide,
    }),
  );
  halo.frustumCulled = false;
  halo.renderOrder = -1;
  root.add(halo);

  // ---- The garlands of flame. ----
  const flames = 22;
  const beads = 66;
  const rings = new Float32Array(RINGS * (flames + beads) * 4);
  let n = 0;
  for (let r = 0; r < RINGS; r++) {
    for (let i = 0; i < flames; i++)
      rings.set([r, (i / flames) * Math.PI * 2, 0.4 + 0.1 * (i % 2), 0], n++ * 4);
    for (let i = 0; i < beads; i++)
      rings.set([r, (i / beads) * Math.PI * 2, i % 3 ? 0.055 : 0.085, 1], n++ * 4);
  }
  const quad = new PlaneGeometry(1, 1).translate(0, 0.16, 0);
  const garlandGeometry = new InstancedBufferGeometry();
  garlandGeometry.index = quad.index;
  garlandGeometry.setAttribute('position', quad.getAttribute('position'));
  garlandGeometry.setAttribute('aRing', new InstancedBufferAttribute(rings, 4));
  garlandGeometry.instanceCount = n;
  const garlands = new Mesh(
    garlandGeometry,
    new ShaderMaterial({
      vertexShader: garlandVertex,
      fragmentShader: garlandFragment,
      uniforms: {
        uTravel: travel,
        uTime: time,
        uGhost: ghost,
        uSpan: { value: SPAN },
        uGap: { value: GARLAND_GAP },
      },
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
    }),
  );
  garlands.frustumCulled = false;
  garlands.renderOrder = 3;
  root.add(garlands);

  // ---- Sparks, dust and clods. ----
  const count = Math.round(2400 * ctx.detail);
  const motes = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) {
    const spark = i < count * 0.16;
    const radius = spark ? 0.8 + 1.7 * random() * random() : 3.6 + 24 * Math.sqrt(random());
    motes.set([radius, random() * Math.PI * 2, random() * SPAN, random()], i * 4);
  }
  const moteGeometry = new BufferGeometry();
  moteGeometry.setAttribute('position', new BufferAttribute(new Float32Array(count * 3), 3));
  moteGeometry.setAttribute('aMote', new BufferAttribute(motes, 4));
  const dust = new Points(
    moteGeometry,
    new ShaderMaterial({
      vertexShader: moteVertex,
      fragmentShader: moteFragment,
      uniforms: {
        uTravel: travel,
        uTime: time,
        uGhost: ghost,
        uEarth: earth,
        uPixels: pixels,
        uSpan: { value: SPAN },
      },
      transparent: true,
      depthWrite: false,
    }),
  );
  dust.frustumCulled = false;
  dust.renderOrder = 4;
  // Set as each frame is drawn: whether the eye is inside the fire, looking along it.
  let within = false;
  dust.onBeforeRender = (renderer, _scene, camera) => {
    within = Math.hypot(camera.position.x, camera.position.z) < 1.5;
    const target = renderer.getRenderTarget();
    pixels.value = (target ? target.height : renderer.domElement.height) * 1.3;
  };
  root.add(dust);

  const strata = new Mesh(
    new CylinderGeometry(70, 70, 400, 96, 1, true),
    new ShaderMaterial({
      vertexShader: fireVertex,
      fragmentShader: strataFragment,
      uniforms: { uFlow: flow, uEarth: earth, uGhost: ghost },
      transparent: true,
      depthWrite: false,
      side: BackSide,
    }),
  );
  strata.frustumCulled = false;
  strata.renderOrder = -3;
  root.add(strata);

  // ---- The figures. ----
  const figurePixels = ctx.detail < 1 ? 512 : 1024;
  const figure = (parts: Part[], order: number) => {
    const group = new Group();
    const shared = {
      uTurn: { value: 0 },
      uSize: { value: 1 },
      uShown: { value: 1 },
      uGhost: ghost,
    };
    const made = parts.map((part, i) => {
      const uniforms = {
        ...shared,
        uSwing: { value: 0 },
        uPivot: {
          value: new Vector2(part.pivot[0] / 1000 - 0.5, 0.5 - part.pivot[1] / 1000),
        },
        uPaint: { value: texture(sheet(part.draw, false, figurePixels)) },
        uLine: { value: texture(sheet(part.draw, true, figurePixels)) },
      };
      // The textures are sampled as sRGB and written out as linear light.
      const mesh = new Mesh(
        new PlaneGeometry(1, 1),
        new ShaderMaterial({
          vertexShader: figureVertex,
          fragmentShader: figureFragment,
          uniforms,
          transparent: true,
          depthWrite: false,
        }),
      );
      mesh.frustumCulled = false;
      mesh.renderOrder = order + i * 0.1;
      group.add(mesh);
      return { part, swing: uniforms.uSwing };
    });
    root.add(group);
    return { group, shared, made };
  };
  const bird = figure(gander, 5);
  const beast = figure(boar, 5);
  const bloom = figure(flower, 6);

  // ---- What is heard when they come back. ----
  const sound = (lines: Parameters<typeof words>[0]) => {
    const mesh = new Mesh(
      new PlaneGeometry(1, 1),
      new ShaderMaterial({
        vertexShader: figureVertex,
        fragmentShader: figureFragment,
        uniforms: {
          uTurn: { value: 0 },
          uSwing: { value: 0 },
          uPivot: { value: new Vector2() },
          uSize: { value: 6.4 },
          uShown: { value: 0 },
          uGhost: ghost,
          uPaint: { value: texture(sheet(words(lines), false, figurePixels)) },
          uLine: { value: texture(sheet(words(lines), true, figurePixels)) },
        },
        transparent: true,
        depthWrite: false,
        depthTest: false,
      }),
    );
    mesh.frustumCulled = false;
    mesh.renderOrder = 8;
    mesh.position.y = 1.5;
    root.add(mesh);
    return mesh;
  };
  const om = { text: 'ॐ', size: 330, y: 400 };
  const heard: Record<Account, Mesh<PlaneGeometry, ShaderMaterial>> = {
    linga: sound([
      om,
      { text: 'अ', size: 120, x: 790, y: 430 },
      { text: 'उ', size: 120, x: 210, y: 430 },
      { text: 'म', size: 120, y: 660 },
    ]),
    shiva: sound([om, { text: 'नमः शिवाय', size: 124, y: 680 }]),
  };

  // ---- Names and things to tap. ----
  const unseen = new MeshBasicMaterial({ visible: false, side: DoubleSide });
  const labels: Label[] = [];
  const pickables: Pickable[] = [];
  const mark = (text: string, parent: Object3D, x: number, y: number, minor = false) => {
    const anchor = new Object3D();
    anchor.position.set(x, y, 0);
    parent.add(anchor);
    const label: Label = { text, anchor, minor };
    labels.push(label);
    return label;
  };
  const touch = (parent: Object3D, radius: number, name: string, detail: string) => {
    const ball = new Mesh(new SphereGeometry(radius, 10, 8), unseen);
    parent.add(ball);
    pickables.push({ object: ball, name, detail });
    return ball;
  };
  const birdName = mark('Brahmā, as a gander', bird.group, 0, -1.5);
  const beastName = mark('Viṣṇu, as a boar', beast.group, 0, 1.35);
  const bloomName = mark('The ketaki', bloom.group, 0, -0.75, true);
  // A small screen is framed tighter, so these sit nearer the middle.
  const reach = ctx.detail < 1 ? 3.9 : 4.7;
  const top = mark('No summit', root, 0, reach, true);
  const base = mark('No root', root, 0, -reach, true);
  const passed = mark('', root, 0, -3.1);

  touch(
    bird.group,
    1,
    'Brahmā as a gander',
    'He flies up to find the top of the pillar. The word in both texts is haṃsa, usually translated swan.',
  );
  touch(
    beast.group,
    1.05,
    'Viṣṇu as a boar',
    'He goes down to find the root. The Liṅga Purāṇa calls him dark, with sharp pale tusks, as big as Mount Meru.',
  );
  touch(
    bloom.group,
    0.55,
    'The ketaki flower',
    'Śiva Purāṇa 1.7: it has been falling from the middle of the pillar for many years, and agrees to bear false witness.',
  );
  const column = new Mesh(new CylinderGeometry(0.9, 0.9, 14, 12, 1, true), unseen);
  root.add(column);
  pickables.push({
    object: column,
    name: 'The pillar',
    detail:
      'Śiva, shown without form. The Liṅga Purāṇa says it has no beginning, middle or end, and does not grow or waste.',
  });

  // ---- State. ----
  let account: Account = 'linga';
  let seeker: Seeker = 'both';
  let years = 160;
  let drift: Drift = 'rest';
  let ghostTarget = 0;
  let target = arrange(account, seeker, years);
  const now = {
    gander: { ...target.gander },
    boar: { ...target.boar },
    travel: target.travel,
    earth: target.earth,
    answered: target.answered,
    ketaki: 0,
  };
  let own = 0;
  let climbed = 0;
  let speed = 0;
  let beat = 0;

  function ease(from: Pose, to: Pose, k: number) {
    for (const key of ['x', 'y', 'turn', 'size', 'shown'] as const)
      from[key] += (to[key] - from[key]) * k;
  }

  function place(
    fig: ReturnType<typeof figure>,
    pose: Pose,
    bob: number,
    swing: number,
    depth: number,
  ) {
    fig.group.position.set(pose.x, pose.y + bob, depth);
    fig.shared.uSize.value = pose.size;
    fig.shared.uTurn.value = pose.turn;
    fig.shared.uShown.value = pose.shown;
    fig.group.visible = pose.shown > 0.02;
    for (const { part, swing: angle } of fig.made)
      angle.value = part.swing * Math.sin(beat + part.phase) * swing;
  }

  /** Bring everything a step closer to where the settings say it should be. */
  function apply(k: number) {
    ease(now.gander, target.gander, k);
    ease(now.boar, target.boar, k);
    now.travel += (target.travel - now.travel) * k;
    now.earth += (target.earth - now.earth) * k;
    now.answered += (target.answered - now.answered) * k;
    now.ketaki += (Number(target.ketaki) - now.ketaki) * k;
    ghost.value += (ghostTarget - ghost.value) * k;

    const total = now.travel + own;
    travel.value = wrap(total, SPAN);
    flow.value = wrap(total - time.value * 1.1, PERIOD);
    earth.value = now.earth;

    // Still seekers hold their wings half raised; moving ones beat them.
    const calm = seeker === 'return' || ctx.reducedMotion ? 0 : 1;
    const bob = calm * 0.09 * Math.sin(time.value * 1.3);
    place(bird, now.gander, bob, calm, 0.6);
    place(beast, now.boar, -bob, calm, 0.6);
    // Small screens hold the figures from further off, so they are drawn a little larger.
    if (ctx.detail < 1) {
      bird.shared.uSize.value *= 1.15;
      beast.shared.uSize.value *= 1.15;
    }
    const fall = ctx.reducedMotion ? 0 : Math.sin(time.value * 0.55);
    place(
      bloom,
      {
        x: seeker === 'brahma' ? 1.9 + 0.22 * fall : 1.75 + 0.15 * fall,
        y: seeker === 'brahma' ? 2.85 - 0.3 * fall : now.gander.y - 2.1 - 0.2 * fall,
        turn: 0.35 + 0.35 * fall,
        size: 1.55,
        shown: now.ketaki,
      },
      0,
      0,
      0.8,
    );
    for (const [id, mesh] of Object.entries(heard)) {
      const uniforms = mesh.material.uniforms;
      uniforms.uShown!.value = id === account ? now.answered : 0;
      uniforms.uSize!.value = (ctx.detail < 1 ? 7 : 6.4) * (0.9 + 0.1 * now.answered);
      mesh.visible = uniforms.uShown!.value > 0.02;
    }
  }

  function name() {
    birdName.visible = target.gander.shown > 0 && seeker !== 'return';
    beastName.visible = target.boar.shown > 0 && seeker !== 'return';
    bloomName.visible = target.ketaki;
    top.visible = seeker !== 'vishnu' && seeker !== 'return' && ghostTarget === 0;
    base.visible = seeker !== 'brahma' && seeker !== 'return' && ghostTarget === 0;
  }

  function tally() {
    const garlandsPassed = Math.floor(Math.abs(climbed) / GARLAND_GAP);
    passed.visible = ghostTarget === 0 && garlandsPassed > 0 && seeker !== 'return';
    passed.text =
      climbed > 0
        ? `You have climbed past ${garlandsPassed} ${garlandsPassed === 1 ? 'garland' : 'garlands'}`
        : `You have gone down past ${garlandsPassed} ${garlandsPassed === 1 ? 'garland' : 'garlands'}`;
  }

  name();
  tally();
  apply(1);
  let named = false;

  return {
    root,
    labels,
    pickables,
    set(id, value) {
      if (id === 'account') account = value as Account;
      else if (id === 'seeker') seeker = value as Seeker;
      else if (id === 'years') years = Number(value);
      else if (id === 'drift') {
        if (value !== drift && value !== 'rest') climbed = 0;
        drift = value as Drift;
      } else return;
      target = arrange(account, seeker, years);
      name();
      tally();
      if (ctx.reducedMotion) apply(1);
    },
    hideGuesswork(hidden) {
      ghostTarget = hidden ? 1 : 0;
      name();
      tally();
      if (ctx.reducedMotion) apply(1);
    },
    readout: () => describe(account, seeker, years),
    update(dt) {
      const k = 1 - Math.exp(-dt * 2.6);
      const wanted = drift === 'climb' ? DRIFT_SPEED : drift === 'descend' ? -DRIFT_SPEED : 0;
      speed += (wanted - speed) * k;
      own = wrap(own + speed * dt, PERIOD);
      climbed += speed * dt;
      if (speed !== 0) tally();
      if (!ctx.reducedMotion) {
        time.value += dt;
        beat += dt * (3.2 + Math.abs(speed) * 0.6);
        breath.value = 0.08 * Math.sin(time.value * 0.9);
      }
      apply(ctx.reducedMotion ? 1 : k);
      // From inside, the figures are hidden by the fire, so their names go too.
      if (within !== named) {
        named = within;
        name();
        tally();
        if (within) for (const label of labels) label.visible = false;
      }
    },
    dispose() {
      unseen.dispose();
      for (const t of textures) t.dispose();
    },
  };
}
