/** The numbers behind the pillar, with no Three.js. */

export type Account = 'linga' | 'shiva';
export type Seeker = 'both' | 'brahma' | 'vishnu' | 'return';
export type Drift = 'climb' | 'rest' | 'descend';

/** Liṅga Purāṇa 1.17.43–44: each travels for a thousand years. */
export const YEARS = 1000;

/** World units the view moves for each year, when it follows one seeker. Ours. */
export const PER_YEAR = 0.3;
/** World units a second when you travel on your own. Ours. */
export const DRIFT_SPEED = 3.2;
/** Height between one garland of flame and the next. Ours. */
export const GARLAND_GAP = 3.4;
/** From this year of the search the ketaki is seen. Neither text dates it. Ours. */
export const KETAKI_FROM = 300;

/** Wraps `y` into the window of height `span` centred on zero: the trick that has no end. */
export function wrap(y: number, span: number) {
  return ((((y + span / 2) % span) + span) % span) - span / 2;
}

export interface Pose {
  x: number;
  y: number;
  /** Radians anticlockwise, on screen. */
  turn: number;
  size: number;
  /** 0 when the creature has left the picture. */
  shown: number;
}

export interface Scene {
  gander: Pose;
  boar: Pose;
  /** How far the view itself has moved: positive is up. */
  travel: number;
  /** 0 in the sky, 1 under the ground. */
  earth: number;
  /** 1 once they have come back and the sound is heard. */
  answered: number;
  ketaki: boolean;
}

/** How far apart the two have drawn when both are watched. It levels off, and never stops. */
export const parted = (years: number) => 1 - Math.exp(-years / 260);

export function arrange(account: Account, seeker: Seeker, years: number): Scene {
  const gone = Math.max(0, Math.min(YEARS, years));
  const away = parted(gone);
  const gander: Pose = {
    x: 2.5,
    y: 0.25 + 3.2 * away,
    turn: -1.3 * Math.min(1, gone / 40),
    size: 2.7,
    shown: 1,
  };
  const boar: Pose = {
    x: -2.6,
    y: -0.25 - 3.2 * away,
    turn: -1.05 * Math.min(1, gone / 40),
    size: 2.8,
    shown: 1,
  };
  const scene: Scene = { gander, boar, travel: 0, earth: 0, answered: 0, ketaki: false };

  if (seeker === 'brahma') {
    Object.assign(gander, { x: 2.5, y: 0.3, size: 3.7 });
    Object.assign(boar, { y: -9, shown: 0 });
    scene.travel = gone * PER_YEAR;
  } else if (seeker === 'vishnu') {
    Object.assign(boar, { x: -2.7, y: -0.2, size: 3.9 });
    Object.assign(gander, { y: 9, shown: 0 });
    scene.travel = -gone * PER_YEAR;
    scene.earth = Math.min(1, gone / 30);
  } else if (seeker === 'return') {
    Object.assign(gander, { x: 2.75, y: -1.5, turn: 0.2, size: 2.7 });
    Object.assign(boar, { x: -2.85, y: -1.55, turn: -0.2, size: 2.8 });
    scene.answered = 1;
  }
  // The flower belongs to the Śiva Purāṇa's telling only.
  scene.ketaki =
    account === 'shiva' && (seeker === 'brahma' || seeker === 'both') && gone >= KETAKI_FROM;
  return scene;
}

const count = new Intl.NumberFormat('en-IN');
export const yearText = (years: number) =>
  years <= 0 ? 'setting out' : years >= YEARS ? '1,000 years' : `${count.format(years)} years`;

export function describe(account: Account, seeker: Seeker, years: number): string {
  if (seeker === 'return') {
    return account === 'linga'
      ? 'Both come back without an end. From the pillar comes a long sound, Om, and Viṣṇu sees in it A, U and M (Liṅga Purāṇa 1.17.45–51).'
      : 'Śiva comes out of the pillar. Viṣṇu has told the truth and Brahmā has not. Later Śiva teaches them Om, and from Om the five syllables are born (Śiva Purāṇa 1.7–1.10).';
  }
  const atStart = years <= 0;
  const clock =
    account === 'linga'
      ? atStart
        ? 'The Liṅga Purāṇa gives the search a thousand years.'
        : years >= YEARS
          ? 'A thousand years, and no end in either direction.'
          : `Year ${count.format(years)} of the thousand the Liṅga Purāṇa gives.`
      : 'The Śiva Purāṇa does not count the years; the slider only moves the picture.';
  const who = {
    both: atStart
      ? 'Brahmā will go up as a gander, Viṣṇu down as a boar.'
      : 'Brahmā flies up as a gander and Viṣṇu digs down as a boar.',
    brahma: 'Brahmā flies upward as a gander, looking for the summit.',
    vishnu: 'Viṣṇu, a dark boar, goes down through the earth, looking for the root.',
  }[seeker];
  const flower =
    account === 'shiva' && seeker !== 'vishnu' && years >= KETAKI_FROM
      ? ' A ketaki flower is falling. It says it has been falling from the middle of the pillar for a long time.'
      : '';
  return `${who} ${clock}${flower}`;
}
