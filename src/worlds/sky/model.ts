/**
 * The Moon's calendar. A lunar month is cut into thirty tithis by the angle from
 * Sun to Moon, and the Moon's road through the stars into 27 nakṣatras.
 */
import { EclipticGeoMoon, SunPosition } from 'astronomy-engine';

export type Zero = 'sidereal' | 'tropical';

export const NAKSHATRA = 360 / 27;
export const RASHI = 30;
export const TITHI = 12;

export const nakshatras = [
  'Aśvinī',
  'Bharaṇī',
  'Kṛttikā',
  'Rohiṇī',
  'Mṛgaśīrṣa',
  'Ārdrā',
  'Punarvasu',
  'Puṣya',
  'Āśleṣā',
  'Maghā',
  'Pūrva Phālgunī',
  'Uttara Phālgunī',
  'Hasta',
  'Citrā',
  'Svātī',
  'Viśākhā',
  'Anurādhā',
  'Jyeṣṭhā',
  'Mūla',
  'Pūrvāṣāḍhā',
  'Uttarāṣāḍhā',
  'Śravaṇa',
  'Dhaniṣṭhā',
  'Śatabhiṣaj',
  'Pūrva Bhādrapadā',
  'Uttara Bhādrapadā',
  'Revatī',
] as const;

export const rashis: readonly (readonly [name: string, gloss: string])[] = [
  ['Meṣa', 'the ram'],
  ['Vṛṣabha', 'the bull'],
  ['Mithuna', 'the pair'],
  ['Karkaṭa', 'the crab'],
  ['Siṃha', 'the lion'],
  ['Kanyā', 'the maiden'],
  ['Tulā', 'the scales'],
  ['Vṛścika', 'the scorpion'],
  ['Dhanus', 'the bow'],
  ['Makara', 'the sea creature'],
  ['Kumbha', 'the water pot'],
  ['Mīna', 'the fish'],
];

export const wrap = (degrees: number) => ((degrees % 360) + 360) % 360;

const J2000 = Date.UTC(2000, 0, 1, 12);
const CENTURY = 36_525 * 86_400_000;

/**
 * Lahiri ayanāṃśa: how far the starry zero has drifted from the equinox, in degrees.
 * Its value at J2000.0 plus general precession in longitude (IAU 2006). Leaves out
 * nutation (0.005° at most). Good to about 0.01° for dates within a century of 2000.
 */
export function ayanamsha(date: Date) {
  const t = (date.getTime() - J2000) / CENTURY;
  return 23.857 + (5028.796195 * t + 1.1054348 * t * t) / 3600;
}

export interface Moment {
  /** Ecliptic longitudes from the equinox of date, in degrees. */
  sun: number;
  moon: number;
  moonLatitude: number;
  /** Sun to Moon, eastward, 0 to 360. */
  elongation: number;
}

export function momentAt(date: Date): Moment {
  const sun = SunPosition(date).elon;
  const { lon: moon, lat: moonLatitude } = EclipticGeoMoon(date);
  return { sun, moon, moonLatitude, elongation: wrap(moon - sun) };
}

export interface Reckoning {
  /** 1 to 30, counted from new moon. */
  tithi: number;
  /** 1 to 15 within its half of the month. */
  day: number;
  paksha: 'śukla' | 'kṛṣṇa';
  /** Fraction of the disc that is lit. */
  lit: number;
}

export function reckon(elongation: number): Reckoning {
  const tithi = Math.floor(wrap(elongation) / TITHI) + 1;
  return {
    tithi,
    day: tithi > 15 ? tithi - 15 : tithi,
    paksha: tithi > 15 ? 'kṛṣṇa' : 'śukla',
    lit: (1 - Math.cos((elongation * Math.PI) / 180)) / 2,
  };
}

/** Which of `360 / size` equal divisions a longitude falls in, counted from `zero`. */
export const division = (longitude: number, size: number, zero = 0) =>
  Math.floor(wrap(longitude - zero) / size);
