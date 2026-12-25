/**
 * The numbers of the temple, with no Three.js.
 *
 * Varāhamihira, Bṛhat Saṃhitā 56.10–16 (N. Chidambaram Iyer, 1884) gives the proportions.
 * 53.42–56 gives the two grids. The chapter is numbered 55 in some Sanskrit editions.
 */

export interface Measures {
  width: number;
  height: number;
  /** The lower part, the kaṭi. */
  kati: number;
  /** What is left above it. */
  above: number;
  sanctum: number;
  /** Left on each side of the sanctum. */
  wall: number;
  doorWidth: number;
  doorHeight: number;
  frame: number;
  frameThickness: number;
  /** Image and pedestal together. */
  figure: number;
  pedestal: number;
  image: number;
}

/** Every measure follows from the breadth, in whatever unit the breadth is in. */
export function measures(width: number): Measures {
  const height = 2 * width; // 56.11
  const kati = height / 3; // 56.11
  const sanctum = width / 2; // 56.12
  const doorWidth = sanctum / 4; // 56.12
  const doorHeight = 2 * doorWidth; // 56.12
  const figure = (7 / 8) * doorHeight; // 56.16
  return {
    width,
    height,
    kati,
    above: height - kati,
    sanctum,
    wall: (width - sanctum) / 2,
    doorWidth,
    doorHeight,
    frame: doorHeight / 4, // 56.13
    frameThickness: doorWidth / 4, // 56.13
    figure,
    pedestal: figure / 3, // 56.16: the image is double the pedestal
    image: (figure * 2) / 3,
  };
}

const PARTS: [number, string][] = [
  [1 / 8, '⅛'],
  [1 / 6, '⅙'],
  [1 / 4, '¼'],
  [1 / 3, '⅓'],
  [3 / 8, '⅜'],
  [1 / 2, '½'],
  [5 / 8, '⅝'],
  [2 / 3, '⅔'],
  [3 / 4, '¾'],
  [5 / 6, '⅚'],
  [7 / 8, '⅞'],
];

/** A length as a carpenter would say it: whole cubits and a simple fraction. */
export function cubits(x: number): string {
  const whole = Math.floor(x + 1e-9);
  const rest = x - whole;
  if (rest < 1e-9) return String(whole);
  const found = PARTS.find(([v]) => Math.abs(v - rest) < 1e-9);
  if (!found) return x.toFixed(2);
  return whole ? `${whole}${found[1]}` : found[1];
}

/**
 * The squares of the 81-part plan are numbered from 1 in the north-east corner, southwards down
 * each column, then column by column to the west. Column 0 is the east, row 0 the north.
 */
export function cellOf(square: number, side = 9): { column: number; row: number } {
  return { column: Math.floor((square - 1) / side), row: (square - 1) % side };
}

export interface Deva {
  name: string;
  deva: string;
  squares: number[];
  place: 'centre' | 'inner' | 'outer';
}

const outer = (name: string, deva: string, square: number): Deva => ({
  name,
  deva,
  squares: [square],
  place: 'outer',
});
const inner = (name: string, deva: string, square: number): Deva => ({
  name,
  deva,
  squares: [square],
  place: 'inner',
});

/** The forty-five of Bṛhat Saṃhitā 53.42–49: thirty-two around the edge, thirteen within. */
export const devas: Deva[] = [
  {
    name: 'Brahmā',
    deva: 'ब्रह्मा',
    squares: [31, 32, 33, 40, 41, 42, 49, 50, 51],
    place: 'centre',
  },
  // East side, from the north-east corner.
  outer('Agni', 'अग्नि', 1),
  outer('Parjanya', 'पर्जन्य', 2),
  outer('Jayanta', 'जयन्त', 3),
  outer('Indra', 'इन्द्र', 4),
  outer('Sūrya', 'सूर्य', 5),
  outer('Satya', 'सत्य', 6),
  outer('Bhṛśa', 'भृश', 7),
  outer('Antarikṣa', 'अन्तरिक्ष', 8),
  // South side, from the south-east corner.
  outer('Vāyu', 'वायु', 9),
  outer('Pūṣan', 'पूषन्', 18),
  outer('Vitatha', 'वितथ', 27),
  outer('Bṛhatkṣata', 'बृहत्क्षत', 36),
  outer('Yama', 'यम', 45),
  outer('Gandharva', 'गन्धर्व', 54),
  outer('Bhṛṅgarāja', 'भृङ्गराज', 63),
  outer('Mṛga', 'मृग', 72),
  // West side, from the south-west corner.
  outer('Pitṛ', 'पितृ', 81),
  outer('Dauvārika', 'दौवारिक', 80),
  outer('Sugrīva', 'सुग्रीव', 79),
  outer('Kusumadanta', 'कुसुमदन्त', 78),
  outer('Varuṇa', 'वरुण', 77),
  outer('Asura', 'असुर', 76),
  outer('Śeṣa', 'शेष', 75),
  outer('Pāpayakṣman', 'पापयक्ष्मन्', 74),
  // North side, from the north-west corner.
  outer('Roga', 'रोग', 73),
  outer('Ahi', 'अहि', 64),
  outer('Mukhya', 'मुख्य', 55),
  outer('Bhallāṭa', 'भल्लाट', 46),
  outer('Soma', 'सोम', 37),
  outer('Bhujaga', 'भुजग', 28),
  outer('Aditi', 'अदिति', 19),
  outer('Diti', 'दिति', 10),
  // Within.
  inner('Aryaman', 'अर्यमन्', 23),
  inner('Savitṛ', 'सवितृ', 25),
  inner('Vivasvān', 'विवस्वान्', 43),
  inner('Indra', 'इन्द्र', 61),
  inner('Mitra', 'मित्र', 59),
  inner('Rājayakṣman', 'राजयक्ष्मन्', 57),
  inner('Pṛthvīdhara', 'पृथ्वीधर', 39),
  inner('Āpavatsa', 'आपवत्स', 21),
  inner('Āpa', 'आप', 11),
  inner('Sāvitra', 'सावित्र', 17),
  inner('Jaya', 'जय', 71),
  inner('Rudra', 'रुद्र', 65),
];

export type Grid = 64 | 81;

/** How many squares across the sanctum covers. A whole number only on the 64 plan. */
export const sanctumSquares = (grid: Grid) => Math.sqrt(grid) / 2;

/** Build stages, from the bare site to the finished temple. */
export const STAGES = ['The site', 'The plan', 'The wall', 'The tower', 'Finished'] as const;
export const stageName = (x: number) =>
  STAGES[Math.min(STAGES.length - 1, Math.max(0, Math.floor(x + 1e-6)))]!;
