import { describe, expect, it } from 'vitest';
import { arrange, describe as tell, KETAKI_FROM, parted, PER_YEAR, wrap, YEARS } from './model';

describe('the pillar', () => {
  it('has no end: any height wraps back into the window', () => {
    for (const y of [-1e6, -37, -20, 0, 19.9, 20, 4321.5, 1e6]) {
      const w = wrap(y, 40);
      expect(w).toBeGreaterThanOrEqual(-20);
      expect(w).toBeLessThan(20);
      expect(Math.abs((y - w) / 40 - Math.round((y - w) / 40))).toBeLessThan(1e-6);
    }
  });

  it('sends the gander up and the boar down, and they never stop drawing apart', () => {
    let before = arrange('linga', 'both', 0);
    for (let years = 100; years <= YEARS; years += 100) {
      const now = arrange('linga', 'both', years);
      expect(now.gander.y).toBeGreaterThan(before.gander.y);
      expect(now.boar.y).toBeLessThan(before.boar.y);
      before = now;
    }
    expect(parted(YEARS)).toBeLessThan(1);
  });

  it('follows one seeker at a time, the whole thousand years', () => {
    expect(arrange('linga', 'brahma', YEARS).travel).toBeCloseTo(YEARS * PER_YEAR);
    expect(arrange('linga', 'vishnu', YEARS).travel).toBeCloseTo(-YEARS * PER_YEAR);
    expect(arrange('linga', 'brahma', 500).boar.shown).toBe(0);
    expect(arrange('linga', 'vishnu', 500).gander.shown).toBe(0);
    expect(arrange('linga', 'vishnu', 500).earth).toBe(1);
  });

  it('keeps the ketaki to the Śiva Purāṇa', () => {
    expect(arrange('linga', 'brahma', YEARS).ketaki).toBe(false);
    expect(arrange('shiva', 'brahma', KETAKI_FROM).ketaki).toBe(true);
    expect(arrange('shiva', 'vishnu', YEARS).ketaki).toBe(false);
    expect(tell('linga', 'brahma', 900)).not.toMatch(/ketaki/);
    expect(tell('shiva', 'brahma', 900)).toMatch(/ketaki/);
  });

  it('counts years only where a text does', () => {
    expect(tell('linga', 'both', 400)).toMatch(/Year 400/);
    expect(tell('shiva', 'both', 400)).toMatch(/does not count/);
    expect(tell('shiva', 'both', 400)).not.toMatch(/400/);
  });
});
