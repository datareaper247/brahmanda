import { describe, expect, it } from 'vitest';
import { dateOf, dayOf, FIRST_DAY, LAST_DAY } from './dates';
import { drift, earthAt, marsAt, oppositionAfter, sight, stations } from './model';

const DAY = 86_400_000;
const daysApart = (a: Date, iso: string) => Math.abs(a.getTime() - Date.parse(iso)) / DAY;

describe('Mars', () => {
  it('turns retrograde on 10 January 2027 and direct on 1 April', () => {
    const found = stations(dateOf(FIRST_DAY), dateOf(LAST_DAY));
    expect(found.map((s) => s.begins)).toEqual(['retrograde', 'direct']);
    expect(daysApart(found[0]!.date, '2027-01-10T12:00Z')).toBeLessThan(0.75);
    expect(daysApart(found[1]!.date, '2027-04-01T12:00Z')).toBeLessThan(0.75);
  });

  it('has the opposition of 19 February 2027 between its stations', () => {
    const opposition = oppositionAfter(new Date(Date.UTC(2027, 0, 1)));
    expect(daysApart(opposition, '2027-02-19T15:45Z')).toBeLessThan(0.05);
    expect(Math.abs(dayOf(opposition))).toBeLessThan(1);
    expect(drift(opposition)).toBeLessThan(-0.3);
  });

  it('stands on one line with the Sun and Earth at opposition', () => {
    const date = oppositionAfter(new Date(Date.UTC(2027, 0, 1)));
    const [ex, ey] = earthAt(date);
    const [mx, my] = marsAt(date);
    expect(Math.atan2(ey, ex)).toBeCloseTo(Math.atan2(my, mx), 3);
  });

  it('returns to opposition after about 780 days', () => {
    let last = oppositionAfter(new Date(Date.UTC(2020, 0, 1)));
    for (let i = 0; i < 7; i++) {
      const next = oppositionAfter(new Date(last.getTime() + 30 * DAY));
      const gap = (next.getTime() - last.getTime()) / DAY;
      expect(gap).toBeGreaterThan(760);
      expect(gap).toBeLessThan(815);
      last = next;
    }
  });

  it('stays between its nearest and farthest distances from the Sun', () => {
    for (let d = 0; d < 687; d += 20) {
      const r = Math.hypot(...marsAt(dateOf(d)));
      expect(r).toBeGreaterThan(1.381);
      expect(r).toBeLessThan(1.667);
    }
  });

  it('is seen along the line from Earth to Mars', () => {
    const date = dateOf(30);
    const [ex, ey] = earthAt(date);
    const [mx, my] = marsAt(date);
    const direct = (Math.atan2(my - ey, mx - ex) * 180) / Math.PI;
    expect(sight(date).longitude).toBeCloseTo((direct + 360) % 360, 1);
  });
});
