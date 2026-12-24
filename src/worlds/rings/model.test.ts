import { describe, expect, it } from 'vitest';
import { bands, DISPLAY_RADIUS, displayRadii, oceanOrder, OUTER_RADIUS } from './model';

describe('ring continents', () => {
  const b = bands('bhagavata');

  it('doubles each continent, and gives each ocean the breadth of its land', () => {
    const lands = b.filter((x) => x.kind === 'land');
    const oceans = b.filter((x) => x.kind === 'ocean');
    lands.slice(1).forEach((land, i) => expect(land.breadth).toBe(lands[i]!.breadth * 2));
    oceans.forEach((ocean, i) => expect(ocean.breadth).toBe(lands[i]!.breadth));
  });

  it('leaves no gaps', () => {
    b.slice(1).forEach((band, i) => expect(band.inner).toBe(b[i]!.outer));
  });

  it('adds up to 25,350,000 yojanas from centre to edge', () => {
    // 50k + 100k + 2 x (200k + 400k + ... + 6,400k)
    expect(OUTER_RADIUS).toBe(25_350_000);
  });

  it('changes only the fifth and sixth oceans between the two texts', () => {
    const changed = oceanOrder.bhagavata
      .map((x, i) => (x === oceanOrder.vishnu[i] ? -1 : i))
      .filter((i) => i >= 0);
    expect(changed).toEqual([4, 5]);
    expect([...oceanOrder.bhagavata].sort()).toEqual([...oceanOrder.vishnu].sort());
  });

  it.each(['even', 'doubling'] as const)('fills the same disc at %s scale', (scale) => {
    expect(displayRadii(0, scale)[0]).toBe(0);
    expect(displayRadii(13, scale)[1]).toBeCloseTo(DISPLAY_RADIUS);
    for (let i = 1; i < 14; i++)
      expect(displayRadii(i, scale)[0]).toBeCloseTo(displayRadii(i - 1, scale)[1]);
  });
});
