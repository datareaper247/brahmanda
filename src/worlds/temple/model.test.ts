import { describe, expect, it } from 'vitest';
import { cellOf, cubits, devas, measures, sanctumSquares, stageName } from './model';

describe('proportions of Bṛhat Saṃhitā 56', () => {
  const m = measures(16);
  it('makes the height twice the breadth and the kaṭi a third of the height', () => {
    expect(m.height).toBe(32);
    expect(m.kati).toBeCloseTo(32 / 3);
    expect(m.above).toBeCloseTo(2 * m.kati);
  });
  it('halves the breadth for the sanctum, leaving a quarter on each side', () => {
    expect(m.sanctum).toBe(8);
    expect(m.wall).toBe(4);
  });
  it('sizes the door from the sanctum', () => {
    expect([m.doorWidth, m.doorHeight, m.frame, m.frameThickness]).toEqual([2, 4, 1, 0.5]);
  });
  it('sizes the image and pedestal from the door', () => {
    expect(m.figure).toBe(3.5);
    expect(m.image).toBeCloseTo(2 * m.pedestal);
    expect(m.image + m.pedestal).toBeCloseTo(m.figure);
  });
  it('says lengths plainly', () => {
    expect(cubits(m.kati)).toBe('10⅔');
    expect(cubits(3.5)).toBe('3½');
    expect(cubits(m.pedestal)).toBe('1⅙');
    expect(cubits(16)).toBe('16');
  });
});

describe('the 81 squares of Bṛhat Saṃhitā 53', () => {
  it('has thirty-two devas outside and thirteen within', () => {
    expect(devas.filter((d) => d.place === 'outer')).toHaveLength(32);
    expect(devas.filter((d) => d.place !== 'outer')).toHaveLength(13);
  });
  it('gives no square twice, and puts the outer ones on the edge', () => {
    const all = devas.flatMap((d) => d.squares);
    expect(new Set(all).size).toBe(all.length);
    for (const d of devas)
      for (const s of d.squares) {
        const { column, row } = cellOf(s);
        const edge = column === 0 || column === 8 || row === 0 || row === 8;
        expect(edge).toBe(d.place === 'outer');
      }
  });
  it('puts Brahmā in the middle nine, Agni north-east and the Pitṛs south-west', () => {
    for (const s of devas[0]!.squares) {
      const { column, row } = cellOf(s);
      expect(column >= 3 && column <= 5 && row >= 3 && row <= 5).toBe(true);
    }
    expect(cellOf(1)).toEqual({ column: 0, row: 0 });
    expect(cellOf(81)).toEqual({ column: 8, row: 8 });
    expect(devas.find((d) => d.name === 'Aryaman')!.squares).toEqual([23]);
    expect(cellOf(23)).toEqual({ column: 2, row: 4 });
  });
  it('lays the sanctum on whole squares only in the 64 plan', () => {
    expect(sanctumSquares(64)).toBe(4);
    expect(sanctumSquares(81)).toBe(4.5);
  });
});

it('names the build stages', () => {
  expect([0, 1.5, 4].map(stageName)).toEqual(['The site', 'The plan', 'Finished']);
});
