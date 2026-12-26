import { describe, expect, it } from 'vitest';
import { families, traditions } from '../../traditions';
import { branchAt, census, clearView, CROWN, hang, heightOf, plant, ROOM } from './model';

const made = Array.from({ length: 88 }, (_, i) => ({
  id: `t${i}`,
  family: families[(i * i) % 7 === 3 ? 7 : i % 7]!.id,
  from: -1400 + ((i * 577) % 3300),
  until: i % 4 === 0 ? -1400 + ((i * 577) % 3300) + 120 : undefined,
  within: i > 20 && i % 5 === 0 ? `t${i - 14}` : undefined,
}));

describe.each([
  ['a made-up grove', made],
  ['the real one', traditions],
  ['an empty one', []],
])('%s', (_, list) => {
  const grove = plant(families, list);
  const { branches, trees } = grove;

  it('gives every tradition one branch, on the tree of its own family', () => {
    expect(branches.map((b) => b.id)).toEqual(list.map((t) => t.id));
    expect(trees.flatMap((t) => t.members).sort((a, b) => a - b)).toEqual(list.map((_, i) => i));
    branches.forEach((b, i) => expect(families[b.tree]!.id).toBe(list[i]!.family));
  });

  it('keeps crowns apart, and every branch within its crown', () => {
    trees.forEach((a, i) =>
      trees.slice(i + 1).forEach((b) => {
        expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(a.radius + b.radius);
      }),
    );
    branches.forEach((b, i) => {
      const [x, , z] = branchAt(grove, i, CROWN);
      const t = trees[b.tree]!;
      expect(Math.hypot(x - t.x, z - t.z)).toBeLessThan(t.radius);
    });
  });

  it('leaves room to point at each branch, all the way up', () => {
    for (const t of trees)
      t.members.forEach((a, k) =>
        t.members.slice(k + 1).forEach((b) => {
          for (const y of [heightOf(0), CROWN]) {
            const [p, q] = [branchAt(grove, a, y), branchAt(grove, b, y)];
            expect(Math.hypot(p[0] - q[0], p[2] - q[2])).toBeGreaterThan(ROOM * 0.55);
          }
        }),
      );
  });

  it('sets heights in order of time', () => {
    const order = list.map((_, i) => i).sort((a, b) => list[a]!.from - list[b]!.from);
    order.slice(1).forEach((i, k) => {
      expect(branches[i]!.low).toBeGreaterThanOrEqual(branches[order[k]!]!.low);
    });
    for (const b of branches) {
      expect(b.high).toBeGreaterThan(b.low);
      if (b.living) expect(b.high).toBe(CROWN);
    }
  });

  it('comes out the same every time', () => {
    expect(plant(families, list)).toEqual(grove);
  });
});

it('hangs a tie no earlier than both its ends', () => {
  const grove = plant(families, made);
  const { from, to, since } = hang(grove, 3, 4);
  expect(since).toBe(Math.max(grove.branches[3]!.low, grove.branches[4]!.low));
  expect(Math.max(from[1], to[1])).toBeLessThanOrEqual(since);
});

it('counts the living and the gone', () => {
  const two = [
    { id: 'a', family: 'other' as const, from: -500, until: 1300 },
    { id: 'b', family: 'jaina' as const, from: 400 },
  ];
  expect(census(two, -600)).toEqual({ alive: 0, gone: 0 });
  expect(census(two, 1000)).toEqual({ alive: 2, gone: 0 });
  expect(census(two, 2025)).toEqual({ alive: 1, gone: 1 });
});

it('finds a place to stand where no trunk is in the way', () => {
  const grove = plant(families, made);
  made.forEach((_, i) => {
    const [x, , z] = branchAt(grove, i, grove.branches[i]!.low);
    const [ex, ez] = clearView(grove, [[x, z]], [x, z], 14);
    expect(Math.hypot(ex - x, ez - z)).toBeCloseTo(14);
    for (const t of grove.trees) {
      const s = ((t.x - ex) * (x - ex) + (t.z - ez) * (z - ez)) / 14 ** 2;
      if (s <= 0 || s >= 1) continue;
      const aside = Math.hypot(t.x - ex - (x - ex) * s, t.z - ez - (z - ez) * s);
      expect(aside).toBeGreaterThan(0.45);
    }
  });
});
