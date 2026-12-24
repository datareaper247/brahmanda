/**
 * The concentric world of the Purāṇas: Jambūdvīpa in the middle, then six ring
 * continents, each enclosed by its own ocean and each twice as wide as the last.
 */
export type Tradition = 'bhagavata' | 'vishnu';
export type RingScale = 'even' | 'doubling';

export interface Band {
  id: string;
  kind: 'land' | 'ocean';
  /** 0 to 6, counted outward from Jambūdvīpa. */
  index: number;
  name: string;
  gloss: string;
  /** Breadth stated by the text, in yojanas. For Jambūdvīpa this is a diameter. */
  breadth: number;
  /** Radii in yojanas. */
  inner: number;
  outer: number;
}

export const JAMBU_DIAMETER = 100_000;

const lands: [name: string, gloss: string][] = [
  ['Jambūdvīpa', 'the rose-apple continent, with Meru at its centre'],
  ['Plakṣadvīpa', 'named for a fig tree'],
  ['Śālmaladvīpa', 'named for the silk-cotton tree'],
  ['Kuśadvīpa', 'named for kuśa grass'],
  ['Krauñcadvīpa', 'named for Mount Krauñca'],
  ['Śākadvīpa', 'named for the śāka tree'],
  ['Puṣkaradvīpa', 'named for the lotus'],
];

export type Liquid = 'salt' | 'cane' | 'liquor' | 'ghee' | 'milk' | 'curd' | 'fresh';

export const liquids: Record<Liquid, [name: string, gloss: string]> = {
  salt: ['Salt water', 'lavaṇa'],
  cane: ['Sugarcane juice', 'ikṣu'],
  liquor: ['Liquor', 'surā'],
  ghee: ['Ghee', 'ghṛta, sarpis'],
  milk: ['Milk', 'kṣīra'],
  curd: ['Curds', 'dadhi-maṇḍa, also translated as whey or churned yogurt'],
  fresh: ['Fresh water', 'jala, svādūdaka'],
};

/** The two texts agree on five oceans and swap the fifth and sixth. */
export const oceanOrder: Record<Tradition, readonly Liquid[]> = {
  bhagavata: ['salt', 'cane', 'liquor', 'ghee', 'milk', 'curd', 'fresh'],
  vishnu: ['salt', 'cane', 'liquor', 'ghee', 'curd', 'milk', 'fresh'],
};

export function bands(tradition: Tradition): Band[] {
  const result: Band[] = [];
  let radius = 0;
  lands.forEach(([name, gloss], index) => {
    const breadth = JAMBU_DIAMETER * 2 ** index;
    const landWidth = index === 0 ? breadth / 2 : breadth;
    result.push({
      id: `land-${index}`,
      kind: 'land',
      index,
      name,
      gloss,
      breadth,
      inner: radius,
      outer: (radius += landWidth),
    });
    const [ocean, term] = liquids[oceanOrder[tradition][index]!];
    result.push({
      id: `ocean-${index}`,
      kind: 'ocean',
      index,
      name: ocean,
      gloss: term,
      breadth,
      inner: radius,
      outer: (radius += breadth),
    });
  });
  return result;
}

/** Radius of the whole figure in yojanas, out to the edge of the last ocean. */
export const OUTER_RADIUS = bands('bhagavata').at(-1)!.outer;

export const DISPLAY_RADIUS = 7;
const CENTRE = 0.94;
const STEP = (DISPLAY_RADIUS - CENTRE) / 13;

/** Where to draw band `i` (0 to 13), in scene units. */
export function displayRadii(i: number, scale: RingScale): [inner: number, outer: number] {
  if (scale === 'even') {
    return i === 0 ? [0, CENTRE] : [CENTRE + (i - 1) * STEP, CENTRE + i * STEP];
  }
  const band = bands('bhagavata')[i]!;
  const k = DISPLAY_RADIUS / OUTER_RADIUS;
  return [band.inner * k, band.outer * k];
}
