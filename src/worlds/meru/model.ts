/** Everything here is in yojanas, measured from ground level at the mountain's axis. */
export const ABOVE = 84_000;
export const BELOW = 16_000;
export const HEIGHT = ABOVE + BELOW;
export const TOP_WIDTH = 32_000;
export const ROOT_WIDTH = 16_000;
export const CITY_WIDTH = 14_000;

export const BUTTRESS_HEIGHT = 10_000;
export const TREE_HEIGHT = 1_100;

/** Jambūdvīpa is this wide, and so is the ring of salt water around it. */
export const CONTINENT = 100_000;

/** Scene units per yojana. One scale for the whole world, heights included. */
export const SCALE = 1 / 10_000;

/** Width of the mountain at a height above ground, assuming straight sides. */
export function widthAt(height: number): number {
  const t = (height + BELOW) / HEIGHT;
  return ROOT_WIDTH + (TOP_WIDTH - ROOT_WIDTH) * t;
}

export const GROUND_WIDTH = widthAt(0);

const REGION = 9_000;
export const RANGE_SIZE = 2_000;

export interface Range {
  name: string;
  side: 'north' | 'south';
  /** Distance from Meru's axis to the near and far foot of the range. */
  near: number;
  far: number;
}

/**
 * Six ranges cross the continent from east to west, three on each side of Meru.
 * Regions 9,000 wide lie between them. Counting starts at the mountain's stated
 * base, 8,000 from the axis.
 */
export const ranges: Range[] = (
  [
    ['south', ['Niṣadha', 'Hemakūṭa', 'Himavat']],
    ['north', ['Nīla', 'Śveta', 'Śṛṅgin']],
  ] as const
).flatMap(([side, names]) =>
  names.map((name, i) => {
    const near = ROOT_WIDTH / 2 + REGION + i * (REGION + RANGE_SIZE);
    return { name, side, near, far: near + RANGE_SIZE };
  }),
);

/** Where the outermost region ends. It should be the shore. */
export const OUTERMOST = ranges[2]!.far + REGION;

export interface Quarter {
  /** Unit vector on the ground. x is east and z is south. */
  direction: readonly [x: number, z: number];
  side: string;
  mountain: string;
  tree: string;
  river: string;
}

export const quarters: Quarter[] = [
  { direction: [1, 0], side: 'east', mountain: 'Mandara', tree: 'kadamba', river: 'Sītā' },
  {
    direction: [0, 1],
    side: 'south',
    mountain: 'Gandhamādana',
    tree: 'jambū (rose-apple)',
    river: 'Alakanandā',
  },
  { direction: [-1, 0], side: 'west', mountain: 'Vipula', tree: 'pippala', river: 'Cakṣus' },
  { direction: [0, -1], side: 'north', mountain: 'Supārśva', tree: 'banyan', river: 'Bhadrā' },
];

/** How wide a cone of Meru's height would be at ground level if its sides rose at `slope` degrees. */
export function coneWidth(slope: number): number {
  return (2 * ABOVE) / Math.tan((slope * Math.PI) / 180);
}

export const ORDINARY_SLOPE = 30;
