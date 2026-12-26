import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  CatmullRomCurve3,
  CircleGeometry,
  Color,
  DoubleSide,
  Group,
  IcosahedronGeometry,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  MeshBasicMaterial,
  Object3D,
  PlaneGeometry,
  Points,
  ShaderMaterial,
  SphereGeometry,
  TubeGeometry,
  Vector3,
  Vector4,
} from 'three';
import type { Camera, IUniform } from 'three';
import { families, ties as allTies, tradition, traditions } from '../../traditions';
import type { Tie } from '../../traditions/types';
import { seeded } from '../../stage/random';
import { clamp, Glide, lerp } from '../../stage/tween';
import type { Label, Pickable, SceneContext, Shot, WorldScene } from '../types';
import { createLevels } from './levels';
import {
  bend,
  branchAt,
  census,
  clearView,
  CROWN,
  FLOOR,
  hang,
  heightOf,
  plant,
  tieKinds,
  TODAY,
  yearName,
} from './model';
import * as shaders from './shaders';
import { createWood } from './wood';

/** Short enough to stand at the foot of a tree. */
const shortNames: Record<string, string> = {
  many: 'Smārta and sant',
  darshana: 'Ritual and schools',
  other: 'Materialists and sceptics',
};
/** Smooth cord, dashes, double line, beads: the shader draws them in the order of tieKinds. */
const tieColors = ['#f2b04a', '#ff6a4a', '#7fd8c4', '#c9a4ff'].map((c) => new Color(c));
const tieDrawing: Record<Tie['type'], string> = {
  'grew-from': 'Smooth cords run between a tradition and what it grew out of.',
  'argues-with': 'Dashed cords join those who argue.',
  shares: 'Double lines join those who share ground.',
  reworks: 'Beaded cords run to what a tradition reworks.',
};
const years = [-1500, -1000, -500, 1, 500, 1000, 1500, TODAY];
const TIE_STEPS = 26;

export function createGrove(ctx: SceneContext): WorldScene {
  const root = new Group();
  const grove = plant(families, traditions);
  const { branches, trees, reach } = grove;
  const count = branches.length;
  const index = new Map(branches.map((b, i) => [b.id, i]));
  const ties = allTies.filter((t) => index.has(t.from) && index.has(t.to));
  const tiesOf = (id: string) => ties.filter((t) => t.from === id || t.to === id);
  const colors = families.map((f) => new Color(f.color).lerp(new Color('#ffe9c8'), 0.08));
  const tintOf = (i: number) => colors[branches[i]!.tree]!;
  const at = (i: number, y: number) => new Vector3(...branchAt(grove, i, y));
  const jewelAt = branches.map((b, i) => at(i, b.low));
  const degree = branches.map((b) => tiesOf(b.id).length);
  const sizeOf = (i: number) => 0.15 + 0.013 * Math.min(8, degree[i]!);

  /** How far the leaves rise above a branch's tip: highest over the trunk, so crowns are round. */
  const domeOf = (i: number) => {
    const b = branches[i]!;
    const out = Math.hypot(b.dx, b.dz) / trees[b.tree]!.radius;
    return 0.5 + trees[b.tree]!.radius * 0.62 * Math.max(0, 1 - 1.25 * out * out);
  };

  const levels = createLevels(count + trees.length);
  const cords = createLevels(ties.length, 0);
  const time = { value: 0 };
  const now = { value: CROWN };
  const ghost = { value: 0 };
  const growing = new Glide(CROWN, 0.5);
  const ghosting = new Glide(0, 0.9);
  const ring = { value: new Vector3(0, 0, reach + 0.8) };
  const ringAim = ring.value.clone();
  const ratio = { value: Math.min(2, devicePixelRatio) };
  const uniforms = {
    uTime: time,
    uNow: now,
    uGhost: ghost,
    uLevels: { value: levels.texture },
    uTies: { value: cords.texture },
    uRatio: ratio,
  };
  const random = seeded(612);
  const eye = new Vector3(0, 10, 40);
  const right = new Vector3(1, 0, 0);

  let year = TODAY;
  let family = -1;
  let kind = 'all';
  let chosen: number[] | null = null;

  const add = <T extends Object3D>(object: T) => {
    object.frustumCulled = false;
    root.add(object);
    return object;
  };
  const material = (vertexShader: string, fragmentShader: string, glow = false, more = {}) =>
    new ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: { ...uniforms, ...more } as Record<string, IUniform>,
      side: DoubleSide,
      ...(glow && { transparent: true, depthWrite: false, blending: AdditiveBlending }),
    });

  const decor = new Group();
  root.add(decor);
  const ground = plantGround();
  decor.add(ground, createFireflies());
  const wood = add(new Mesh(growWood(), material(shaders.woodVertex, shaders.woodFragment)));
  // The camera is only known while drawing. Year labels and close-up names need it.
  wood.onBeforeRender = (_renderer, _scene, camera: Camera) => {
    eye.setFromMatrixPosition(camera.matrixWorld);
    right.setFromMatrixColumn(camera.matrixWorld, 0).setY(0).normalize();
  };
  decor.add(growLeaves());
  add(
    new Mesh(
      ringYears(),
      material(shaders.yearVertex, shaders.yearFragment, true, { uRing: ring }),
    ),
  );
  add(
    new Mesh(
      hangTies(),
      material(shaders.tieVertex, shaders.tieFragment, true, { uKinds: { value: tieColors } }),
    ),
  );
  setJewels();
  layEmbers();

  function growWood() {
    const timber = createWood();
    trees.forEach((t, k) => {
      const tint = colors[k]!;
      const level = count + k;
      const starts = t.members.map((i) => branches[i]!.low);
      const top = Math.max(FLOOR + 2.4, ...starts.map((y) => y - 0.6));
      // A banyan's trunk is many roots grown together.
      const stout = 0.7 + t.radius * 0.11;
      const strands = Math.round(9 + t.radius * 1.5);
      for (let n = 0; n < strands; n++) {
        const a0 = (n / strands) * Math.PI * 2 + random() * 0.4;
        const wind = 1.2 + random() * 1.3;
        const reachUp = n < 4 ? top : lerp(top * 0.45, top, random());
        const girth = 0.17 + random() * 0.12;
        const bow = random() * 6;
        const points: Vector3[] = [];
        for (let i = 0; i <= 44; i++) {
          const s = i / 44;
          const y = s * s * 0.3 * reachUp + s * 0.7 * reachUp;
          const [bx, bz] = bend(y, k);
          const spreadOut = stout * (1.5 * Math.exp(-y * 1.7) + 0.4 * (1 - (y / (top + 3)) * 0.78));
          const a = a0 + wind * (y / 7) + 0.25 * Math.sin(y * 0.8 + bow);
          points.push(
            new Vector3(
              t.x + bx + Math.cos(a) * spreadOut,
              y - 0.05,
              t.z + bz + Math.sin(a) * spreadOut,
            ),
          );
        }
        timber.rod({
          points,
          radius: (s) => girth * (1 - s * 0.72) * (1 + 0.5 * Math.exp(-s * 14)),
          level,
          lit: () => 0,
          tint,
          sides: 7,
        });
      }
    });
    branches.forEach((b, i) => {
      const t = trees[b.tree]!;
      const tint = tintOf(i);
      const jewel = jewelAt[i]!;
      const span = Math.hypot(b.dx, b.dz);
      const parent = b.parent >= 0 ? branches[b.parent]! : null;
      const rise = Math.max(0.35, b.low - 0.55 - span * 0.42);
      const [bx, bz] = bend(rise, b.tree);
      const foot = parent
        ? at(b.parent, clamp(b.low - 0.75, parent.low, parent.high))
        : new Vector3(t.x + bx + (b.dx / span) * 0.2, rise, t.z + bz + (b.dz / span) * 0.2);
      const elbow = new Vector3().lerpVectors(foot, jewel, 0.55);
      elbow.y = lerp(foot.y, jewel.y, 0.3);
      const limb = new CatmullRomCurve3([foot, elbow, jewel]).getPoints(12);
      const thick = parent ? 0.06 : 0.1;
      timber.rod({
        points: limb,
        radius: (s) => lerp(thick, 0.05, s),
        level: i,
        lit: () => 0,
        tint,
      });
      const steps = Math.max(4, Math.round((b.high - b.low) * 2.6));
      timber.rod({
        points: Array.from({ length: steps + 1 }, (_, n) => at(i, lerp(b.low, b.high, n / steps))),
        radius: (s) => lerp(0.05, b.living ? 0.026 : 0.014, s),
        level: i,
        lit: () => 1,
        tint,
      });
      // At the crown a living branch breaks into twigs, which carry the leaves.
      if (b.living)
        for (let n = 0; n < 6; n++) {
          const tip = at(i, CROWN);
          const a = n * 1.05 + i;
          const up = domeOf(i) * (0.55 + 0.12 * (n % 4));
          const end = tip.clone().add(new Vector3(Math.cos(a) * 0.75, up, Math.sin(a) * 0.75));
          const mid = tip.clone().lerp(end, 0.4);
          mid.y = tip.y + up * 0.62;
          timber.rod({
            points: [tip, mid, end],
            born: CROWN - 1,
            radius: (s) => 0.034 * (1 - s * 0.8),
            level: i,
            lit: () => 0,
            tint,
            sides: 4,
          });
        }
      // Roots let down from the limbs.
      for (let n = 0; n < 3; n++) {
        const from = limb[Math.min(11, 4 + n * 3)]!;
        const drop = Math.min(from.y, 0.7 + random() * random() * 5.5);
        const bend = random() * 6;
        timber.rod({
          points: Array.from({ length: 9 }, (_, k) => {
            const s = k / 8;
            return new Vector3(
              from.x + 0.09 * Math.sin(s * 5 + bend) * s,
              from.y - drop * s,
              from.z + 0.09 * Math.cos(s * 4 + bend) * s,
            );
          }),
          born: b.low,
          radius: (s) => 0.02 * (1 - s * 0.65),
          level: i,
          lit: () => 0,
          tint,
          sides: 3,
        });
      }
    });
    // The lowest limbs of a banyan stand on roots of their own.
    trees.forEach((t, k) =>
      t.members.slice(0, 7).forEach((i) => {
        const [x, y, z] = branchAt(grove, i, branches[i]!.low);
        const inward = 0.45 + random() * 0.4;
        const top = new Vector3(lerp(t.x, x, inward), y - 0.35, lerp(t.z, z, inward));
        const lean = random() * 6;
        timber.rod({
          points: Array.from({ length: 16 }, (_, n) => {
            const s = n / 15;
            return new Vector3(
              top.x + 0.13 * Math.sin(s * 4 + lean) * s,
              top.y * (1 - s) - 0.05,
              top.z + 0.13 * Math.cos(s * 5 + lean) * s,
            );
          }),
          born: branches[i]!.low,
          radius: (s) => 0.028 + 0.05 * s * s + 0.09 * Math.exp((s - 1) * 22),
          level: count + k,
          lit: () => 0,
          tint: colors[k]!,
          sides: 5,
        });
      }),
    );
    return timber.geometry();
  }

  function growLeaves() {
    // A pointed oval, folded a little along its middle.
    const leaf = new InstancedBufferGeometry();
    const outline = [0, 0, 0.3, 0.12, 0.34, 0.42, 0.18, 0.76, 0, 1];
    const shape: number[] = [];
    for (let i = 0; i < 4; i++) {
      const [x0, z0, x1, z1] = outline.slice(i * 2, i * 2 + 4) as [number, number, number, number];
      for (const side of [1, -1]) {
        const a = [x0 * side, x0 * 0.35, z0];
        const b = [x1 * side, x1 * 0.35, z1];
        shape.push(0, 0, z0, ...a, ...b, 0, 0, z0, ...b, 0, 0, z1);
      }
    }
    leaf.setAttribute('position', new BufferAttribute(new Float32Array(shape), 3));
    leaf.computeVertexNormals();
    const each = Math.round(230 * ctx.detail);
    const total = each * count;
    const course = new Float32Array(total * 4);
    const span = new Float32Array(total * 4);
    const set = new Float32Array(total * 4);
    const turn = new Float32Array(total * 3);
    const tint = new Float32Array(total * 3);
    branches.forEach((b, i) => {
      const t = trees[b.tree]!;
      for (let n = 0; n < each; n++) {
        const k = i * each + n;
        course.set([t.x, t.z, b.dx, b.dz], k * 4);
        span.set([b.low, b.high, i, i], k * 4);
        const a = random() * Math.PI * 2;
        const r = 1.12 * Math.sqrt(random());
        const dome = domeOf(i) * (1 - 0.45 * r * r) + (random() - 0.62) * 0.75;
        const straggler = random() < 0.1;
        set.set(
          straggler
            ? [Math.cos(a) * 0.2, -0.3 - random() * 1.3, Math.sin(a) * 0.2, 0.17]
            : [Math.cos(a) * r, dome, Math.sin(a) * r, 0.2 + random() * 0.14],
          k * 4,
        );
        turn.set([0.2 + random() * 1.0, a + Math.PI / 2 + (random() - 0.5) * 2, b.tree], k * 3);
        tintOf(i).toArray(tint, k * 3);
      }
    });
    leaf.setAttribute('aCourse', new InstancedBufferAttribute(course, 4));
    leaf.setAttribute('aSpan', new InstancedBufferAttribute(span, 4));
    leaf.setAttribute('aSet', new InstancedBufferAttribute(set, 4));
    leaf.setAttribute('aTurn', new InstancedBufferAttribute(turn, 3));
    leaf.setAttribute('aTint', new InstancedBufferAttribute(tint, 3));
    leaf.instanceCount = total;
    const mesh = new Mesh(leaf, material(shaders.leafVertex, shaders.leafFragment));
    mesh.frustumCulled = false;
    return mesh;
  }

  /** Instances of one shape at the jewels, for those with a colour to show. */
  function atJewels(shape: BufferGeometry, tint: (i: number) => { color: Color; order: number }[]) {
    const g = new InstancedBufferGeometry();
    g.index = shape.index;
    for (const name of ['position', 'normal']) g.setAttribute(name, shape.getAttribute(name));
    const all = branches.flatMap((_, i) => tint(i).map((x) => ({ i, ...x })));
    const fill = (size: number, of: (x: (typeof all)[number]) => number[]) =>
      new InstancedBufferAttribute(new Float32Array(all.flatMap(of)), size);
    g.setAttribute(
      'aPlace',
      fill(4, ({ i }) => [...jewelAt[i]!.toArray(), sizeOf(i)]),
    );
    g.setAttribute(
      'aTint',
      fill(3, ({ color }) => color.toArray()),
    );
    g.setAttribute(
      'aWho',
      fill(2, ({ i, order }) => [i, order]),
    );
    g.instanceCount = all.length;
    return g;
  }

  function setJewels() {
    const cut = new IcosahedronGeometry(1, 0);
    add(
      new Mesh(
        atJewels(cut, (i) => [{ color: tintOf(i), order: 0 }]),
        material(shaders.jewelVertex, shaders.jewelFragment),
      ),
    );
    add(
      new Mesh(
        atJewels(new PlaneGeometry(2, 2), (i) =>
          (traditions[i]!.also ?? []).map((id, order) => ({
            color: colors[families.findIndex((f) => f.id === id)]!,
            order,
          })),
        ),
        material(shaders.hoopVertex, shaders.hoopFragment, true),
      ),
    );
  }

  function layEmbers() {
    const ended = branches.flatMap((b, i) => (b.living ? [] : [i]));
    const g = new BufferGeometry();
    const place = ended.flatMap((i) => at(i, branches[i]!.high).toArray());
    g.setAttribute('position', new BufferAttribute(new Float32Array(place), 3));
    g.setAttribute('aWho', new BufferAttribute(new Float32Array(ended.flatMap((i) => [i, 0])), 2));
    add(new Points(g, material(shaders.emberVertex, shaders.emberFragment, true)));
  }

  function hangTies() {
    const position: number[] = [];
    const next: number[] = [];
    const data: number[] = [];
    const who: number[] = [];
    const order: number[] = [];
    ties.forEach((tie, t) => {
      const { from, to, since } = hang(grove, index.get(tie.from)!, index.get(tie.to)!);
      const a = new Vector3(...from);
      const b = new Vector3(...to);
      const length = a.distanceTo(b);
      // It hangs as a slack root does, but never into the ground.
      const slack = 0.09 + 0.09 * ((t * 0.618) % 1);
      const sag = Math.min(0.25 + length * slack, Math.min(a.y, b.y) - 0.4);
      const along = (s: number) =>
        new Vector3().lerpVectors(a, b, s).add(new Vector3(0, -sag * 4 * s * (1 - s), 0));
      const drawing = tieKinds.indexOf(tie.type);
      for (let i = 0; i <= TIE_STEPS; i++) {
        const s = i / TIE_STEPS;
        const here = along(s);
        const step = along(s + 0.01).sub(here);
        for (const side of [-1, 1]) {
          const k = position.length / 3;
          position.push(...here.toArray());
          next.push(...step.toArray());
          data.push(side, s, s * length, length);
          who.push(t * 4 + drawing, since);
          if (side < 0 && i < TIE_STEPS) order.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
        }
      }
    });
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(position), 3));
    g.setAttribute('aNext', new BufferAttribute(new Float32Array(next), 3));
    g.setAttribute('aData', new BufferAttribute(new Float32Array(data), 4));
    g.setAttribute('aWho', new BufferAttribute(new Float32Array(who), 2));
    g.setIndex(order);
    return g;
  }

  function ringYears() {
    const position: number[] = [];
    const sides: number[] = [];
    const order: number[] = [];
    const around = 160;
    years.forEach((y) => {
      for (let i = 0; i <= around; i++) {
        const a = (i / around) * Math.PI * 2;
        const k = position.length / 3;
        for (const side of [-1, 1]) {
          position.push(Math.cos(a), heightOf(y), Math.sin(a));
          sides.push(side);
        }
        if (i < around) order.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
      }
    });
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(position), 3));
    g.setAttribute('aSide', new BufferAttribute(new Float32Array(sides), 1));
    g.setIndex(order);
    return g;
  }

  function plantGround() {
    const disc = new CircleGeometry(reach * 1.6, 64).rotateX(-Math.PI / 2);
    const lit = new Float32Array(trees.length).fill(1);
    const mesh = new Mesh(
      disc,
      new ShaderMaterial({
        vertexShader: shaders.groundVertex,
        fragmentShader: shaders.groundFragment,
        defines: { TREES: trees.length },
        transparent: true,
        uniforms: {
          uTime: time,
          uGhost: ghost,
          uReach: { value: reach },
          uTrees: { value: trees.map((t) => new Vector4(t.x, t.z, t.radius, 0)) },
          uTints: { value: colors },
          uLit: { value: lit },
        },
      }),
    );
    // Drawn first, so that it never covers the lights.
    mesh.renderOrder = -1;
    return mesh;
  }

  function createFireflies() {
    const flies = Math.round(260 * ctx.detail);
    const place = new Float32Array(flies * 3);
    const seed = new Float32Array(flies * 3);
    for (let i = 0; i < flies; i++) {
      const a = random() * Math.PI * 2;
      const r = Math.sqrt(random()) * reach * 1.15;
      place.set([Math.cos(a) * r, 0.4 + random() * random() * 9, Math.sin(a) * r], i * 3);
      seed.set([random() * 6.28, random() * 6.28, random() * 6.28], i * 3);
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(place, 3));
    g.setAttribute('aSeed', new BufferAttribute(seed, 3));
    const points = new Points(g, material(shaders.flyVertex, shaders.flyFragment, true));
    points.frustumCulled = false;
    return points;
  }

  const anchorAt = (p: Vector3) => {
    const anchor = new Object3D();
    anchor.position.copy(p);
    root.add(anchor);
    return anchor;
  };
  const treeLabels: Label[] = families.map((f, k) => {
    const t = trees[k]!;
    const out = 1 + (t.radius * 0.55) / Math.hypot(t.x, t.z);
    return {
      text: shortNames[f.id] ?? f.name,
      anchor: anchorAt(new Vector3(t.x * out, 0.1, t.z * out)),
    };
  });
  const yearLabels: Label[] = years.map((y) => ({
    text: y === TODAY ? 'today' : yearName(y),
    anchor: anchorAt(new Vector3(0, heightOf(y), 0)),
    minor: true,
  }));
  const names: Label[] = traditions.map((t, i) => ({
    text: t.name,
    anchor: anchorAt(jewelAt[i]!.clone().add(new Vector3(0, 0.3 + sizeOf(i), 0))),
    minor: true,
    visible: false,
  }));
  // Labels give way in list order, so the best connected names go first.
  const byDegree = branches.map((_, i) => i).sort((a, b) => degree[b]! - degree[a]! || a - b);
  const labels = [...treeLabels, ...yearLabels, ...byDegree.map((i) => names[i]!)];
  /** Named from afar: the best connected of each tree. */
  const heads = new Set(
    trees.flatMap((t) => byDegree.filter((i) => t.members.includes(i)).slice(0, 1)),
  );

  const unseen = new MeshBasicMaterial({ visible: false });
  const ball = new SphereGeometry(0.36, 8, 6);
  const lines: Mesh[] = [];
  const pickables: Pickable[] = traditions.map((t, i) => {
    const b = branches[i]!;
    const object = new Group();
    const jewel = new Mesh(ball, unseen);
    jewel.position.copy(jewelAt[i]!);
    const course = new CatmullRomCurve3(
      [0, 0.33, 0.67, 1].map((s) => at(i, lerp(b.low, b.high, s))),
    );
    lines[i] = new Mesh(new TubeGeometry(course, 8, 0.2, 4), unseen);
    object.add(jewel, lines[i]!);
    root.add(object);
    return { object, name: t.name, detail: `${t.when}. ${t.line}`, href: `#/tradition/${t.id}` };
  });

  const shown = (i: number) => branches[i]!.low <= heightOf(year) + 1e-6;

  function relight() {
    const near = new Set(chosen);
    const alone = chosen?.length === 1 ? branches[chosen[0]!]!.id : null;
    if (alone)
      for (const t of tiesOf(alone)) near.add(index.get(t.from === alone ? t.to : t.from)!);
    branches.forEach((b, i) => {
      const inTree = family < 0 || b.tree === family;
      levels.aims[i] = chosen
        ? chosen.includes(i)
          ? 1.5
          : near.has(i)
            ? 0.8
            : 0.06
        : inTree
          ? 1
          : 0.12;
    });
    trees.forEach((t, k) => {
      const best = Math.max(0.1, ...t.members.map((i) => levels.aims[i]!));
      levels.aims[count + k] = chosen ? best * 0.32 : best;
    });
    const touches = (t: Tie) =>
      [t.from, t.to].some((id) => branches[index.get(id)!]!.tree === family);
    // Many cords share the light out, or they would hide the trees.
    const crowd = ties.filter((t) => kind === 'all' || t.type === kind).length;
    const few = clamp(20 / Math.max(1, crowd), 0.16, 0.8);
    const here = clamp(22 / Math.max(1, ties.filter(touches).length), 0.35, 0.8);
    ties.forEach((t, k) => {
      const wanted = kind === 'all' || t.type === kind;
      const joins = alone
        ? t.from === alone || t.to === alone
        : near.has(index.get(t.from)!) && near.has(index.get(t.to)!);
      cords.aims[k] = !wanted
        ? 0
        : chosen
          ? joins
            ? 1
            : 0
          : family < 0
            ? few
            : touches(t)
              ? here
              : 0;
    });
    treeLabels.forEach((l, k) => (l.visible = chosen ? false : family < 0 || family === k));
    if (ctx.reducedMotion) {
      levels.settle(1);
      cords.settle(1);
    }
    aimRing();
    name();
  }

  /** Which names to show. Coming closer brings out more of them. */
  function name() {
    names.forEach((label, i) => {
      const b = branches[i]!;
      const close = eye.distanceTo(jewelAt[i]!) < 13;
      label.visible =
        shown(i) &&
        (chosen ? levels.aims[i]! > 0.5 : family >= 0 ? b.tree === family : close || heads.has(i));
      label.minor = !chosen?.includes(i);
    });
  }

  function aimRing() {
    const trunks = new Set(chosen?.map((i) => branches[i]!.tree) ?? (family < 0 ? [] : [family]));
    const only = trunks.size === 1 ? trees[[...trunks][0]!]! : null;
    if (only) ringAim.set(only.x, only.z, only.radius + 0.3);
    else ringAim.set(0, 0, reach + 0.8);
    if (ctx.reducedMotion) ring.value.copy(ringAim);
  }

  function regrow() {
    growing.aim(heightOf(year), ctx.reducedMotion);
    now.value = growing.value;
    pickables.forEach((p, i) => {
      p.object.visible = shown(i);
      // The line can only be tapped where it has grown to its full height.
      lines[i]!.visible = branches[i]!.high <= heightOf(year) + 1e-6;
    });
    name();
  }

  const overview: Shot = {
    // The stage backs away a long way on a phone, so start a little closer there.
    position: [0, 18.5, reach * (ctx.detail < 1 ? 2.7 : 3.05)],
    target: [0, ctx.detail < 1 ? 7.4 : 7.9, 0],
  };

  function shotOfTree(k: number): Shot {
    const t = trees[k]!;
    const [x, z] = [Math.cos(t.angle), Math.sin(t.angle)];
    const away = 23.5 + t.radius;
    return { position: [t.x + x * away, 12, t.z + z * away], target: [t.x, 9.3, t.z] };
  }

  /** Look at one branch, or at several, from wherever they can be seen best. */
  function shotOf(list: number[]): Shot {
    const points = list.flatMap((i) => {
      const b = branches[i]!;
      return list.length === 1 ? [at(i, clamp(b.low + 0.8, 3, 14))] : [at(i, b.low), at(i, b.high)];
    });
    const middle = points.reduce((sum, p) => sum.add(p), new Vector3()).divideScalar(points.length);
    const wide = 2 * Math.max(...points.map((p) => Math.hypot(p.x - middle.x, p.z - middle.z)));
    const heights = points.map((p) => p.y);
    const tall = Math.max(...heights) - Math.min(...heights);
    const away = list.length === 1 ? 15.5 : Math.max(17, (wide + 5) * 1.3, (tall + 4) * 1.5);
    const stand = clearView(
      grove,
      points.map((p) => [p.x, p.z]),
      [middle.x, middle.z],
      away,
    );
    // Level with today's hoop, every branch would seem to be cut off along one line.
    let height = middle.y + away * 0.15;
    if (Math.abs(height - CROWN) < 2) height = CROWN - 2;
    return { position: [stand[0], height, stand[1]], target: middle.toArray() };
  }

  const home = () => (family < 0 ? overview : shotOfTree(family));

  relight();
  /** The size of the grove depends on the data, so the first call to `focus` frames it. */
  let framed = false;

  return {
    root,
    labels,
    pickables,
    focus(ids) {
      const known = ids?.map((id) => index.get(id)).filter((i) => i !== undefined) ?? [];
      const move = chosen !== null || !framed;
      framed = true;
      chosen = known.length ? known : null;
      relight();
      if (chosen) ctx.flyTo(shotOf(chosen), 2.4);
      else if (move) ctx.flyTo(home(), 2.4);
    },
    set(id, value) {
      if (id === 'family') {
        const next = families.findIndex((f) => f.id === value);
        if (next === family) return;
        family = next;
        relight();
        ctx.flyTo(home(), 2.6);
      } else if (id === 'ties') {
        kind = String(value);
        relight();
      } else if (id === 'year') {
        year = Number(value);
        regrow();
      }
    },
    hideGuesswork(hidden) {
      ghosting.aim(hidden ? 1 : 0, ctx.reducedMotion);
      ghost.value = ghosting.value;
      decor.visible = ghost.value < 1;
    },
    readout() {
      if (chosen?.length === 1) {
        const t = tradition(branches[chosen[0]!]!.id)!;
        const n = degree[chosen[0]!]!;
        return `${t.name}: ${t.when}. ${n === 1 ? 'One tie' : `${n} ties`} to others here.`;
      }
      const mine =
        family < 0 ? traditions : traditions.filter((t) => t.family === families[family]!.id);
      const { alive, gone } = census(mine, year);
      const when = year >= TODAY ? 'Today' : `Around ${yearName(year)}`;
      const faded = gone ? `, and ${gone} ${gone === 1 ? 'has' : 'have'} faded to embers` : '';
      const drawn = tieKinds.find((k) => k === kind);
      const cord = drawn
        ? tieDrawing[drawn]
        : kind === 'all'
          ? 'Cords: smooth for grew from, dashed for argues with, double for shared ground, beaded for reworks.'
          : '';
      return `${when}, ${alive} ${alive === 1 ? 'tradition is' : 'traditions are'} alight here${faded}. ${cord}`.trim();
    },
    update(dt, elapsed) {
      time.value = elapsed;
      if (growing.step(dt)) now.value = growing.value;
      if (ghosting.step(dt)) {
        ghost.value = ghosting.value;
        decor.visible = ghost.value < 1;
      }
      const rate = Math.min(1, dt * 3.5);
      levels.settle(rate);
      cords.settle(rate);
      ring.value.lerp(ringAim, rate);
      const lit = ground.material.uniforms.uLit!.value as Float32Array;
      trees.forEach((_, k) => (lit[k] = levels.now[count + k]!));
      // Keep the years at the right-hand edge of the hoops, wherever the visitor stands.
      yearLabels.forEach((l) => {
        l.anchor.position.x = ring.value.x + right.x * ring.value.z;
        l.anchor.position.z = ring.value.y + right.z * ring.value.z;
      });
      if (!chosen && family < 0) name();
    },
    dispose() {
      levels.texture.dispose();
      cords.texture.dispose();
    },
  };
}
