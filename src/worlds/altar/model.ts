/**
 * The mahāvedi in the units of the text (padas or prakramas). Points are (x, z)
 * with x running east and z running south, measured from the middle of the ground.
 */
export type Point = readonly [x: number, z: number];

export const WEST = 30;
export const EAST = 24;
export const LENGTH = 36;
export const AREA = 972;

const HALF = LENGTH / 2;

export const ground: Point[] = [
  [-HALF, WEST / 2],
  [HALF, EAST / 2],
  [HALF, -EAST / 2],
  [-HALF, -WEST / 2],
];

/** What stays put after the cut from the south-east corner straight west to the twelve mark. */
export const core: Point[] = [
  [-HALF, EAST / 2],
  [HALF, EAST / 2],
  [HALF, -EAST / 2],
  [-HALF, -WEST / 2],
];

/** The sliver cut from the south side: 36 long and 3 wide at its western end. */
export const piece: Point[] = [
  [-HALF, WEST / 2],
  [HALF, EAST / 2],
  [-HALF, EAST / 2],
];

/** Point about which the piece turns, the middle of its bounding rectangle. */
export const PIVOT: Point = [0, (WEST + EAST) / 4];

/** How far north the piece travels: across the whole ground. */
export const TRAVEL = (WEST + EAST) / 2;

/** The piece laid down on the north side. Turning it over swaps east for west. */
export const placed: Point[] = piece.map(([x, z]) => [-x, z - TRAVEL]);

export function area(polygon: readonly Point[]): number {
  const twice = polygon.reduce((sum, [x, z], i) => {
    const [u, v] = polygon[(i + 1) % polygon.length]!;
    return sum + x * v - u * z;
  }, 0);
  return Math.abs(twice) / 2;
}

/**
 * The cord from Āpastamba 5.2. A 36 cord is lengthened by 18 and marked at 15.
 * With its ends tied 36 apart, pulling the mark sideways until both parts are
 * taut gives a right angle, because 15, 36 and 39 fit together.
 */
export const cord = { total: LENGTH + LENGTH / 2, mark: 15, rest: LENGTH + LENGTH / 2 - 15 };

/** Where the mark is once the cord has been pulled `t` of the way from the west peg. */
export function markAt(t: number): Point {
  return [-HALF, (WEST / 2) * t];
}

/** Length of cord that isn't yet taut, for the short part and the long part. */
export function slack(t: number): [short: number, long: number] {
  const [x, z] = markAt(t);
  return [cord.mark - Math.hypot(x + HALF, z), cord.rest - Math.hypot(x - HALF, z)];
}
