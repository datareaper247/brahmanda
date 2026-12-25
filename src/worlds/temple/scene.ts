import {
  AdditiveBlending,
  BackSide,
  BoxGeometry,
  CircleGeometry,
  Color,
  CylinderGeometry,
  DoubleSide,
  Group,
  IcosahedronGeometry,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  MeshBasicMaterial,
  Object3D,
  PlaneGeometry,
  RingGeometry,
  ShaderMaterial,
  TorusGeometry,
  Vector3,
} from 'three';
import type { BufferGeometry, Vector3Tuple } from 'three';
import { seeded } from '../../stage/random';
import { clamp, ease, Glide } from '../../stage/tween';
import type { Label, Pickable, SceneContext, Shot, WorldScene } from '../types';
import { drawPlan, drawPurusha } from './mandala';
import { cellOf, cubits, devas, measures, sanctumSquares, stageName } from './model';
import type { Grid } from './model';
import {
  amalaka,
  arch,
  block,
  CARVED,
  dome,
  drum,
  eight,
  GILT,
  kalasha,
  Kit,
  lampBowl,
  PAINT,
  person,
  petal,
  shaft,
  stepped,
  vault,
} from './parts';
import * as shaders from './shaders';

/** The breadth of the temple in scene units. Every other length follows from it. */
const W = 8;
const M = measures(W);
const HALF = W / 2;
const HALF_SANCTUM = M.sanctum / 2;
/** Top of the plinth, which is the sanctum floor. The text gives no height for it. */
const FLOOR = 1.2;
const CEILING = 4.6;
const DOOR_TOP = FLOOR + M.doorHeight;
const DOOR_HALF = M.doorWidth / 2;
const IMAGE_X = -1.15;

const stone = '#b98a63';
const pale = '#d2aa7c';
const red = '#8c4a34';
const gold = '#e9ab3c';
const lac = '#6e1630';
const lapis = '#1d3f7a';
const green = '#17604c';

type View = 'outside' | 'above' | 'within';

export async function createTemple(ctx: SceneContext): Promise<WorldScene> {
  // The names on the plan are painted onto a canvas, so the letters must have arrived.
  await document.fonts
    .load('40px "Tiro Devanagari Sanskrit"', 'ब्रह्मा Brahmā ṛṣṇṭṅ')
    .catch(() => []);

  const root = new Group();
  const random = seeded(5356);
  const fine = ctx.detail >= 1;
  const add = <T extends Object3D>(object: T, parent: Object3D = root) => {
    parent.add(object);
    return object;
  };

  const uTime = { value: 0 };
  const uBuild = { value: ctx.reducedMotion ? 4 : 0 };
  const uGhost = { value: 0 };
  const uFlicker = { value: 1 };
  const uLit = { value: 0 };
  const uMoving = { value: 0 };
  const uPlan = { value: 0 };
  const uInner = { value: new Vector3(IMAGE_X + 0.8, FLOOR + 1.5, 0) };
  const shared = { uTime, uBuild, uGhost, uFlicker, uLit, uInner, uMoving, uPlan };
  const shader = (
    vertexShader: string,
    fragmentShader: string,
    extra: Partial<ShaderMaterial> = {},
  ) => Object.assign(new ShaderMaterial({ vertexShader, fragmentShader, uniforms: shared }), extra);

  const carved = shader(shaders.stoneVertex, shaders.stoneFragment, { side: DoubleSide });
  const site = new Kit(); // ground works: tanks, pegs, trees
  const house = new Kit(); // plinth, walls and sanctum
  const curved = new Kit();
  const tiered = new Kit();

  const flames: number[] = [];
  const innerFlames: number[] = [];
  const lamp = (kit: Kit, at: Vector3Tuple, size: number, order: number, list = flames) => {
    kit.add(lampBowl, {
      at,
      size: [size * 0.3, size * 0.3, size * 0.3],
      order,
      kind: GILT,
      tint: gold,
    });
    list.push(at[0], at[1] + size * 0.48, at[2], size);
  };

  // ---------------------------------------------------------------- Plinth
  const rise = (y: number) => 2 + clamp(y / M.kati) * 0.86;
  let y = 0;
  for (const [h, half, kind, tint] of [
    [0.22, 4.2, 0, red],
    [0.12, 4.1, 0, stone],
    [0.2, 3.98, CARVED, stone],
    [0.08, 3.82, 0, red],
    [0.26, 4.04, CARVED, pale],
    [0.1, 3.9, 0, stone],
    [0.14, 4.08, CARVED, stone],
    [0.08, 4.14, GILT, gold],
  ] as [number, number, number, string][]) {
    house.add(stepped, { at: [0, y, 0], size: [half, h, half], order: rise(y), kind, tint });
    y += h;
  }

  // ---------------------------------------------------------------- Walls
  /** A box given by its two corners, cut into courses so that it goes up course by course. */
  const mass = (
    x0: number,
    x1: number,
    y0: number,
    y1: number,
    z0: number,
    z1: number,
    tint = stone,
  ) => {
    const count = Math.max(1, Math.round((y1 - y0) / 0.52));
    const h = (y1 - y0) / count;
    for (let i = 0; i < count; i++)
      house.add(block, {
        at: [(x0 + x1) / 2, y0 + i * h, (z0 + z1) / 2],
        size: [x1 - x0, h - 0.012, z1 - z0],
        order: rise(y0 + i * h),
        kind: CARVED,
        tint,
      });
  };
  const core = 3.6;
  mass(-core, -HALF_SANCTUM, FLOOR, M.kati, -core, core);
  for (const side of [-1, 1]) {
    mass(-HALF_SANCTUM, HALF_SANCTUM, FLOOR, M.kati, side * 2, side * core);
    mass(HALF_SANCTUM, 3.75, FLOOR, M.kati, side * DOOR_HALF, side * core);
  }
  mass(HALF_SANCTUM, 3.75, DOOR_TOP, M.kati, -DOOR_HALF, DOOR_HALF);
  mass(-HALF_SANCTUM, HALF_SANCTUM, CEILING, M.kati, -HALF_SANCTUM, HALF_SANCTUM, red);

  // The four faces. `u` runs along a face and `d` is the distance out from the middle.
  const faces = [0, 1, 2, 3].map((f) => {
    const turn = (f * Math.PI) / 2; // 0 east, 1 north, 2 west, 3 south
    const c = Math.round(Math.cos(turn));
    const s = Math.round(Math.sin(turn));
    const at = (u: number, h: number, d: number): Vector3Tuple => [
      c * d - s * u,
      h,
      -s * d - c * u,
    ];
    return { f, at, turn: [0, turn + Math.PI / 2, 0] as Vector3Tuple };
  });
  type Face = (typeof faces)[number];
  /** A block on a face: `width` along it, `depth` out from `d`. */
  const stud = (
    face: Face,
    u: number,
    h: number,
    d: number,
    width: number,
    height: number,
    depth: number,
    tint: string,
    kind = 0,
    kit = house,
    order = rise(h),
  ) =>
    kit.add(block, {
      at: face.at(u, h, d + depth / 2),
      size: [width, height, depth],
      turn: face.turn,
      order,
      kind,
      tint,
    });
  const column = (
    face: Face,
    u: number,
    h: number,
    d: number,
    height: number,
    r: number,
    tint = pale,
  ) =>
    house.add(shaft, {
      at: face.at(u, h, d),
      size: [r, height, r],
      turn: face.turn,
      order: rise(h + height * 0.5),
      tint,
    });
  const window_ = (
    kit: Kit,
    face: Face,
    u: number,
    h: number,
    d: number,
    width: number,
    height: number,
    order: number,
    tint = pale,
    kind = 0,
  ) =>
    kit.add(arch, {
      at: face.at(u, h, d),
      size: [width, height, width],
      turn: face.turn,
      order,
      tint,
      kind,
    });

  /** A niche: a base, two little columns, a painted ground, a lintel and a horseshoe gable. */
  const niche = (
    face: Face,
    u: number,
    h: number,
    d: number,
    width: number,
    height: number,
    tint: string,
  ) => {
    stud(face, u, h, d, width * 1.3, 0.14, 0.22, pale, CARVED);
    stud(face, u, h + 0.14, d, width * 0.82, height, 0.04, tint, PAINT);
    for (const side of [-1, 1])
      column(face, u + (side * width) / 2, h + 0.14, d + 0.1, height, width * 0.09);
    stud(face, u, h + 0.14 + height, d, width * 1.36, 0.12, 0.26, gold, GILT);
    window_(
      house,
      face,
      u,
      h + 0.26 + height,
      d + 0.08,
      width * 1.25,
      width * 0.85,
      rise(h + height),
    );
    lamp(house, face.at(u, h + 0.15, d + 0.14), 0.26, 3.9);
  };

  for (const face of faces) {
    const door = face.f === 0;
    // Corner piers.
    for (const side of [-1, 1]) {
      const u = side * 3.02;
      stud(face, u, FLOOR, core, 1.16, M.kati - FLOOR - 0.33, 0.24, stone, CARVED);
      for (const off of [-0.5, 0.5]) column(face, u + off, FLOOR, core + 0.27, 3.8, 0.085);
      niche(face, u, FLOOR + 0.5, core + 0.24, 0.52, 0.9, side > 0 ? lapis : green);
      stud(face, u, 3.55, core + 0.2, 1.34, 0.16, 0.18, pale, CARVED);
      window_(house, face, u, 3.75, core + 0.28, 0.82, 0.68, rise(3.75));
      // The recess between pier and centre.
      column(face, side * 2.02, FLOOR, core + 0.08, 3.8, 0.12, red);
      for (const h of [1.75, 2.55, 3.35, 4.15])
        stud(face, side * 2.2, h, core, 0.52, 0.12, 0.12, pale, CARVED);
    }
    if (!door) {
      stud(face, 0, FLOOR, core, 3.5, M.kati - FLOOR - 0.33, 0.34, stone, CARVED);
      for (const u of [-1.6, -1.3, 1.3, 1.6]) column(face, u, FLOOR, core + 0.38, 3.8, 0.1);
      niche(face, 0, FLOOR + 0.35, core + 0.34, 1.3, 2.0, lac);
      window_(house, face, 0, 4.2, core + 0.4, 1.5, 0.82, rise(4.4), gold, GILT);
    }
  }

  // ---------------------------------------------------------------- The door, 56.12–15
  const east = faces[0]!;
  const step = M.frame / 5;
  // Five frames, each standing a little further out than the one inside it.
  for (let i = 0; i < 5; i++) {
    const inner = DOOR_HALF + i * step;
    const depth = 0.05 + (i / 4) * (M.frameThickness - 0.05);
    const kind = [GILT, CARVED, PAINT, CARVED, GILT][i]!;
    const tint = [gold, pale, lac, pale, gold][i]!;
    for (const side of [-1, 1])
      stud(
        east,
        side * (inner + step / 2),
        FLOOR,
        3.75,
        step * 0.92,
        M.doorHeight + i * step,
        depth,
        tint,
        kind,
        house,
        rise(FLOOR + i * 0.4),
      );
    stud(east, 0, DOOR_TOP + i * step, 3.75, (inner + step) * 2, step * 0.92, depth, tint, kind);
  }
  stud(east, 0, FLOOR - 0.02, 3.75, (DOOR_HALF + M.frame) * 2, 0.06, 0.34, gold, GILT);
  for (const side of [-1, 1]) {
    stud(east, side * 1.36, FLOOR, core, 0.7, 3.8, 0.34, stone, CARVED);
    column(east, side * 1.22, FLOOR, core + 0.4, 2.55, 0.11);
    column(east, side * 1.62, FLOOR, core + 0.4, 3.8, 0.1);
    lamp(house, [4.12, FLOOR, side * 1.42], 0.42, 3.9);
  }
  stud(east, 0, 3.75, core, 3.4, 0.2, 0.46, gold, GILT);
  window_(house, east, 0, 3.98, core + 0.4, 2.3, 1.05, rise(4.4), gold, GILT);
  window_(house, east, 0, 3.98, core + 0.47, 1.3, 0.62, rise(4.5), pale);

  // Cornice at the top of the kaṭi.
  for (const [at, h, half, kind, tint] of [
    [M.kati - 0.34, 0.12, 4.0, 0, red],
    [M.kati - 0.22, 0.14, 4.22, CARVED, pale],
    [M.kati - 0.08, 0.08, 4.04, GILT, gold],
  ] as [number, number, number, number, string][])
    house.add(stepped, { at: [0, at, 0], size: [half, h, half], order: rise(at), kind, tint });

  // Steps up to the door.
  for (let i = 0; i < 6; i++)
    house.add(block, {
      at: [4.3 + (5 - i) * 0.27, 0, 0],
      size: [0.3, (i + 1) * 0.2, 2.3],
      order: 2 + i * 0.03,
      tint: i % 2 ? stone : pale,
    });
  for (const side of [-1, 1]) {
    house.add(block, {
      at: [4.95, 0, side * 1.35],
      size: [1.7, 0.55, 0.26],
      order: 2.2,
      kind: CARVED,
      tint: red,
    });
    lamp(house, [5.65, 0.55, side * 1.35], 0.4, 4);
  }

  // ---------------------------------------------------------------- The sanctum
  // Petals that stand in the plane of a wall, to make a flower on it.
  const wallPetal = petal.clone().rotateX(Math.PI / 2);
  for (const face of faces) {
    // Seen from inside, so `d` runs toward the middle from the wall.
    const wall = HALF_SANCTUM;
    const openDoor = face.f === 0;
    for (const u of openDoor ? [-1.75, -0.95, 0.95, 1.75] : [-1.75, -0.6, 0.6, 1.75])
      column(face, u, FLOOR, wall - 0.12, CEILING - FLOOR - 0.35, 0.1, pale);
    for (const [h, tall, kind, tint] of [
      [FLOOR, 0.18, CARVED, red],
      [2.0, 0.07, GILT, gold],
      [CEILING - 0.35, 0.18, CARVED, pale],
      [CEILING - 0.17, 0.17, GILT, gold],
    ] as [number, number, number, string][])
      if (openDoor && h < DOOR_TOP) {
        for (const side of [-1, 1])
          stud(face, side * 1.25, h, wall - 0.1, 1.5, tall, 0.09, tint, kind);
      } else stud(face, 0, h, wall - 0.1, 4, tall, 0.09, tint, kind);
    if (!openDoor)
      for (const [u, width, tint] of [
        [0, 0.9, face.f === 2 ? lac : lapis],
        [-1.18, 0.74, green],
        [1.18, 0.74, green],
      ] as [number, number, string][]) {
        const d = wall - 0.04;
        stud(face, u, 2.15, d, width, 1.0, 0.02, tint, PAINT);
        for (const side of [-1, 1])
          stud(face, u + (side * width) / 2, 2.12, d - 0.04, 0.05, 1.06, 0.05, gold, GILT);
        for (const h of [2.12, 3.13])
          stud(face, u, h, d - 0.04, width + 0.05, 0.05, 0.05, gold, GILT);
        window_(house, face, u, 3.2, d - 0.06, width, width * 0.66, rise(3.6), gold, GILT);
        for (let i = 0; i < 8; i++)
          house.add(wallPetal, {
            at: face.at(u, 2.66, d - 0.02),
            size: [0.34, 0.34, 0.34],
            turn: [0, face.turn[1], (i / 8) * Math.PI * 2],
            order: 2.8,
            kind: GILT,
            tint: i % 2 ? '#d9612b' : gold,
          });
      }
  }
  // The floor: dark stone, inlaid with the squares of the plan that lie inside these walls.
  house.add(block, {
    at: [0, FLOOR - 0.03, 0],
    size: [3.98, 0.035, 3.98],
    order: 2.9,
    tint: '#6a3a2c',
  });
  for (let i = 0; i <= 4; i++)
    for (const [x, z, sx, sz] of [
      [i - 2, 0, 0.025, 3.98],
      [0, i - 2, 3.98, 0.025],
    ])
      house.add(block, {
        at: [x!, FLOOR - 0.02, z!],
        size: [sx!, 0.031, sz!],
        order: 2.95,
        kind: GILT,
        tint: '#a9762c',
      });
  // A corbelled ceiling closing toward a lotus.
  for (let i = 0; i < 3; i++) {
    const half = HALF_SANCTUM - i * 0.42;
    for (const face of faces)
      stud(
        face,
        0,
        CEILING - 0.02 - i * 0.02,
        half - 0.42,
        half * 2,
        0.1,
        0.4,
        i % 2 ? gold : pale,
        i % 2 ? GILT : CARVED,
      );
  }
  const lotusRing = (
    kit: Kit,
    x: number,
    h: number,
    radius: number,
    count: number,
    tint: string,
    order: number,
    flip = false,
    kind = GILT,
  ) => {
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      kit.add(petal, {
        at: [x, h, 0],
        size: [radius, radius * (flip ? -0.5 : 0.5), radius * 0.8],
        turn: [0, a, 0],
        order,
        kind,
        tint,
      });
    }
  };
  lotusRing(house, 0, CEILING - 0.06, 0.85, 16, gold, 2.8, true);
  lotusRing(house, 0, CEILING - 0.11, 0.5, 8, '#c4472c', 2.8, true, PAINT);

  // Pedestal and image: together seven-eighths of the door, the image double the pedestal (56.16).
  const P = M.pedestal;
  for (const [at, h, half, kind, tint] of [
    [0, 0.3, 0.52, CARVED, red],
    [0.3, 0.14, 0.36, 0, pale],
    [0.44, 0.34, 0.46, CARVED, pale],
    [0.78, 0.22, 0.55, GILT, gold],
  ] as [number, number, number, number, string][])
    house.add(stepped, {
      at: [IMAGE_X, FLOOR + at * P, 0],
      size: [half, h * P, half],
      order: 3.9,
      kind,
      tint,
    });
  lotusRing(house, IMAGE_X, FLOOR + 0.02, 0.95, 24, '#c4475a', 3.9, false, PAINT);
  const base = FLOOR + P;
  // A plain radiance in an open frame. No particular deity is drawn.
  const [ringWide, ringTall] = [0.42, M.image * 0.46];
  const centre = base + M.image * 0.47;
  house.add(new TorusGeometry(1, 0.07, 10, 72), {
    at: [IMAGE_X, centre, 0],
    size: [ringWide, ringTall, 0.5],
    turn: [0, Math.PI / 2, 0],
    order: 3.95,
    kind: GILT,
    tint: gold,
  });
  const tongue = petal.clone().rotateX(Math.PI / 2);
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    if (Math.sin(a) < -0.75) continue;
    house.add(tongue, {
      at: [IMAGE_X, centre + Math.sin(a) * ringTall, -Math.cos(a) * ringWide],
      size: [i % 2 ? 0.09 : 0.15, i % 2 ? 0.09 : 0.15, 0.3],
      turn: [0, Math.PI / 2, a],
      order: 3.95,
      kind: GILT,
      tint: i % 2 ? '#d9612b' : gold,
    });
  }
  house.add(shaft, {
    at: [IMAGE_X, base, 0],
    size: [0.07, M.image * 0.08, 0.07],
    order: 3.95,
    kind: GILT,
    tint: gold,
  });
  for (const side of [-1, 1]) {
    // Standing lamps on either side of the seat.
    const [x, z] = [IMAGE_X + 0.45, side * 0.86];
    house.add(shaft, {
      at: [x, FLOOR, z],
      size: [0.07, 0.8, 0.07],
      order: 3.9,
      kind: GILT,
      tint: gold,
    });
    lamp(house, [x, FLOOR + 0.8, z], 0.26, 4, innerFlames);
    for (let i = 0; i < 3; i++)
      lamp(house, [-0.2 + i * 0.55, FLOOR, side * (1.45 + 0.08 * i)], 0.14, 4, innerFlames);
  }
  for (let i = 0; i < 7; i++)
    lamp(house, [IMAGE_X + 0.7, FLOOR, (i - 3) * 0.17], 0.09, 4, innerFlames);

  // ---------------------------------------------------------------- The tower
  const crownOrder = (h: number) => 3 + clamp((h - M.kati) / M.above) * 0.82;

  /** The bulb, disc and pot at the head of a curved tower. */
  const crown = (kit: Kit, x: number, z: number, at: number, r: number, order: number) => {
    kit.add(drum, { at: [x, at, z], size: [r * 0.55, r * 0.4, r * 0.55], order, tint: red });
    kit.add(amalaka, { at: [x, at + r * 0.36, z], size: [r, r * 0.48, r], order, tint: pale });
    kit.add(amalaka, {
      at: [x, at + r * 0.82, z],
      size: [r * 0.46, r * 0.18, r * 0.46],
      order,
      kind: GILT,
      tint: gold,
    });
    kit.add(kalasha, {
      at: [x, at + r * 0.98, z],
      size: [r * 0.62, r * 0.62, r * 0.62],
      order,
      kind: GILT,
      tint: gold,
    });
  };

  /** A spire of thin storeys drawing inward along a curve. */
  const spire = (
    x: number,
    z: number,
    from: number,
    height: number,
    half: number,
    courses: number,
    lean: number,
  ) => {
    const h = height / courses;
    const radius = (t: number) => half * (1 - lean * t ** 1.85);
    for (let i = 0; i < courses; i++) {
      const r = radius(i / courses);
      const at = from + i * h;
      const order = crownOrder(at);
      curved.add(stepped, {
        at: [x, at, z],
        size: [r, h * 0.66, r],
        order,
        kind: CARVED,
        tint: i % 2 ? stone : '#ad7c58',
      });
      curved.add(stepped, {
        at: [x, at + h * 0.66, z],
        size: [r * 0.9, h * 0.34, r * 0.9],
        order,
        tint: red,
      });
      if (i % 4 === 3 && half > 2)
        for (const [sx, sz] of [
          [1, 1],
          [1, -1],
          [-1, 1],
          [-1, -1],
        ])
          curved.add(amalaka, {
            at: [x + sx! * r * 0.83, at + h * 0.6, z + sz! * r * 0.83],
            size: [r * 0.17, h * 0.55, r * 0.17],
            order,
            kind: GILT,
            tint: '#c98a34',
          });
    }
    return radius(1);
  };

  const bodyTop = 13.6;
  spire(0, 0, M.kati, bodyTop - M.kati, 3.7, 22, 0.7);
  const hCourse = (bodyTop - M.kati) / 22;
  for (let i = 0; i < 20; i += 1) {
    const r = 3.7 * (1 - 0.7 * (i / 22) ** 1.85);
    const h = M.kati + i * hCourse;
    for (const face of faces) {
      if (i % 2 === 0)
        window_(
          curved,
          face,
          0,
          h,
          r - 0.04,
          r * 0.46,
          hCourse * 2.1,
          crownOrder(h),
          i % 4 ? gold : pale,
          i % 4 ? GILT : 0,
        );
      for (const side of [-1, 1])
        window_(
          curved,
          face,
          side * r * 0.66,
          h + hCourse * 0.1,
          r * 0.9,
          r * 0.2,
          hCourse * 0.95,
          crownOrder(h),
        );
    }
  }
  // Smaller spires leaning on the main one, on each face and at each corner.
  for (const face of faces) {
    const [x, , z] = face.at(0, 0, 3.0);
    const top = spire(x, z, M.kati, 3.5, 1.15, 9, 0.6);
    crown(curved, x, z, M.kati + 3.5, top * 1.25, crownOrder(M.kati + 4));
    window_(curved, face, 0, M.kati, 4.05, 1.5, 1.3, crownOrder(M.kati), gold, GILT);
  }
  for (const [sx, sz] of [
    [1, 1],
    [1, -1],
    [-1, 1],
    [-1, -1],
  ]) {
    const top = spire(sx! * 3.05, sz! * 3.05, M.kati, 2.2, 0.82, 6, 0.6);
    crown(curved, sx! * 3.05, sz! * 3.05, M.kati + 2.2, top * 1.3, crownOrder(M.kati + 3));
  }
  // Neck, ribbed disc and pot, ending exactly at twice the breadth.
  curved.add(stepped, {
    at: [0, bodyTop, 0],
    size: [1.3, 0.2, 1.3],
    order: 3.82,
    kind: GILT,
    tint: gold,
  });
  curved.add(drum, {
    at: [0, bodyTop + 0.2, 0],
    size: [0.78, 0.5, 0.78],
    order: 3.85,
    kind: CARVED,
    tint: red,
  });
  curved.add(amalaka, { at: [0, 14.3, 0], size: [1.5, 0.72, 1.5], order: 3.9, tint: pale });
  curved.add(amalaka, {
    at: [0, 14.98, 0],
    size: [0.72, 0.24, 0.72],
    order: 3.93,
    kind: GILT,
    tint: gold,
  });
  curved.add(kalasha, {
    at: [0, 15.2, 0],
    size: [0.8, M.height - 15.2, 0.8],
    order: 3.96,
    kind: GILT,
    tint: gold,
  });

  // The other shape: flat storeys, each edged with small roofs, under one dome.
  let level = M.kati;
  for (const [i, [half, h]] of (
    [
      [3.75, 1.8],
      [3.2, 1.6],
      [2.7, 1.45],
      [2.2, 1.3],
      [1.75, 1.15],
    ] as [number, number][]
  ).entries()) {
    const order = crownOrder(level);
    const wall = half * 0.82;
    tiered.add(block, {
      at: [0, level, 0],
      size: [wall * 2, h * 0.58, wall * 2],
      order,
      kind: CARVED,
      tint: stone,
    });
    tiered.add(block, {
      at: [0, level + h * 0.58, 0],
      size: [half * 2.08, h * 0.08, half * 2.08],
      order,
      kind: GILT,
      tint: gold,
    });
    tiered.add(block, {
      at: [0, level + h * 0.66, 0],
      size: [half * 1.96, h * 0.1, half * 1.96],
      order,
      kind: CARVED,
      tint: pale,
    });
    const roof = level + h * 0.76;
    const unit = half * 0.21;
    for (const face of faces) {
      const count = 6 - Math.floor(i / 2);
      for (let k = 0; k <= count; k++) {
        const u = ((k / count) * 2 - 1) * wall * 0.94;
        tiered.add(shaft, {
          at: face.at(u, level, wall + 0.04),
          size: [0.07, h * 0.58, 0.07],
          order,
          tint: pale,
        });
        if (k < count)
          window_(
            tiered,
            face,
            u + (wall * 0.94) / count,
            level + h * 0.12,
            wall,
            (wall * 0.9) / count,
            h * 0.36,
            order,
            k % 2 ? lac : lapis,
            PAINT,
          );
      }
      // The barrel-roofed pavilion at the middle of each side.
      tiered.add(block, {
        at: face.at(0, roof, half * 0.82),
        size: [half * 0.7, h * 0.22, unit * 1.2],
        turn: face.turn,
        order,
        kind: CARVED,
        tint: pale,
      });
      tiered.add(vault, {
        at: face.at(0, roof + h * 0.22, half * 0.82),
        size: [unit * 1.5, h * 0.42, half * 0.78],
        turn: [0, face.turn[1] + Math.PI / 2, 0],
        order,
        tint: red,
      });
      window_(
        tiered,
        face,
        0,
        roof + h * 0.1,
        half * 0.95,
        unit * 1.9,
        h * 0.55,
        order,
        gold,
        GILT,
      );
      // Corner pavilions, each shared by two sides.
      const corner = face.at(half - unit, roof, half - unit);
      tiered.add(block, {
        at: corner,
        size: [unit * 1.5, h * 0.24, unit * 1.5],
        order,
        kind: CARVED,
        tint: pale,
      });
      const lifted: Vector3Tuple = [corner[0], corner[1] + h * 0.24, corner[2]];
      tiered.add(dome, { at: lifted, size: [unit, h * 0.38, unit], order, tint: red });
      tiered.add(kalasha, {
        at: [lifted[0], lifted[1] + h * 0.36, lifted[2]],
        size: [unit * 0.8, unit * 0.9, unit * 0.8],
        order,
        kind: GILT,
        tint: gold,
      });
    }
    level += h;
  }
  tiered.add(eight, {
    at: [0, level, 0],
    size: [1.15, 0.7, 1.15],
    order: 3.82,
    kind: CARVED,
    tint: pale,
  });
  tiered.add(dome, { at: [0, level + 0.7, 0], size: [1.55, 1.7, 1.55], order: 3.88, tint: red });
  for (const face of faces) window_(tiered, face, 0, level + 0.75, 1.5, 0.9, 1.0, 3.9, gold, GILT);
  tiered.add(amalaka, {
    at: [0, level + 2.36, 0],
    size: [0.45, 0.2, 0.45],
    order: 3.93,
    kind: GILT,
    tint: gold,
  });
  tiered.add(kalasha, {
    at: [0, level + 2.52, 0],
    size: [0.8, M.height - level - 2.52, 0.8],
    order: 3.96,
    kind: GILT,
    tint: gold,
  });

  // ---------------------------------------------------------------- Lamp pillars, tanks, trees
  for (const side of [-1, 1]) {
    const [x, z] = [7.4, side * 2.6];
    house.add(shaft, {
      at: [x, 0, z],
      size: [0.2, 3.1, 0.2],
      order: 3.7,
      kind: CARVED,
      tint: stone,
    });
    for (let tier = 0; tier < 4; tier++) {
      const h = 0.75 + tier * 0.68;
      const r = 0.62 - tier * 0.09;
      house.add(eight, {
        at: [x, h, z],
        size: [r * 0.7, 0.06, r * 0.7],
        order: 3.75 + tier * 0.03,
        kind: GILT,
        tint: gold,
      });
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + tier * 0.4;
        lamp(house, [x + Math.cos(a) * r * 0.62, h + 0.06, z + Math.sin(a) * r * 0.62], 0.17, 4);
      }
    }
    lamp(house, [x, 3.1, z], 0.45, 4);
  }
  const perRow = fine ? 16 : 10;
  for (let i = 0; i <= perRow; i++) {
    const u = (i / perRow) * 2 - 1;
    for (const face of faces)
      if (face.f !== 0 || Math.abs(u) > 0.35) lamp(site, face.at(u * 5.3, 0, 5.3), 0.24, 1.9);
  }

  const water = shader(shaders.skyVertex, shaders.waterFragment, { transparent: true });
  const tanks: Mesh[] = [];
  const bloom = (x: number, z: number, size: number, tint: string) => {
    for (const [count, scale, lift] of [
      [9, 1, 0.03],
      [7, 0.72, 0.09],
    ])
      for (let i = 0; i < count!; i++)
        site.add(petal, {
          at: [x, 0.08 + lift! * size, z],
          size: [size * scale!, size * scale! * (lift! > 0.05 ? 1.6 : 0.8), size * scale! * 0.7],
          turn: [0, (i / count!) * Math.PI * 2 + lift! * 9, 0],
          order: -1,
          kind: PAINT,
          tint,
        });
    site.add(eight, {
      at: [x, 0.08, z],
      size: [size * 0.16, size * 0.22, size * 0.16],
      order: -1,
      kind: GILT,
      tint: gold,
    });
  };
  // 56.3–8: the gods stay where there is water and gardens.
  for (const [cx, cz, wide, deep] of [
    [1.5, 11.2, 8, 5],
    [1, -11.2, 8, 5],
  ]) {
    const tank = add(new Mesh(new PlaneGeometry(wide!, deep!).rotateX(-Math.PI / 2), water));
    tank.position.set(cx!, 0.05, cz!);
    tanks.push(tank);
    for (let k = 0; k < 2; k++) {
      const [a, b, h] = [wide! / 2 + 0.2 + k * 0.3, deep! / 2 + 0.2 + k * 0.3, 0.2 - k * 0.08];
      for (const side of [-1, 1]) {
        site.add(block, {
          at: [cx!, 0, cz! + side * b],
          size: [a * 2 + 0.3, h, 0.3],
          order: -1,
          kind: CARVED,
          tint: red,
        });
        site.add(block, {
          at: [cx! + side * a, 0, cz!],
          size: [0.3, h, b * 2],
          order: -1,
          kind: CARVED,
          tint: red,
        });
      }
    }
    for (let i = 0; i < (fine ? 34 : 20); i++) {
      const [x, z] = [
        cx! + (random() - 0.5) * (wide! - 0.8),
        cz! + (random() - 0.5) * (deep! - 0.8),
      ];
      const size = 0.22 + random() * 0.24;
      if (i % 3)
        site.add(drum, {
          at: [x, 0.055, z],
          size: [size, 0.012, size],
          order: -1,
          kind: PAINT,
          tint: '#1c4a36',
        });
      else bloom(x, z, size + 0.1, i % 2 ? '#c9566f' : '#e8c3b4');
    }
    for (const side of [-1, 1])
      for (const end of [-1, 1])
        lamp(site, [cx! + side * (wide! / 2 + 0.2), 0.2, cz! + end * (deep! / 2 + 0.2)], 0.34, 1.9);
  }

  const leaves = new IcosahedronGeometry(1, 1);
  const trees = fine ? 46 : 28;
  for (let i = 0; i < trees; i++) {
    const a = Math.PI * (0.52 + (i / trees) * 1.2) + random() * 0.1;
    const d = 15 + random() * 7;
    const [x, z] = [Math.cos(a) * d, -Math.sin(a) * d];
    const tall = 1.4 + random() * 2.2;
    site.add(drum, { at: [x, 0, z], size: [0.13, tall, 0.13], order: -1, tint: '#3a241c' });
    for (let k = 0; k < 5; k++) {
      const r = 0.6 + random() * 0.7;
      site.add(leaves, {
        at: [x + (random() - 0.5) * 1.3, tall + (random() - 0.3) * 1.1, z + (random() - 0.5) * 1.3],
        size: [r, r * 0.75, r],
        order: -1,
        tint: k % 2 ? '#1b3026' : '#23382a',
      });
    }
  }
  // Pegs at the ends of every cord are added with the cords below.

  const groups = [site, house, curved, tiered].map((kit) => {
    const group = add(new Group());
    for (const mesh of kit.meshes(carved, random)) group.add(mesh);
    return group;
  });
  const [siteGroup, houseGroup, curvedGroup, tieredGroup] = groups as [Group, Group, Group, Group];

  // ---------------------------------------------------------------- Devotees, for scale
  // A person is a little under four cubits tall, so their size in the scene depends on the width.
  const people = add(new Group());
  const cloth = new Kit();
  const figure = (x: number, z: number, tint: string, tall: number) =>
    cloth.add(person, { at: [x, 0, z], size: [1, tall, 0.8], order: 3.9, tint });
  figure(0, 0, '#5a1d18', 1);
  figure(0.36, 0.42, '#1b2c55', 0.94);
  figure(-0.14, -0.46, '#6b451c', 0.72);
  for (const mesh of cloth.meshes(carved, random)) people.add(mesh);
  const personFlame = [0.19, 0.68, 0.08, 0.13];

  // ---------------------------------------------------------------- Flames
  const flameMaterial = shader(shaders.flameVertex, shaders.flameFragment, {
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
  });
  const fire = (list: number[], parent: Object3D = root) => {
    const geometry = new InstancedBufferGeometry();
    const quad = new PlaneGeometry(1, 1.3);
    geometry.index = quad.index;
    geometry.setAttribute('position', quad.getAttribute('position'));
    geometry.setAttribute('uv', quad.getAttribute('uv'));
    const count = list.length / 4;
    geometry.setAttribute('place', new InstancedBufferAttribute(new Float32Array(list), 4));
    geometry.setAttribute(
      'seed',
      new InstancedBufferAttribute(new Float32Array(count).map(random), 1),
    );
    geometry.instanceCount = count;
    const mesh = add(new Mesh(geometry, flameMaterial), parent);
    mesh.frustumCulled = false;
    mesh.renderOrder = 4;
    return mesh;
  };
  const outerFire = fire(flames);
  const sanctumFire = fire(innerFlames);
  fire(personFlame, people);
  // The light of the image itself.
  const radiance = fire([IMAGE_X - 0.02, base + M.image * 0.47, 0, 0.62]);

  // ---------------------------------------------------------------- Sky and ground
  const dusk = add(
    new Mesh(
      new CylinderGeometry(80, 80, 60, 96, 1, true).translate(0, 22, 0),
      shader(shaders.skyVertex, shaders.duskFragment, {
        side: BackSide,
        transparent: true,
        depthWrite: false,
      }),
    ),
  );
  dusk.renderOrder = -3;
  const paving = add(
    new Mesh(
      new CircleGeometry(36, 72).rotateX(-Math.PI / 2).translate(0, -0.02, 0),
      shader(shaders.skyVertex, shaders.groundFragment, { transparent: true }),
    ),
  );
  paving.renderOrder = -2;

  // ---------------------------------------------------------------- The plan on the ground
  const flat = (size: number, map: ReturnType<typeof drawPurusha>, h: number) => {
    const material = new MeshBasicMaterial({
      map,
      transparent: true,
      depthWrite: false,
      toneMapped: true,
    });
    const mesh = add(new Mesh(new PlaneGeometry(size, size).rotateX(-Math.PI / 2), material));
    mesh.position.y = h;
    return mesh;
  };
  const sharp = fine ? 1 : 0.5;
  const plans: Record<Grid, Mesh> = {
    64: flat(W, drawPlan(64, false, sharp), 0.012),
    81: flat(W, drawPlan(81, false, sharp), 0.012),
  };
  // The same squares without paint, for when the guesswork is hidden.
  const barePlans: Record<Grid, Mesh> = {
    64: flat(W, drawPlan(64, true, sharp), 0.013),
    81: flat(W, drawPlan(81, true, sharp), 0.013),
  };
  const purusha = flat(W * 1.02, drawPurusha(), 0.02);

  const line = new MeshBasicMaterial({ color: new Color('#ffbf62').multiplyScalar(1.25) });
  const dim = new MeshBasicMaterial({ color: new Color('#ffbf62').multiplyScalar(0.75) });
  const rod = new CylinderGeometry(1, 1, 1, 6).translate(0, 0.5, 0);
  const up = new Vector3(0, 1, 0);
  const cord = (parent: Object3D, a: Vector3Tuple, b: Vector3Tuple, r = 0.022, material = line) => {
    const mesh = add(new Mesh(rod, material), parent);
    const from = new Vector3(...a);
    const along = new Vector3(...b).sub(from);
    mesh.position.copy(from);
    mesh.scale.set(r, along.length(), r);
    mesh.quaternion.setFromUnitVectors(up, along.normalize());
    return mesh;
  };
  const square = (parent: Object3D, half: number, h: number, r?: number, material = line) => {
    const c: Vector3Tuple[] = [
      [half, h, half],
      [half, h, -half],
      [-half, h, -half],
      [-half, h, half],
    ];
    c.forEach((p, i) => cord(parent, p, c[(i + 1) % 4]!, r, material));
  };

  // Cords stretched peg to peg: ten lines each way for the 81 squares, nine for the 64.
  const lattices = ([64, 81] as Grid[]).map((grid) => {
    const group = add(new Group());
    const side = Math.sqrt(grid);
    const cords: { mesh: Mesh; length: number; at: number }[] = [];
    const pegKit = new Kit();
    for (let i = 0; i <= side; i++) {
      const u = -HALF + (i / side) * W;
      const over = HALF + 0.45;
      for (const [a, b, n] of [
        [[-over, 0.07, u], [over, 0.07, u], i],
        [[u, 0.08, over], [u, 0.08, -over], side + 1 + i],
      ] as [Vector3Tuple, Vector3Tuple, number][]) {
        const mesh = cord(group, a, b, 0.016, dim);
        const at = 0.45 + (n / (side * 2 + 1)) * 0.85;
        cords.push({ mesh, length: mesh.scale.y, at });
        for (const end of [a, b])
          pegKit.add(shaft, {
            at: [end[0], 0, end[2]],
            size: [0.05, 0.3, 0.05],
            order: at,
            kind: GILT,
            tint: gold,
          });
      }
    }
    for (const mesh of pegKit.meshes(carved, random)) group.add(mesh);
    return { grid, group, cords };
  });

  // Finding east with a gnomon, a circle and two shadows.
  const gnomon = add(new Group());
  gnomon.position.set(5.9, 0.03, 0);
  const circle = add(
    new Mesh(new RingGeometry(1.14, 1.17, 72).rotateX(-Math.PI / 2), line),
    gnomon,
  );
  circle.position.y = 0.01;
  cord(gnomon, [0, 0, 0], [0, 1.1, 0], 0.035);
  cord(gnomon, [-1.5, 0.02, 0], [1.5, 0.02, 0], 0.012);
  cord(gnomon, [0, 0.02, -1.5], [0, 0.02, 1.5], 0.012, dim);
  for (const x of [-1, 1]) cord(gnomon, [0, 0.02, 0], [x * 0.99, 0.02, -0.6], 0.012, dim);

  // The stated measures as line work.
  const planLines = add(new Group()); // the footprint, on the ground
  const elevation = add(new Group()); // the heights
  const inFrame = DOOR_HALF + M.frame;
  square(planLines, HALF, 0.11, 0.032);
  square(planLines, HALF_SANCTUM, 0.11, 0.032);
  for (const z of [-DOOR_HALF, DOOR_HALF])
    cord(planLines, [HALF_SANCTUM, 0.11, z], [HALF, 0.11, z], 0.032);
  for (const z of [-inFrame, inFrame])
    cord(planLines, [HALF, 0.11, z], [HALF + M.frameThickness, 0.11, z], 0.032);
  cord(
    planLines,
    [HALF + M.frameThickness, 0.11, -inFrame],
    [HALF + M.frameThickness, 0.11, inFrame],
    0.032,
  );
  for (const x of [-HALF, HALF])
    for (const z of [-HALF, HALF]) cord(elevation, [x, 0, z], [x, M.height, z], 0.02, dim);
  square(elevation, HALF, M.kati, 0.035);
  square(elevation, HALF, M.height, 0.035);
  for (const [half, top, r] of [
    [DOOR_HALF, M.doorHeight, 0.028],
    [inFrame, M.doorHeight + M.frame, 0.018],
  ] as [number, number, number][]) {
    for (const z of [-half, half]) cord(elevation, [HALF, 0, z], [HALF, top, z], r);
    cord(elevation, [HALF, top, -half], [HALF, top, half], r);
  }
  for (const [y0, y1, half] of [
    [0, M.pedestal, 0.5],
    [M.pedestal, M.figure, 0.4],
  ] as [number, number, number][]) {
    for (const z of [-half, half]) cord(elevation, [0, y0, z], [0, y1, z], 0.02);
    for (const h of [y0, y1]) cord(elevation, [0, h, -half], [0, h, half], 0.02);
  }
  // A measuring staff beside the temple: the breadth on the ground, the height upright.
  const staff = add(new Group());
  const S: Vector3Tuple = [-4.6, 0, 6.6];
  cord(staff, S, [S[0], M.height, S[2]], 0.022, dim);
  for (const h of [0, M.kati, M.height])
    cord(staff, [S[0] - 0.4, h, S[2]], [S[0] + 0.4, h, S[2]], 0.028);
  for (let i = 1; i < 6; i++)
    cord(
      staff,
      [S[0] - 0.18, (i / 6) * M.height, S[2]],
      [S[0] + 0.18, (i / 6) * M.height, S[2]],
      0.014,
      dim,
    );
  cord(staff, [HALF, 0.05, 5.9], [-HALF, 0.05, 5.9], 0.022, dim);
  for (const x of [-HALF, HALF]) cord(staff, [x, 0.05, 5.5], [x, 0.05, 6.3], 0.028);

  // ---------------------------------------------------------------- Labels and pointing
  const labels: Label[] = [];
  const label = (text: string, at: Vector3Tuple, minor = false) => {
    const anchor = add(new Object3D());
    anchor.position.set(...at);
    const entry: Label = { text, anchor, minor, visible: false };
    labels.push(entry);
    return entry;
  };
  const compass = [
    label('East', [HALF + 0.9, 0.1, 0], true),
    label('North', [0, 0.1, -5.2], true),
    label('West', [-5.2, 0.1, 0], true),
    label('South', [0, 0.1, 5.2], true),
  ];
  const head = label('Head, north-east', [3.2, 0.3, -3.2]);
  const feet = label('Feet, south-west', [-3.2, 0.3, 3.2]);
  const gnomonLabel = label('Finding east by a shadow', [5.9, 1.35, 0], true);
  const breadth = label('', [0, 0.2, 6.2]);
  const tall = label('', [S[0], M.height * 0.9, S[2]]);
  const katiLabel = label('', [S[0], M.kati, S[2]]);
  const sanctumLabel = label('', [0, 0.35, -1.4]);
  const doorLabel = label('', [HALF + 0.2, M.doorHeight + 0.3, 0]);
  const imageLabel = label('', [IMAGE_X, FLOOR + M.figure + 0.14, 0]);
  const pedestalLabel = label('', [IMAGE_X + 0.5, FLOOR + M.pedestal * 0.5, -0.62], true);

  const unseen = new MeshBasicMaterial({ visible: false });
  const pickables: Pickable[] = [];
  const target = (
    parent: Object3D,
    shape: BufferGeometry,
    at: Vector3Tuple,
    name: string,
    detail: string,
  ) => {
    const mesh = add(new Mesh(shape, unseen), parent);
    mesh.position.set(...at);
    pickables.push({ object: mesh, name, detail });
  };
  const cells = ([64, 81] as Grid[]).map((grid) => {
    const group = add(new Group());
    const side = Math.sqrt(grid);
    const size = W / side;
    const tile = new BoxGeometry(size, 0.04, size);
    const at = (column: number, row: number): Vector3Tuple => [
      HALF - (column + 0.5) * size,
      0.02,
      -HALF + (row + 0.5) * size,
    ];
    if (grid === 81)
      for (const d of devas)
        for (const s of d.squares) {
          const c = cellOf(s);
          const where =
            d.place === 'centre'
              ? 'the middle nine squares'
              : d.place === 'inner'
                ? `square ${s}, within`
                : `square ${s}, on the edge`;
          target(
            group,
            tile,
            at(c.column, c.row),
            d.name,
            `Holds ${where}. Bṛhat Saṃhitā 53.42–49.`,
          );
        }
    else
      for (let column = 0; column < side; column++)
        for (let row = 0; row < side; row++) {
          const mid = column >= 3 && column <= 4 && row >= 3 && row <= 4;
          const edge = column === 0 || row === 0 || column === 7 || row === 7;
          target(
            group,
            tile,
            at(column, row),
            mid ? 'Brahmā’s four squares' : edge ? 'A square of the outer ring' : 'A square within',
            mid
              ? 'In the plan of 64, Brahmā has the four in the middle (53.55–56).'
              : 'One of the 64 squares a temple site is divided into (56.10).',
          );
        }
    return { grid, group };
  });
  const parts = add(new Group());
  target(
    parts,
    new BoxGeometry(4.4, 7, 4.4),
    [0, 9, 0],
    'The tower',
    'Above the kaṭi, two-thirds of the whole height. Its shape is our choice: no verse used here gives it.',
  );
  target(
    parts,
    new BoxGeometry(0.6, 2.6, 2),
    [3.9, 2.5, 0],
    'The door',
    'A quarter of the sanctum’s breadth wide and twice that high, in three, five, seven or nine frames. We draw five.',
  );
  target(
    parts,
    new BoxGeometry(7.6, 3.9, 7.6),
    [0, 3.2, 0],
    'The kaṭi',
    'The lower part of the temple, a third of its height (56.11). Reading it as plinth and wall together is our choice.',
  );
  target(
    parts,
    new BoxGeometry(8, 0.5, 5),
    [1.5, 0.25, 11.2],
    'A lotus tank',
    'The gods stay where there is water and gardens, says the chapter’s opening.',
  );
  target(
    parts,
    new BoxGeometry(1.2, 3.6, 1.2),
    [7.4, 1.8, 2.6],
    'A pillar of lamps',
    'Our choice.',
  );
  const shrine = add(new Group());
  target(
    shrine,
    new BoxGeometry(0.7, M.figure, 1.1),
    [IMAGE_X, FLOOR + M.figure / 2, 0],
    'The seat and the light',
    'Image and pedestal stand seven-eighths as high as the door. We draw no particular god, only a light.',
  );

  // ---------------------------------------------------------------- State
  let goal = 4;
  let view: View = 'outside';
  let grid: Grid = 64;
  let style = 'curved';
  let width = 16;
  let first = true;
  let entering = 0;
  const ghost = new Glide(0, 1.1);

  const tallScreen = () => innerWidth / innerHeight < 0.85;
  const shots = (): Record<string, Shot> => ({
    outside: { position: [23, 9.5, 17], target: [0, 7, 0] },
    ground: { position: [6.8, 10.4, 10.2], target: [0.4, 0, 0] },
    above: { position: [0, 17, 0.02], target: [0, 0, 0] },
    door: { position: [11, 3.6, 0.6], target: [0, 2.6, 0] },
    // A tall screen makes the stage draw back, so start closer and stay inside the doorway.
    within: {
      position: [IMAGE_X + (tallScreen() ? 2.1 : 4.1), FLOOR + (tallScreen() ? 1.1 : 1.6), 0],
      target: [IMAGE_X, FLOOR + 0.9, 0],
    },
  });
  const shotName = () => (view === 'outside' && goal < 2 ? 'ground' : view);
  let framed = 'outside';
  function frame() {
    const name = shotName();
    if (name === framed) return;
    const walking = name === 'within' && !first && !ctx.reducedMotion;
    framed = name;
    entering = 0;
    if (walking) {
      // First to the foot of the steps, then in at the door.
      ctx.flyTo(shots().door!, 2.2);
      entering = 2.3;
    } else ctx.flyTo(shots()[name]!, 2.8);
  }

  /** Where the building is heading. Walking in needs walls to walk into. */
  const wanted = () => (view === 'within' ? 4 : goal);
  const shown = () => (ghost.value > 0.5 ? 4 : uBuild.value);

  function show() {
    const t = uBuild.value;
    const bare = ghost.value;
    const solid = bare < 0.999;
    const plan = view === 'above';
    uGhost.value = bare;
    uPlan.value = view === 'above' ? 1 : 0;
    uMoving.value = uBuild.value === wanted() ? 0 : 1;
    uLit.value = clamp((t - 3.7) / 0.3);

    houseGroup.visible = solid && !plan;
    curvedGroup.visible = solid && !plan && view !== 'within' && style === 'curved';
    tieredGroup.visible = solid && !plan && view !== 'within' && style === 'stepped';
    siteGroup.visible = paving.visible = dusk.visible = solid;
    outerFire.visible = sanctumFire.visible = radiance.visible = solid && !plan && t > 3.7;
    people.visible = solid && !plan && t > 3.9;

    const drawn = ease(clamp((t - 1.0) / 0.7));
    for (const g of [64, 81] as Grid[]) {
      for (const [set, opacity] of [
        [plans, drawn * (1 - bare)],
        [barePlans, bare],
      ] as [Record<Grid, Mesh>, number][]) {
        set[g].visible = g === grid && opacity > 0.01;
        (set[g].material as MeshBasicMaterial).opacity = opacity;
      }
    }
    for (const lattice of lattices) {
      lattice.group.visible = lattice.grid === grid && (t > 0.45 || bare > 0);
      for (const { mesh, length, at } of lattice.cords)
        mesh.scale.y = Math.max(1e-4, length * ease(clamp((shown() - at) / 0.22)));
    }
    for (const c of cells) c.group.visible = c.grid === grid && (shown() < 2 || plan || bare > 0.5);
    purusha.visible = solid;
    (purusha.material as MeshBasicMaterial).opacity = (1 - 0.82 * drawn) * (1 - bare);

    gnomon.visible = bare < 0.5 && t < 1.95 && view !== 'within';
    planLines.visible = bare > 0.02 || plan;
    elevation.visible = bare > 0.02 && !plan;
    staff.visible = view === 'outside' && (bare > 0.5 || t > 2.05);
    parts.visible = view === 'outside' && solid && bare < 0.5 && t > 3.5;
    shrine.visible = view === 'within' && bare < 0.5;

    write();
  }

  function write() {
    const t = uBuild.value;
    const bare = ghost.value > 0.5;
    const m = measures(width);
    const outside = view === 'outside';
    const plan = view === 'above';
    const inside = view === 'within';
    const low = shown() < 1.95;
    for (const l of compass) l.visible = plan || (outside && low && !bare);
    head.visible = feet.visible = !bare && t < 1.45 && !inside;
    gnomonLabel.visible = !bare && t < 1.95 && !inside && !plan;
    const measured = (outside && (bare || t > 2.05)) || plan;
    breadth.visible = measured;
    breadth.text = `Breadth, ${cubits(width)} cubits`;
    breadth.anchor.position.set(0, 0.2, plan ? 4.5 : 6.2);
    tall.visible = katiLabel.visible = outside && (bare || t > 2.05);
    tall.text = `Height, twice the breadth: ${cubits(m.height)}`;
    katiLabel.text = `Kaṭi, a third of that: ${cubits(m.kati)}`;
    sanctumLabel.visible = plan || (bare && outside);
    sanctumLabel.text = `Sanctum, half: ${cubits(m.sanctum)}`;
    sanctumLabel.anchor.position.set(plan ? 4.6 : -1.6, 0.2, plan ? -2.1 : 1.8);
    doorLabel.visible = plan || bare || inside;
    doorLabel.text = `Door, ${cubits(m.doorWidth)} wide, ${cubits(m.doorHeight)} high`;
    doorLabel.anchor.position.set(
      inside && !bare ? HALF_SANCTUM - 0.1 : plan ? HALF + 1 : HALF + 0.3,
      plan ? 0.2 : inside && !bare ? DOOR_TOP : M.doorHeight + 0.35,
      plan ? 1.5 : 0,
    );
    imageLabel.visible = inside || (bare && outside);
    pedestalLabel.visible = imageLabel.visible && !tallScreen();
    imageLabel.text = `Image and pedestal, ${cubits(m.figure)}`;
    pedestalLabel.text = `Pedestal, ${cubits(m.pedestal)}`;
    imageLabel.anchor.position.set(bare ? 0 : IMAGE_X, (bare ? 0 : FLOOR) + M.figure + 0.14, 0);
    pedestalLabel.anchor.position.set(
      bare ? 0 : IMAGE_X + 0.45,
      (bare ? 0 : FLOOR) + M.pedestal * 0.5,
      -0.62,
    );
  }

  function scalePeople() {
    // Three and three-quarter cubits to a person, against a temple of `width` cubits.
    const k = (3.75 * (W / width)) / 1.06;
    people.scale.setScalar(k);
    people.position.set(8.4, 0, 0.9);
  }

  scalePeople();
  show();

  return {
    root,
    labels,
    pickables,
    set(id, value) {
      if (id === 'build') goal = Number(value);
      if (id === 'view') view = value as View;
      if (id === 'grid') grid = Number(value) as Grid;
      if (id === 'tower') style = String(value);
      if (id === 'width') {
        width = Number(value);
        scalePeople();
      }
      // Nobody walks into half a building: the walls are there at once.
      if (ctx.reducedMotion || view === 'within') uBuild.value = wanted();
      frame();
      show();
    },
    hideGuesswork(hidden) {
      ghost.aim(hidden ? 1 : 0, ctx.reducedMotion);
      show();
    },
    readout() {
      const m = measures(width);
      const squares = sanctumSquares(grid);
      const planText =
        grid === 64
          ? 'The 64 squares are the plan the chapter on temples asks for. The sanctum covers the middle sixteen.'
          : `The 81 squares are the house plan of chapter 53. Half the breadth is ${squares} squares, so the sanctum does not sit on the lines.`;
      const sizes = `At ${cubits(width)} cubits broad: height ${cubits(m.height)}, kaṭi ${cubits(m.kati)}, sanctum ${cubits(m.sanctum)}, door ${cubits(m.doorWidth)} by ${cubits(m.doorHeight)}.`;
      if (view === 'within')
        return `Inside the sanctum, ${cubits(m.sanctum)} cubits across. The door is ${cubits(m.doorWidth)} by ${cubits(m.doorHeight)}; image and pedestal together are ${cubits(m.figure)}.`;
      if (view === 'above') return `${planText} ${sizes}`;
      if (goal < 1)
        return 'The open site. Beneath it the Vāstu-puruṣa lies face down, head to the north-east, held there by the gods.';
      if (goal < 2) return planText;
      return `${stageName(goal)}. ${sizes}`;
    },
    update(dt, elapsed) {
      uTime.value = elapsed;
      uFlicker.value = 1 + 0.07 * Math.sin(elapsed * 7.1) + 0.05 * Math.sin(elapsed * 12.3 + 1);
      let changed = ghost.step(dt);
      const to = wanted();
      if (uBuild.value !== to) {
        // The first growth is taken slowly, so it can be watched.
        const step = dt * (first ? 0.62 : 2);
        uBuild.value += clamp(to - uBuild.value, -step * 2, step);
        changed = true;
      } else first = false;
      if (entering > 0) {
        entering -= dt;
        if (entering <= 0 && view === 'within') ctx.flyTo(shots().within!, 3.2);
      }
      if (changed) show();
    },
    dispose() {
      for (const set of [plans, barePlans])
        for (const g of [64, 81] as Grid[]) (set[g].material as MeshBasicMaterial).map?.dispose();
      (purusha.material as MeshBasicMaterial).map?.dispose();
    },
  };
}
