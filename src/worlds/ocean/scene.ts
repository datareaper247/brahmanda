import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  CatmullRomCurve3,
  Color,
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
  TubeGeometry,
  Vector2,
  Vector3,
} from 'three';
import type { IUniform } from 'three';
import { seeded } from '../../stage/random';
import { clamp, Glide } from '../../stage/tween';
import type { Label, Pickable, SceneContext, WorldScene } from '../types';
import * as art from './art';
import {
  alive,
  BRAHMA_LIFE_YEARS,
  coverings,
  EGG,
  LAST,
  OURS,
  pores,
  shellRadius,
  STEP,
  universes,
  viewAt,
  zoom,
} from './model';
import type { Account, Point } from './model';
import * as shaders from './shaders';

/** The sleeper's canvas in scene units, and where it lies. */
const WIDE = 8.4;
const PX = WIDE / art.SLEEPER.width;
/** A point on the sleeper's canvas, in the inner scene. */
const onSleeper = (x: number, y: number, z = 0.35): Point => [
  (x - art.SLEEPER.width / 2) * PX,
  1 + (690 - y) * PX,
  z,
];
const LOTUS: Point = [1.42, 3.45, 0];
/** How much smaller Mahā-Viṣṇu's figure is drawn than the sleeper, to leave room above him. */
const MAHA = 0.82;

const tints = ['#2f7fc4', '#8fc4dc', '#d9582b', '#5b4aa8', '#b8344a', '#2f8f6b', '#6a6f8c'];

interface Figure {
  paint: CanvasTexture;
  line: CanvasTexture;
  canvas: art.Painting;
}

export function createOcean(ctx: SceneContext): WorldScene {
  const root = new Group();
  const cosmos = new Group();
  const maha = new Group();
  const uTime = { value: 0 };
  const uGhost = { value: 0 };
  const uInner = { value: 1 };
  const uFar = { value: 0 };
  const uBreath = { value: 1 };
  const uRim = { value: 13 };
  const ghosting = new Glide(0, 0.9);
  let wantedAt = 1;
  let at = 1;
  let wantedBreath = 1;
  let breath = 1;
  let account: Account = '1.2';
  let begun = false;

  const sharp = ctx.detail < 1 ? 0.75 : 1.25;
  const figure = (
    size: { width: number; height: number },
    paint: (pen: CanvasRenderingContext2D, mode: art.Mode) => void,
  ): Figure => {
    const canvas = art.painting(size, paint, sharp);
    const texture = (source: HTMLCanvasElement) => {
      const t = new CanvasTexture(source);
      t.colorSpace = SRGBColorSpace;
      t.anisotropy = 8;
      return t;
    };
    return { canvas, paint: texture(canvas.paint), line: texture(canvas.line) };
  };
  const sleeper = figure(art.SLEEPER, art.paintSleeper);
  const hoods = figure(art.HOODS, art.paintHoods);
  const creator = figure(art.CREATOR, art.paintCreator);

  const material = (
    fragmentShader: string,
    vertexShader: string,
    uniforms: Record<string, IUniform>,
    extra: Partial<ShaderMaterial> = {},
  ) => {
    const m = new ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: { uTime, uGhost, ...uniforms },
      transparent: true,
      side: DoubleSide,
    });
    Object.assign(m, extra);
    return m;
  };

  /** A flat painting, `wide` units across, with canvas point `pin` placed at `spot`. */
  function cutout(
    f: Figure,
    size: { width: number; height: number },
    wide: number,
    pin: [number, number],
    spot: Point,
    uAlpha: IUniform<number>,
    fragment = shaders.figureFragment,
    gain = 1.12,
  ) {
    const unit = wide / size.width;
    const geometry = new PlaneGeometry(wide, size.height * unit);
    geometry.translate((size.width / 2 - pin[0]) * unit, (pin[1] - size.height / 2) * unit, 0);
    const mesh = new Mesh(
      geometry,
      material(fragment, shaders.flatVertex, {
        uPaint: { value: f.paint },
        uLine: { value: f.line },
        uAlpha,
        uBreath,
        uGain: { value: gain },
        uTexel: { value: new Vector2(1 / size.width, 1 / size.height) },
      }),
    );
    mesh.position.set(...spot);
    return mesh;
  }

  const water = (uAlpha: IUniform<number>, rim: IUniform<number>, y: number, gain: number) => {
    const mesh = new Mesh(
      new PlaneGeometry(28, 28).rotateX(-Math.PI / 2),
      material(
        shaders.waterFragment,
        shaders.flatVertex,
        { uAlpha, uRim: rim, uGain: { value: gain } },
        { depthWrite: false },
      ),
    );
    mesh.position.y = y;
    mesh.renderOrder = -1;
    return mesh;
  };

  const serpentGeometry = coil(ctx.detail);
  const serpent = (uAlpha: IUniform<number>, gain: number) =>
    new Mesh(
      serpentGeometry,
      material(shaders.serpentFragment, shaders.serpentVertex, {
        uAlpha,
        uGain: { value: gain },
      }),
    );
  const canopy = (uAlpha: IUniform<number>, gain: number) =>
    cutout(hoods, art.HOODS, 6.8, art.ROOT, [-2.3, 0.85, -0.3], uAlpha, undefined, gain);

  // The sleeper on the coils.
  const sea = water(uInner, uRim, -0.05, 0.6);
  const bed = [
    serpent(uInner, 0.95),
    canopy(uInner, 0.95),
    cutout(sleeper, art.SLEEPER, WIDE, [art.SLEEPER.width / 2, 690], [0, 1, 0.35], uInner),
  ];
  cosmos.add(sea, ...bed);
  const gains = bed.map((mesh) => mesh.material.uniforms.uGain!);
  const full = gains.map((g) => g.value as number);

  // The lotus from the navel, and Brahmā on it. These withdraw when the breath is drawn in.
  const uOpen = { value: 1 };
  const uWorld = { value: 1 };
  const navel = onSleeper(art.NAVEL[0], art.NAVEL[1], 0.42);
  const stalkCurve = new CatmullRomCurve3(
    [
      navel,
      [0.18, 2.28, 0.62],
      [0.95, 2.55, 0.55],
      [LOTUS[0] - 0.04, 3.0, 0.15],
      [LOTUS[0], LOTUS[1], LOTUS[2]],
    ].map((p) => new Vector3(...(p as Point))),
  );
  const stalk = new Mesh(
    new TubeGeometry(stalkCurve, 80, 0.055, 10),
    material(shaders.serpentFragment, shaders.serpentVertex, {
      uAlpha: uInner,
      uGain: { value: 0.75 },
    }),
  );
  cosmos.add(stalk);
  const lotus = new Group();
  lotus.position.set(...LOTUS);
  const flower = new Mesh(
    petals(),
    material(shaders.petalFragment, shaders.petalVertex, { uAlpha: uInner, uOpen }),
  );
  flower.frustumCulled = false;
  const brahma = cutout(
    creator,
    art.CREATOR,
    1.62,
    art.SEAT,
    [0, 0.2, 0.05],
    uWorld,
    shaders.figureFragment,
    0.88,
  );
  brahma.renderOrder = 2;
  lotus.add(flower, brahma);
  cosmos.add(lotus);

  // The egg and its coverings.
  const uShow = { value: 7 };
  const uShell = { value: 0 };
  const shellColours = tints.map((c) => new Color(c));
  const shells = new Mesh(
    new PlaneGeometry(2, 2),
    material(
      shaders.shellFragment,
      shaders.billboardVertex,
      {
        uTints: { value: shellColours },
        uAlpha: uShell,
        uEgg: { value: EGG },
        uStep: { value: STEP },
        uShow,
        uRadius: { value: shellRadius(6) + 0.05 },
      },
      { depthWrite: false, depthTest: false },
    ),
  );
  shells.renderOrder = -3;
  shells.frustumCulled = false;
  root.add(shells);

  // Mahā-Viṣṇu, far out, with the universes coming from his pores.
  const farRim = { value: 13 };
  const body = new Group();
  body.scale.setScalar(MAHA);
  body.add(serpent(uFar, 0.5));
  const hoodsFar = canopy(uFar, 0.42);
  const bodyFigure = cutout(
    sleeper,
    art.SLEEPER,
    WIDE,
    [art.SLEEPER.width / 2, 690],
    [0, 1, 0.35],
    uFar,
    shaders.cosmicFragment,
  );
  body.add(hoodsFar, bodyFigure);
  maha.add(body, water(uFar, farRim, -0.12, 0.3));
  body.position.y = -0.05;

  const porePoints = poreSites(sleeper.canvas.paint, Math.round(620 * ctx.detail));
  const poreGeometry = new BufferGeometry();
  poreGeometry.setAttribute(
    'position',
    new BufferAttribute(new Float32Array(porePoints.flat()), 3),
  );
  const poreUniforms = {
    uAlpha: uFar,
    uBreath,
    uRatio: { value: Math.min(2, devicePixelRatio) * ctx.detail ** 2 },
  };
  const poreDots = new Points(
    poreGeometry,
    material(shaders.poreFragment, shaders.poreVertex, poreUniforms, {
      blending: AdditiveBlending,
      depthWrite: false,
    }),
  );
  poreDots.renderOrder = 3;
  maha.add(poreDots);

  const many = universes(porePoints, Math.round(5200 * ctx.detail));
  const bubbleGeometry = new InstancedBufferGeometry();
  const square = new PlaneGeometry(2, 2);
  bubbleGeometry.setAttribute('position', square.getAttribute('position'));
  bubbleGeometry.setIndex(square.getIndex());
  const from = new Float32Array(many.length * 3);
  const to = new Float32Array(many.length * 3);
  const look = new Float32Array(many.length * 3);
  many.forEach((u, i) => {
    from.set(porePoints[u.pore]!, i * 3);
    to.set(u.to, i * 3);
    look.set([u.size, u.delay, u.tint], i * 3);
  });
  bubbleGeometry.setAttribute('aFrom', new InstancedBufferAttribute(from, 3));
  bubbleGeometry.setAttribute('aTo', new InstancedBufferAttribute(to, 3));
  bubbleGeometry.setAttribute('aLook', new InstancedBufferAttribute(look, 3));
  const bubbles = new Mesh(
    bubbleGeometry,
    material(
      shaders.universeFragment,
      shaders.universeVertex,
      { uAlpha: uFar, uBreath, uHeight: { value: innerHeight / 2 } },
      { blending: AdditiveBlending, depthWrite: false },
    ),
  );
  bubbles.frustumCulled = false;
  bubbles.renderOrder = 4;
  maha.add(bubbles);
  root.add(cosmos, maha);

  // Names.
  const labels: Label[] = [];
  const shown: { label: Label; view: number; world?: boolean }[] = [];
  const name = (
    parent: Object3D,
    spot: Point,
    text: string,
    view: number,
    options: { minor?: boolean; world?: boolean } = {},
  ) => {
    const anchor = new Object3D();
    anchor.position.set(...spot);
    parent.add(anchor);
    const label: Label = { text, anchor, minor: options.minor ?? false, visible: false };
    labels.push(label);
    shown.push({ label, view, ...(options.world && { world: true }) });
    return label;
  };
  name(lotus, [0, 2.02, 0], 'Brahmā', 0, { world: true });
  name(lotus, [1.05, 0.05, 0.3], 'The lotus', 0, { world: true, minor: true });
  name(cosmos, [0.35, 2.25, 0.8], 'Its stalk, from the navel', 0, { world: true, minor: true });
  name(cosmos, onSleeper(360, 30), 'Viṣṇu, asleep', 1);
  name(cosmos, [-3.6, 0.15, 1.3], 'Ananta Śeṣa', 1);
  name(lotus, [0, 1.95, 0], 'Brahmā', 1, { world: true });
  name(cosmos, [3.6, 0.0, 1.6], 'The waters', 1, { minor: true });

  const shellLabels = Array.from({ length: 7 }, (_, i) => {
    const angle = ((i % 2 ? 58 : 122) * Math.PI) / 180;
    const r = shellRadius(i) - STEP / 2;
    return name(shells, [Math.cos(angle) * r, Math.sin(angle) * r, 0], '', 2);
  });
  name(shells, [0, -EGG + 0.22, 0], 'The egg', 2, { minor: true });
  const nameShells = () =>
    shellLabels.forEach((label, i) => {
      label.text = coverings[account][i]!.name;
    });
  nameShells();

  name(root, [OURS[0] + 0.12, OURS[1] + 0.42, OURS[2]], 'One egg: ours', 3);
  name(maha, [-2.1 * MAHA, 4.55 * MAHA, 0], 'Mahā-Viṣṇu', 3);
  name(maha, [4.7, 4.2, 0], 'Universe upon universe', 3, { minor: true });

  // Things to point at.
  const unseen = new MeshBasicMaterial({ visible: false });
  const ball = new SphereGeometry(1, 10, 8);
  const pickables: Pickable[] = [];
  const targets: { object: Object3D; views: number[] }[] = [];
  const point = (
    parent: Object3D,
    spot: Point,
    size: Point,
    views: number[],
    title: string,
    detail: string,
  ) => {
    const object = new Mesh(ball, unseen);
    object.position.set(...spot);
    object.scale.set(...size);
    parent.add(object);
    targets.push({ object, views });
    pickables.push({ object, name: title, detail });
  };
  point(
    lotus,
    [0, 0.75, 0],
    [0.5, 0.65, 0.4],
    [0, 1],
    'Brahmā',
    'Born on the lotus, he looks every way to learn where he is, and so comes to have four heads.',
  );
  point(
    lotus,
    [0, 0.1, 0],
    [0.95, 0.3, 0.9],
    [0, 1],
    'The lotus',
    'It rises from the sleeper’s navel. Brahmā goes down inside its stalk looking for the root and does not find it.',
  );
  point(
    cosmos,
    onSleeper(700, 500),
    [1.9, 0.85, 0.5],
    [1],
    'Viṣṇu',
    'He lies on the serpent in the water when the worlds are gathered in. The Manusmṛti derives the name Nārāyaṇa from the waters, his resting place.',
  );
  point(
    cosmos,
    [-2.6, 3.9, -0.3],
    [1.4, 0.7, 0.3],
    [1],
    'Ananta Śeṣa',
    'The endless serpent who is his bed. The Bhāgavata gives him thousands of hoods; a painter must choose a number.',
  );
  point(
    shells,
    [0, 0, 0],
    [EGG, EGG, 0.1],
    [2],
    'The egg of Brahmā',
    'Brahmāṇḍa. The whole of one world is inside it, and seven coverings lie around it.',
  );
  point(
    maha,
    [0, 1.7 * MAHA, 0],
    [3.2, 1.3, 0.6],
    [3],
    'Mahā-Viṣṇu',
    'In the Gauḍīya Vaiṣṇava reading, the first of three Viṣṇus. Universes pass in and out of his pores with his breath.',
  );

  function arrange() {
    const z = zoom(at);
    cosmos.scale.setScalar(z.scale);
    cosmos.position.set(...z.position);
    const egg = z.scale / 0.36;
    shells.scale.setScalar(egg);
    shells.position.set(z.position[0], z.position[1] + 2.05 * z.scale, z.position[2]);
    uShell.value = clamp((at - 1.15) / 0.75) * alive(breath);
    uRim.value = 13 - 8.4 * clamp(at - 1);

    // Mahā-Viṣṇu swells in from around us, holding our egg at its place.
    const k = clamp(at - 2);
    const eased = k * k * (3 - 2 * k);
    const big = Math.pow(6, 1 - eased);
    maha.visible = at > 2.02;
    maha.scale.setScalar(big);
    maha.position.set(
      shells.position.x - OURS[0] * big,
      shells.position.y - OURS[1] * big,
      shells.position.z - OURS[2] * big,
    );
    uFar.value = clamp((k - 0.2) / 0.65);
    uInner.value = 1 - clamp((k - 0.55) / 0.4);
    cosmos.visible = uInner.value > 0.01;
    // While Brahmā is looked at, the sleeper below falls back into shadow.
    const shade = 0.42 + 0.58 * clamp(at);
    gains.forEach((g, i) => (g.value = full[i]! * shade));
    withdraw();

    const view = viewAt(at);
    const still = Math.abs(at - view) < 0.2;
    for (const entry of shown)
      entry.label.visible = still && entry.view === view && (!entry.world || breath > 0.3);
    for (const { object, views } of targets) object.visible = views.includes(view);
  }

  /** The lotus closes and sinks back as the breath is drawn in; the coverings go with it. */
  function withdraw() {
    const a = alive(breath);
    uOpen.value = a;
    uWorld.value = clamp(a * 1.5 - 0.25) * uInner.value;
    brahma.visible = uWorld.value > 0.01;
    lotus.scale.setScalar(0.55 + 0.45 * a);
    uShell.value = clamp((at - 1.15) / 0.75) * a;
    shells.visible = uShell.value > 0.005;
  }

  arrange();

  const readouts = [
    'Brahmā sits in the lotus that rose from the sleeper’s navel. He looks to the four directions, and has four faces.',
    'Viṣṇu sleeps on Śeṣa on the waters. From his navel a lotus rises, and on it is Brahmā, who makes the worlds.',
    '',
    '',
  ];
  function readout() {
    const view = viewAt(wantedAt);
    if (wantedBreath <= 0.05) {
      if (view === 3)
        return 'He has breathed in. The universes have gone back into his pores, and only the sleeper remains.';
      return 'The breath is drawn in. The world is withdrawn and the lotus closed; the sleeper and Śeṣa remain on the water.';
    }
    if (view === 2)
      return `One egg and its seven coverings, each ten times the one inside it. The order is from Viṣṇu Purāṇa ${account}. They are drawn at equal steps, because tenfold steps would not fit.`;
    if (view === 3)
      return `Each bubble is a universe. The Brahma Saṃhitā says their Brahmās live for one breath of his. By the Viṣṇu Purāṇa’s count a Brahmā lives ${(BRAHMA_LIFE_YEARS / 1e12).toFixed(2)} trillion of our years.`;
    return readouts[view]!;
  }

  return {
    root,
    labels,
    pickables,
    set(id, value) {
      if (id === 'out') wantedAt = clamp(Number(value), 0, LAST);
      else if (id === 'breath') wantedBreath = clamp(Number(value));
      else if (id === 'coverings') {
        account = value === '2.7' ? '2.7' : '1.2';
        nameShells();
        // Fire and air change places between the two accounts, so their colours go with them.
        const order = account === '2.7' ? [0, 2, 1, 3, 4, 5, 6] : [0, 1, 2, 3, 4, 5, 6];
        order.forEach((k, i) => shellColours[i]!.set(tints[k]!));
      }
      if (ctx.reducedMotion || !begun) {
        at = wantedAt;
        breath = wantedBreath;
        uBreath.value = breath;
        arrange();
      }
    },
    hideGuesswork(hide) {
      ghosting.aim(hide ? 1 : 0, ctx.reducedMotion);
      uGhost.value = ghosting.value;
      arrange();
    },
    readout,
    update(dt, elapsed) {
      begun = true;
      uTime.value = elapsed;
      let moved = false;
      if (at !== wantedAt) {
        const gap = wantedAt - at;
        const step = Math.min(
          Math.abs(gap),
          Math.max(0.002, Math.min(0.8 * dt, Math.abs(gap) * 2.4 * dt)),
        );
        at = Math.abs(gap) < 0.003 ? wantedAt : at + Math.sign(gap) * step;
        moved = true;
      }
      if (breath !== wantedBreath) {
        const gap = wantedBreath - breath;
        breath =
          Math.abs(gap) < 0.003
            ? wantedBreath
            : breath + Math.sign(gap) * Math.min(Math.abs(gap), 0.55 * dt);
        moved = true;
      }
      // A sleeper's breathing: a slow rise and fall on top of where the visitor has set it.
      uBreath.value = breath * (1 - 0.06 * (0.5 - 0.5 * Math.cos(elapsed * 0.55)));
      if (ghosting.step(dt)) {
        uGhost.value = ghosting.value;
        moved = true;
      }
      if (moved) arrange();
    },
    dispose() {
      for (const f of [sleeper, hoods, creator]) {
        f.paint.dispose();
        f.line.dispose();
      }
    },
  };
}

/** Points on the painted body, placed where the far figure stands. */
function poreSites(canvas: HTMLCanvasElement, count: number): Point[] {
  const pixels = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height).data;
  const mask = {
    width: canvas.width,
    height: canvas.height,
    alpha: (x: number, y: number) => pixels[(y * canvas.width + x) * 4 + 3]! / 255,
  };
  return pores(mask, count).map(([x, y]) => {
    const [px, py] = onSleeper(x * art.SLEEPER.width, y * art.SLEEPER.height);
    return [px * MAHA, py * MAHA - 0.05 * MAHA, 0.4];
  });
}

/**
 * Śeṣa as one body: a tail that winds up in three coils to make the bed, and a neck that
 * rises at the head end to carry the hoods.
 */
function coil(detail: number) {
  const points: Vector3[] = [];
  const turns = 3;
  const steps = 48;
  for (let i = 0; i <= turns * steps; i++) {
    const t = i / steps;
    const a = Math.PI + t * Math.PI * 2;
    const c = Math.cos(a);
    const s = Math.sin(a);
    // A flattened oval: long sides, round ends.
    const round = (x: number, p: number) => Math.sign(x) * Math.pow(Math.abs(x), p);
    const long = 4.25 - t * 0.2;
    const deep = 1.15 - t * 0.14;
    points.push(new Vector3(round(c, 0.62) * long, 0.16 + t * 0.21, -round(s, 0.8) * deep));
  }
  points.push(new Vector3(-3.6, 0.95, -0.35), new Vector3(-2.55, 0.95, -0.55));
  const curve = new CatmullRomCurve3(points);
  const along = Math.round(560 * detail);
  const around = Math.round(24 * detail);
  const length = curve.getLength();
  const frames = curve.computeFrenetFrames(along, false);
  const position: number[] = [];
  const normal: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];
  const up = new Vector3(0, 1, 0);
  const side = new Vector3();
  const top = new Vector3();
  const out = new Vector3();
  for (let j = 0; j <= along; j++) {
    const t = j / along;
    const centre = curve.getPointAt(t);
    const tangent = frames.tangents[j]!;
    side.crossVectors(up, tangent).normalize();
    top.crossVectors(tangent, side).normalize();
    const radius = 0.3 * Math.min(1, 0.08 + t * 3.4);
    for (let i = 0; i <= around; i++) {
      const a = (i / around) * Math.PI * 2;
      // Zero is the back, half way round is the belly.
      out.copy(top).multiplyScalar(Math.cos(a)).addScaledVector(side, Math.sin(a));
      position.push(
        centre.x + out.x * radius,
        centre.y + out.y * radius,
        centre.z + out.z * radius,
      );
      normal.push(out.x, out.y, out.z);
      // The pale belly is turned a little outwards, so that it shows.
      uv.push(t * length, (i / around + 0.2) % 1.0001);
      if (j < along && i < around) {
        const k = j * (around + 1) + i;
        index.push(k, k + around + 1, k + 1, k + 1, k + around + 1, k + around + 2);
      }
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(position), 3));
  geometry.setAttribute('normal', new BufferAttribute(new Float32Array(normal), 3));
  geometry.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2));
  geometry.setIndex(index);
  return geometry;
}

/** Three rings of petals, each a strip from -1 to 1 across and 0 to 1 along. */
function petals() {
  const across = 8;
  const along = 14;
  const rings = [13, 11, 8];
  const random = seeded(8);
  const position: number[] = [];
  const petal: number[] = [];
  const index: number[] = [];
  rings.forEach((count, ring) => {
    for (let n = 0; n < count; n++) {
      const angle = ((n + (ring % 2) * 0.5) / count) * Math.PI * 2 + random() * 0.05;
      const base = position.length / 3;
      for (let j = 0; j <= along; j++) {
        for (let i = 0; i <= across; i++) {
          position.push((i / across) * 2 - 1, j / along, 0);
          petal.push(angle, ring, random());
          if (i < across && j < along) {
            const k = base + j * (across + 1) + i;
            index.push(k, k + 1, k + across + 1, k + 1, k + across + 2, k + across + 1);
          }
        }
      }
    }
  });
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(position), 3));
  geometry.setAttribute('aPetal', new BufferAttribute(new Float32Array(petal), 3));
  geometry.setIndex(index);
  return geometry;
}
