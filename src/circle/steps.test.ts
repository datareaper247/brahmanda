import { describe, expect, it } from 'vitest';
import { worlds } from '../worlds';
import { dwell } from './player';
import { steps } from './steps';

describe('the Great Circle', () => {
  it('uses real worlds and settings', () => {
    for (const step of steps) {
      const world = worlds.find((w) => w.id === step.world);
      expect(world, step.title).toBeDefined();
      for (const [id, value] of Object.entries(step.set ?? {})) {
        const control = world!.controls.find((c) => c.id === id);
        expect(control, `${step.title}: ${id}`).toBeDefined();
        if (control?.kind === 'choice')
          expect(control.options.map((o) => o.value)).toContain(value);
      }
    }
  });

  it('names a passage at every step but the last, which is ours', () => {
    for (const step of steps.slice(0, -1)) expect(step.passage?.url, step.title).toMatch(/^https:/);
    expect(steps.at(-1)!.passage).toBeUndefined();
  });

  it('closes: it ends in the world it began in, seen the same way', () => {
    expect(steps.at(-1)!.world).toBe(steps[0]!.world);
    expect(steps.at(-1)!.set).toEqual(steps[0]!.set);
  });

  it('gives every step time to be read', () => {
    for (const step of steps) {
      expect(dwell(step)).toBeGreaterThanOrEqual(8);
      expect(dwell(step)).toBeLessThan(20);
    }
  });
});
