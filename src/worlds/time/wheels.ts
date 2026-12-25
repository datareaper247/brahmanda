import type { Pattern } from '../shared/enamel';

export type Medal = 'lotus' | 'eye' | 'water' | 'halves' | 'seasons' | 'gods' | 'worlds';
export const medals: Medal[] = ['lotus', 'eye', 'water', 'halves', 'seasons', 'gods', 'worlds'];

export interface Look {
  medal: Medal;
  /** Petals on a lotus medallion. */
  petals?: number;
  ink: [string, string, string, string];
  /** Enamel band, one cell to a part, or to an even share of them. */
  band?: { pattern: Pattern; cells: number };
  /** Marks on the parchment strip, and how many go between the longest ones. */
  ruler?: [count: number, group: number];
  /** Teeth on the rim, for wheels with few enough parts to give each one its own. */
  teeth: number;
  grounds?: string[];
}

/** How each wheel is painted. The counts come from the text and everything else is ours. */
export const looks: Record<string, Look> = {
  nimesha: { medal: 'eye', ink: ['#4a0f1e', '#a8331f', '#7a1734', '#f2b632'], teeth: 0 },
  kashtha: {
    medal: 'lotus',
    petals: 15,
    ink: ['#0d4a5a', '#5fb8a6', '#0f6a50', '#f6d9c0'],
    band: { pattern: 'arches', cells: 15 },
    teeth: 15,
  },
  kala: {
    medal: 'lotus',
    petals: 30,
    ink: ['#7a1734', '#ef7f5e', '#a2361d', '#ffd98a'],
    band: { pattern: 'arches', cells: 30 },
    teeth: 30,
    grounds: ['#7a1734', '#a2361d', '#5a1236', '#8a2a1a', '#6a1a4a', '#94391a'],
  },
  muhurta: {
    medal: 'water',
    ink: ['#0a3850', '#2f8f9b', '#0f6f7a', '#f4ead2'],
    band: { pattern: 'arches', cells: 30 },
    teeth: 30,
    grounds: ['#0f5a7a', '#0f6a50', '#16418c', '#0f6f7a', '#1a3a6a', '#127060'],
  },
  day: {
    medal: 'halves',
    ink: ['#16418c', '#f2b632', '#7a1734', '#f4ead2'],
    band: { pattern: 'arches', cells: 30 },
    teeth: 30,
  },
  month: {
    medal: 'lotus',
    petals: 28,
    ink: ['#1a2560', '#9fb4e8', '#2c2a72', '#f4f0e6'],
    band: { pattern: 'tithis', cells: 30 },
    teeth: 30,
  },
  year: {
    medal: 'seasons',
    ink: ['#5a1c14', '#f2b632', '#a2361d', '#ffd98a'],
    band: { pattern: 'arches', cells: 12 },
    teeth: 12,
  },
  divine: {
    medal: 'gods',
    ink: ['#16418c', '#f2b632', '#7a1734', '#f4ead2'],
    band: { pattern: 'arches', cells: 36 },
    ruler: [360, 10],
    teeth: 36,
  },
  yugas: {
    medal: 'lotus',
    petals: 12,
    ink: ['#3a1450', '#e0a050', '#6a1a4a', '#ffd98a'],
    ruler: [120, 10],
    teeth: 12,
  },
  kalpa: {
    medal: 'lotus',
    petals: 14,
    ink: ['#8e2140', '#f6b9a0', '#b8402a', '#ffe0a0'],
    band: { pattern: 'arches', cells: 14 },
    ruler: [1000, 10],
    teeth: 14,
  },
  night: { medal: 'worlds', ink: ['#0a1a3a', '#f2b632', '#1c2a57', '#f4ead2'], teeth: 2 },
  'brahma-year': {
    medal: 'lotus',
    petals: 36,
    ink: ['#0f3a6a', '#6fa4d8', '#1c2a57', '#f2b632'],
    band: { pattern: 'lattice', cells: 36 },
    ruler: [360, 10],
    teeth: 36,
  },
  life: {
    medal: 'lotus',
    petals: 50,
    ink: ['#6a2a08', '#e09a28', '#a8361a', '#f0c060'],
    band: { pattern: 'arches', cells: 100 },
    teeth: 100,
  },
};
