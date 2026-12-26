import type { Family, Tie, Tradition } from '../../traditions/types';
import { clamp } from '../../stage/tween';

export const FIRST = -1500;
export const TODAY = 2025;
/** Height of the earliest and of the present year. */
export const FLOOR = 1.2;
export const CROWN = 16.5;

/** The least room between two branches of one tree, and between two crowns. */
export const ROOM = 0.86;
const AISLE = 0.9;
/** Branches lean out a little on the way up. */
export const FLARE = 0.14;
const TURN = Math.PI * (3 - Math.sqrt(5));

export const heightOf = (year: number) =>
  FLOOR + ((clamp(year, FIRST, TODAY) - FIRST) / (TODAY - FIRST)) * (CROWN - FLOOR);

export function yearName(year: number) {
  if (year >= TODAY) return 'today';
  if (year < 0) return `${-year} BCE`;
  return `${Math.max(1, year)} CE`;
}

export interface Tree {
  x: number;
  z: number;
  /** Reach of the crown at its widest. */
  radius: number;
  /** Direction from the middle of the grove. */
  angle: number;
  members: number[];
}

export interface Branch {
  id: string;
  tree: number;
  /** Where it stands, measured from the trunk. */
  dx: number;
  dz: number;
  /** Heights at which its light begins and ends. */
  low: number;
  high: number;
  living: boolean;
  /** Index of the branch it leaves from, or -1 for the trunk. */
  parent: number;
}

export interface Grove {
  trees: Tree[];
  branches: Branch[];
  /** Distance from the middle to the far side of the outermost crown. */
  reach: number;
}

type Placed = Pick<Tradition, 'id' | 'family' | 'from' | 'until' | 'within'>;

/** One tree to a family, set in a ring; one branch to a tradition, the older nearer the trunk. */
export function plant(families: Pick<Family, 'id'>[], traditions: Placed[]): Grove {
  const index = new Map(traditions.map((t, i) => [t.id, i]));
  const branches: Branch[] = traditions.map((t) => {
    const parent = t.within === undefined ? undefined : index.get(t.within);
    return {
      id: t.id,
      tree: families.findIndex((f) => f.id === t.family),
      dx: 0,
      dz: 0,
      low: heightOf(t.from),
      high: heightOf(t.until ?? TODAY),
      living: t.until === undefined,
      // A branch can only leave from a limb of its own tree.
      parent: parent !== undefined && traditions[parent]!.family === t.family ? parent : -1,
    };
  });

  const trees = families.map((f, k): Tree => {
    const members = traditions
      .flatMap((t, i) => (t.family === f.id ? [i] : []))
      .sort(
        (a, b) =>
          branches[a]!.low - branches[b]!.low || (branches[a]!.id < branches[b]!.id ? -1 : 1),
      );
    spread(members, branches, k);
    const widest = Math.max(1, ...members.map((i) => Math.hypot(branches[i]!.dx, branches[i]!.dz)));
    return { x: 0, z: 0, radius: widest * (1 + FLARE) + 0.75, angle: 0, members };
  });
  const reach = ring(trees);
  return { trees, branches, reach };
}

/** Give each branch the free place that suits it best: near its parent, or in the widest gap. */
function spread(members: number[], branches: Branch[], tree: number) {
  const placed: Branch[] = [];
  members.forEach((i, rank) => {
    const b = branches[i]!;
    const wanted = 0.55 + 0.6 * Math.sqrt(rank);
    const parent =
      b.parent >= 0 && placed.includes(branches[b.parent]!) ? branches[b.parent]! : null;
    const lean = rank * TURN + tree * 1.3;
    let best = Infinity;
    for (let r = 0.55; r < 7 && (best === Infinity || r < wanted + 1.3); r += 0.15) {
      for (let step = 0; step < 48; step++) {
        const a = lean + (step / 48) * Math.PI * 2;
        const x = Math.cos(a) * r;
        const z = Math.sin(a) * r;
        if (placed.some((p) => Math.hypot(p.dx - x, p.dz - z) < ROOM)) continue;
        const off = Math.min(step, 48 - step) / 24;
        const cost =
          Math.abs(r - wanted) * 1.5 +
          (parent ? Math.hypot(parent.dx - x, parent.dz - z) * 1.2 : off * 0.8);
        if (cost >= best) continue;
        best = cost;
        b.dx = x;
        b.dz = z;
      }
    }
    placed.push(b);
  });
}

/** Stand the trees in the smallest ring in which no two crowns touch. */
function ring(trees: Tree[]) {
  const span = (a: Tree, b: Tree, radius: number) =>
    2 * Math.asin(Math.min(1, (a.radius + b.radius + AISLE) / (2 * radius)));
  const around = (radius: number) =>
    trees.reduce((sum, t, i) => sum + span(t, trees[(i + 1) % trees.length]!, radius), 0);
  let radius = Math.max(...trees.map((t) => t.radius)) + 1.5;
  while (around(radius) > Math.PI * 2) radius += 0.05;
  const slack = (Math.PI * 2 - around(radius)) / trees.length;
  const turns: number[] = [];
  let sum = 0;
  trees.forEach((t, i) => {
    turns.push(sum);
    sum += span(t, trees[(i + 1) % trees.length]!, radius) + slack;
  });
  // Turn the ring until no tree hides another from where the visitor comes in.
  let start = 0;
  let clearest = -Infinity;
  for (let step = 0; step < 180; step++) {
    const tried = (step / 180) * Math.PI * 2;
    let gap = Infinity;
    turns.forEach((a, i) =>
      turns.slice(i + 1).forEach((b, k) => {
        const room = trees[i]!.radius + trees[i + 1 + k]!.radius;
        gap = Math.min(gap, Math.abs(Math.cos(a + tried) - Math.cos(b + tried)) / room);
      }),
    );
    if (gap <= clearest + 1e-9) continue;
    clearest = gap;
    start = tried;
  }
  trees.forEach((t, i) => {
    t.angle = start + turns[i]!;
    t.x = Math.cos(t.angle) * radius;
    t.z = Math.sin(t.angle) * radius;
  });
  return Math.max(...trees.map((t) => radius + t.radius));
}

export type Point = [x: number, y: number, z: number];

const sway = (y: number, seed: number) => 0.08 * Math.sin(y * 1.1 + seed);

/** Trees don't stand straight. A whole tree bends together, so its branches keep their distance. */
export const bend = (y: number, tree: number): [x: number, z: number] => [
  0.3 * (Math.sin(y * 0.36 + tree * 2.1) - Math.sin(tree * 2.1)),
  0.3 * (Math.sin(y * 0.31 + tree * 1.3) - Math.sin(tree * 1.3)),
];

/** Where a branch is at a given height. The leaf shader repeats this sum. */
export function branchAt(grove: Grove, i: number, y: number): Point {
  const b = grove.branches[i]!;
  const t = grove.trees[b.tree]!;
  const k = 1 + (FLARE * (y - b.low)) / (CROWN - FLOOR);
  const [x, z] = bend(y, b.tree);
  return [
    t.x + x + b.dx * k + sway(y, i) - sway(b.low, i),
    y,
    t.z + z + b.dz * k + sway(y, i + 2) - sway(b.low, i + 2),
  ];
}

export interface Root {
  from: Point;
  to: Point;
  /** Height the grove must reach before the tie can exist: both sides have begun. */
  since: number;
}

/** A tie hangs from the younger tradition's beginning to the older one's line just below it. */
export function hang(grove: Grove, from: number, to: number): Root {
  const a = grove.branches[from]!;
  const b = grove.branches[to]!;
  const since = Math.max(a.low, b.low);
  const reach = (i: number) => {
    const { low, high } = grove.branches[i]!;
    return branchAt(grove, i, low === since ? low : clamp(since - 0.7, low, high));
  };
  return { from: reach(from), to: reach(to), since };
}

export const tieKinds: Tie['type'][] = ['grew-from', 'argues-with', 'shares', 'reworks'];

/** How many are alive, and how many have gone, at a given year. */
export function census(traditions: Placed[], year: number) {
  const begun = traditions.filter((t) => t.from <= year);
  const gone = begun.filter((t) => t.until !== undefined && t.until <= year).length;
  return { alive: begun.length - gone, gone };
}

type Flat = [x: number, z: number];

/**
 * Where to stand, on a circle about `middle`, to see these points apart from each other and
 * with as few trunks as possible between.
 */
export function clearView(grove: Grove, points: Flat[], middle: Flat, away: number): Flat {
  let best = Infinity;
  let place: Flat = [middle[0], middle[1] + away];
  for (let step = 0; step < 72; step++) {
    const a = Math.PI / 2 + (step / 72) * Math.PI * 2;
    const x = middle[0] + Math.cos(a) * away;
    const z = middle[1] + Math.sin(a) * away;
    let cost = 0.15 * (1 - Math.sin(a));
    const across = points.map(([px, pz]) => -(px - x) * Math.sin(a) + (pz - z) * Math.cos(a));
    across.forEach((p, i) => {
      for (const q of across.slice(i + 1)) cost += 2.5 * Math.exp(-Math.abs(p - q) / 1.5);
    });
    for (const t of grove.trees) {
      cost += 3 * clamp(1.6 - Math.hypot(t.x - x, t.z - z) / t.radius);
      for (const [px, pz] of points) {
        const [dx, dz] = [px - x, pz - z];
        const s = clamp(((t.x - x) * dx + (t.z - z) * dz) / (dx * dx + dz * dz));
        if (s < 1)
          cost += 2 * Math.exp(-((Math.hypot(t.x - x - dx * s, t.z - z - dz * s) / 0.8) ** 2));
      }
    }
    if (cost >= best) continue;
    best = cost;
    place = [x, z];
  }
  return place;
}
