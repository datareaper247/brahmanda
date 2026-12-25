/** Human years in one year of the gods, and nights and days in one human year. */
export const GODS = 360;
export const DAYS = 360;

export interface Unit {
  id: string;
  name: string;
  phrase: string;
  /** How many of the unit before it make one of these. The blink has none. */
  holds: number;
  /** The unit before it, in the plural. */
  parts: string;
}

/** Viṣṇu Purāṇa 1.3.8–26, from the blink to the life of Brahmā. */
export const units: Unit[] = [
  { id: 'nimesha', name: 'Nimeṣa', phrase: 'a blink', holds: 1, parts: '' },
  { id: 'kashtha', name: 'Kāṣṭhā', phrase: 'a kāṣṭhā', holds: 15, parts: 'blinks' },
  { id: 'kala', name: 'Kalā', phrase: 'a kalā', holds: 30, parts: 'kāṣṭhās' },
  { id: 'muhurta', name: 'Muhūrta', phrase: 'a muhūrta', holds: 30, parts: 'kalās' },
  { id: 'day', name: 'Day and night', phrase: 'a day and night', holds: 30, parts: 'muhūrtas' },
  { id: 'month', name: 'Month', phrase: 'a month', holds: 30, parts: 'days' },
  { id: 'year', name: 'Year', phrase: 'a year', holds: 12, parts: 'months' },
  {
    id: 'divine',
    name: 'Year of the gods',
    phrase: 'a year of the gods',
    holds: GODS,
    parts: 'years',
  },
  {
    id: 'yugas',
    name: 'Four yugas',
    phrase: 'a round of four yugas',
    holds: 12_000,
    parts: 'years of the gods',
  },
  {
    id: 'kalpa',
    name: 'Day of Brahmā',
    phrase: 'a day of Brahmā',
    holds: 1000,
    parts: 'rounds of four yugas',
  },
  {
    id: 'night',
    name: 'Brahmā’s day and night',
    phrase: 'a day and night of Brahmā',
    holds: 2,
    parts: 'halves of equal length',
  },
  {
    id: 'brahma-year',
    name: 'Year of Brahmā',
    phrase: 'a year of Brahmā',
    holds: DAYS,
    parts: 'of his days and nights',
  },
  {
    id: 'life',
    name: 'Life of Brahmā',
    phrase: 'the life of Brahmā',
    holds: 100,
    parts: 'of his years',
  },
];

export const LAST = units.length - 1;
export const levelOf = (id: string) => units.findIndex((u) => u.id === id);

/** Length of each unit in blinks. The largest runs to 23 digits, past what a double holds exactly. */
export const blinks: bigint[] = units.reduce<bigint[]>(
  (all, unit, i) => [...all, BigInt(unit.holds) * (all[i - 1] ?? 1n)],
  [],
);

export const BLINKS_IN_DAY = blinks[levelOf('day')]!;
export const YEAR = blinks[levelOf('year')]!;

/** A blink against a modern clock, taking the day and night as 24 hours. */
export const BLINK_SECONDS = 86_400 / Number(BLINKS_IN_DAY);

/** The four yugas: thousands of divine years, each with a dawn and a dusk of a tenth. */
export const yugas = [
  { name: 'Kṛta', thousands: 4 },
  { name: 'Tretā', thousands: 3 },
  { name: 'Dvāpara', thousands: 2 },
  { name: 'Kali', thousands: 1 },
].map(({ name, thousands }) => {
  const twilight = thousands * 100;
  const divine = thousands * 1000 + 2 * twilight;
  return { name, thousands, twilight, divine, human: divine * GODS };
});

export const CATURYUGA = yugas.reduce((sum, y) => sum + y.human, 0);
export const KALPA = CATURYUGA * 1000;

/** Fourteen Manus share a day of Brahmā. 71 rounds each leaves a remainder of six. */
export const MANUS = 14;
export const ROUNDS_PER_MANU = 71;

/** Sūrya Siddhānta 1.18–19 fills the remainder with fifteen junctions as long as a Kṛta. */
export const JUNCTIONS = 15;

/** Start and end of each yuga as a share of the whole round. */
export function yugaSpans() {
  let from = 0;
  return yugas.map(({ divine }) => {
    const span = { from, to: from + divine / 12_000 };
    from = span.to;
    return span;
  });
}

const words: [number, string][] = [
  [1e12, 'trillion'],
  [1e9, 'billion'],
  [1e6, 'million'],
];

const plain = (n: number) => n.toLocaleString('en', { maximumFractionDigits: 2 });

/** 311,040,000,000,000 as “311.04 trillion”. */
export function inWords(n: number) {
  const found = words.find(([size]) => n >= size);
  return found ? `${plain(n / found[0])} ${found[1]}` : plain(n);
}

/** What a unit comes to on a modern clock below a day, and in the text’s own years above it. */
export function length(level: number) {
  const n = blinks[level]!;
  if (n < BLINKS_IN_DAY) {
    const seconds = Number(n) * BLINK_SECONDS;
    return seconds >= 60 ? `${plain(seconds / 60)} minutes` : `${plain(seconds)} seconds`;
  }
  if (n < YEAR) return n === BLINKS_IN_DAY ? '24 hours' : `${n / BLINKS_IN_DAY} days`;
  const years = Number(n / YEAR);
  return years === 1 ? `${DAYS} days` : `${inWords(years)} years`;
}

/** Natural log of a unit’s length, read between units as the glide passes from one to the next. */
export function logLength(at: number) {
  const low = Math.min(LAST - 1, Math.max(0, Math.floor(at)));
  const [a, b] = [Math.log(Number(blinks[low]!)), Math.log(Number(blinks[low + 1]!))];
  return a + (b - a) * (at - low);
}

/** One wheel inside the next: its size, its turn, and where its centre falls. */
export interface Nest {
  ratio: number;
  turn: number;
  /** Centre of the smaller wheel measured from the larger one’s. */
  offset: [number, number];
  drop: number;
}

export interface Placement {
  x: number;
  y: number;
  z: number;
  scale: number;
  turn: number;
}

/**
 * Where wheel `i` stands when the glide is at `at`. Every wheel sits against the next
 * in the same way, so one smooth motion about a fixed point carries each into its neighbour.
 */
export function place(nest: Nest, i: number, at: number): Placement {
  const steps = at - i;
  const scale = nest.ratio ** steps;
  const turn = nest.turn * steps;
  const [ar, ai] = [nest.ratio * Math.cos(nest.turn), nest.ratio * Math.sin(nest.turn)];
  // The fixed point f satisfies f = offset + a f.
  const [dr, di] = [1 - ar, -ai];
  const size = dr * dr + di * di;
  const [bx, by] = nest.offset;
  const fx = (bx * dr + by * di) / size;
  const fy = (by * dr - bx * di) / size;
  const [c, s] = [Math.cos(turn) * scale, Math.sin(turn) * scale];
  return {
    x: fx - (fx * c - fy * s),
    y: nest.drop * (1 - scale),
    z: -(fy - (fx * s + fy * c)),
    scale,
    turn,
  };
}
