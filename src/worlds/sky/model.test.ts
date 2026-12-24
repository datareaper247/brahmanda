import { describe, expect, it } from 'vitest';
import {
  ayanamsha,
  division,
  momentAt,
  NAKSHATRA,
  nakshatras,
  RASHI,
  rashis,
  reckon,
  TITHI,
} from './model';

const at = (iso: string) => momentAt(new Date(iso));
const fromNew = (elongation: number) => Math.min(elongation, 360 - elongation);

describe('the Moon’s calendar', () => {
  it('divides the circle evenly', () => {
    expect(nakshatras).toHaveLength(360 / NAKSHATRA);
    expect(rashis).toHaveLength(360 / RASHI);
    expect(new Set(nakshatras).size).toBe(27);
    expect(360 / TITHI).toBe(30);
  });

  it('puts Sun and Moon together at the eclipse of 8 April 2024', () => {
    expect(fromNew(at('2024-04-08T18:21:00Z').elongation)).toBeLessThan(0.05);
  });

  it('puts them opposite at the lunar eclipse of 14 March 2025', () => {
    expect(at('2025-03-14T06:55:00Z').elongation).toBeCloseTo(180, 1);
  });

  it('has the Sun at zero at the March equinox', () => {
    expect(fromNew(at('2024-03-20T03:06:00Z').sun)).toBeLessThan(0.01);
  });

  it('keeps the Moon within its 5.3° tilt', () => {
    for (let d = 0; d < 60; d++) {
      const { moonLatitude } = momentAt(new Date(Date.UTC(2026, 0, 1 + d)));
      expect(Math.abs(moonLatitude)).toBeLessThan(5.35);
    }
  });

  it('turns the tithi every twelve degrees', () => {
    expect(reckon(0)).toMatchObject({ tithi: 1, day: 1, paksha: 'śukla', lit: 0 });
    expect(reckon(11.999).tithi).toBe(1);
    expect(reckon(12).tithi).toBe(2);
    expect(reckon(179.99)).toMatchObject({ tithi: 15, day: 15, paksha: 'śukla' });
    expect(reckon(180)).toMatchObject({ tithi: 16, day: 1, paksha: 'kṛṣṇa', lit: 1 });
    expect(reckon(359.99)).toMatchObject({ tithi: 30, day: 15 });
  });

  it('meets every tithi in order over one lunar month', () => {
    const start = Date.parse('2024-04-08T18:30:00Z');
    const seen = Array.from(
      { length: 29 * 24 },
      (_, h) => reckon(momentAt(new Date(start + h * 3_600_000)).elongation).tithi,
    );
    expect([...new Set(seen)]).toEqual(Array.from({ length: 30 }, (_, i) => i + 1));
  });

  it('counts divisions from the chosen zero', () => {
    expect(division(13.3, NAKSHATRA)).toBe(0);
    expect(division(13.34, NAKSHATRA)).toBe(1);
    expect(division(5, RASHI, 24)).toBe(11);
  });

  it('drifts the starry zero by a degree in about 72 years', () => {
    const start = ayanamsha(new Date(Date.UTC(2000, 0, 1, 12)));
    const later = ayanamsha(new Date(Date.UTC(2071, 7, 1)));
    expect(start).toBeCloseTo(23.853, 6);
    expect(later - start).toBeCloseTo(1, 2);
  });

  it('has reached 24.2° by 2026', () => {
    expect(ayanamsha(new Date(Date.UTC(2026, 6, 1)))).toBeCloseTo(24.2, 1);
  });
});
