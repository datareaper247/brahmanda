import { describe, expect, it } from 'vitest';
import { byId, CLOTH_RADIUS, FLOWER_Y, LAST_STAGE, petals, role, stem, tattvas } from './model';

const count = (test: (t: (typeof tattvas)[number]) => boolean) => tattvas.filter(test).length;

describe('the tattvas', () => {
  it('are twenty-five, with unique ids and an unbroken order', () => {
    expect(tattvas).toHaveLength(25);
    expect(new Set(tattvas.map((t) => t.id)).size).toBe(25);
    expect(tattvas.map((t) => t.order)).toEqual(Array.from({ length: 25 }, (_, i) => i + 1));
  });

  it('leave only prakṛti and puruṣa without a parent', () => {
    expect(tattvas.filter((t) => t.parent === null).map((t) => t.id)).toEqual([
      'prakriti',
      'purusha',
    ]);
  });

  it('unfold parents before children, and all the way back to prakṛti', () => {
    for (const t of tattvas.filter((x) => x.parent)) {
      expect(byId(t.parent!).order).toBeLessThan(t.order);
      let root = t;
      while (root.parent) root = byId(root.parent);
      expect(root.id).toBe('prakriti');
    }
  });

  it('give sixteen from ahaṃkāra, and five elements from five of those (kārikā 22)', () => {
    const sixteen = tattvas.filter((t) => t.parent === 'ahamkara');
    expect(sixteen).toHaveLength(16);
    const elements = tattvas.filter((t) => t.group === 'gross');
    expect(elements).toHaveLength(5);
    const parents = new Set(elements.map((t) => t.parent));
    expect(parents.size).toBe(5);
    for (const id of parents) expect(sixteen.map((t) => t.id)).toContain(id);
  });

  it('split the sixteen into eleven and five (kārikā 24)', () => {
    expect(count((t) => ['sense', 'mind', 'action'].includes(t.group))).toBe(11);
    expect(count((t) => t.group === 'subtle')).toBe(5);
  });

  it('sort as one source, seven of both kinds, sixteen products and one neither (kārikā 3)', () => {
    expect(count((t) => role(t) === 'source')).toBe(1);
    expect(count((t) => role(t) === 'both')).toBe(7);
    expect(count((t) => role(t) === 'product')).toBe(16);
    expect(tattvas.filter((t) => role(t) === 'neither').map((t) => t.id)).toEqual(['purusha']);
  });
});

describe('the drawing', () => {
  it('has a petal for each of the last twenty-one stages', () => {
    const orders = petals().map((p) => p.tattva.order);
    expect([...orders].sort((a, b) => a - b)).toEqual(
      Array.from({ length: 21 }, (_, i) => i + LAST_STAGE - 20),
    );
  });

  it('grows each gross element out of its own subtle one', () => {
    const all = petals();
    for (const p of all.filter((x) => x.tattva.group === 'gross')) {
      const parent = all.find((x) => x.tattva.id === p.tattva.parent)!;
      expect(p.angle).toBe(parent.angle);
      expect(p.from).toBeLessThan(parent.to);
      expect(p.to).toBeGreaterThan(parent.to);
    }
  });

  it('stands mind midway between the senses and the capacities of action', () => {
    expect(petals().find((p) => p.tattva.id === 'manas')!.angle).toBe(0);
  });

  it('runs the stem from the rim of the cloth to the flower without a break', () => {
    expect(stem(0)[0]).toBe(CLOTH_RADIUS);
    expect(stem(3)[1]).toBe(FLOWER_Y);
    for (const s of [1, 2]) {
      expect(stem(s + 1e-6)[0]).toBeCloseTo(stem(s)[0], 3);
      expect(stem(s + 1e-6)[1]).toBeCloseTo(stem(s)[1], 3);
    }
  });
});
