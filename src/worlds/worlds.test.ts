import { describe, expect, it } from 'vitest';
import { stops } from '../journey/stops';
import { worldGroups, worlds } from '.';

describe.each(worlds.map((w) => [w.id, w] as const))('%s', (_, world) => {
  const ids = world.sources.map((s) => s.id);

  it('cites a listed source for everything it says is in a text', () => {
    for (const claim of world.claims) {
      if (claim.evidence === 'text') expect(claim.sources?.length, claim.text).toBeGreaterThan(0);
      for (const id of claim.sources ?? []) expect(ids).toContain(id);
    }
  });

  it('uses every source it lists', () => {
    const cited = new Set(world.claims.flatMap((c) => c.sources ?? []));
    expect([...cited].sort()).toEqual([...ids].sort());
  });

  it('says what was guessed', () => {
    expect(world.claims.some((c) => c.evidence === 'choice')).toBe(true);
  });

  it('links over https', () => {
    for (const s of world.sources) expect(s.url).toMatch(/^https:\/\//);
  });
});

it('gives journey stops valid worlds and settings', () => {
  for (const stop of stops) {
    const world = worlds.find((w) => w.id === stop.world);
    expect(world, stop.title).toBeDefined();
    for (const [id, value] of Object.entries(stop.set ?? {})) {
      const control = world!.controls.find((c) => c.id === id);
      expect(control, `${stop.title}: ${id}`).toBeDefined();
      if (control?.kind === 'choice') expect(control.options.map((o) => o.value)).toContain(value);
      if (control?.kind === 'range') {
        expect(value).toBeGreaterThanOrEqual(control.min);
        expect(value).toBeLessThanOrEqual(control.max);
      }
    }
  }
});

it('lists every world once in the menu, but for the net, which is in the bar', () => {
  const listed = [...worldGroups.flatMap((g) => g.worlds.map((w) => w.id)), 'net'];
  expect(listed.sort()).toEqual(worlds.map((w) => w.id).sort());
});
