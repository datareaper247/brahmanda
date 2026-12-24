/**
 * Mars against the stars. Positions are heliocentric, in astronomical units, on the
 * ecliptic of J2000. That frame doesn't precess, so longitudes stay tied to the stars.
 */
import {
  Body,
  GeoVector,
  HelioVector,
  RotateVector,
  Rotation_EQJ_ECL,
  SearchRelativeLongitude,
} from 'astronomy-engine';
import type { Vector } from 'astronomy-engine';
import { ayanamsha, wrap } from '../sky/model';

export type Vec = [x: number, y: number, z: number];

const toEcliptic = Rotation_EQJ_ECL();
/** Where the nakṣatras start, from the equinox of J2000. */
export const STAR_ZERO = ayanamsha(new Date(Date.UTC(2000, 0, 1, 12)));
const DAY = 86_400_000;

function ecliptic(vector: Vector): Vec {
  const { x, y, z } = RotateVector(toEcliptic, vector);
  return [x, y, z];
}

export const earthAt = (date: Date) => ecliptic(HelioVector(Body.Earth, date));
export const marsAt = (date: Date) => ecliptic(HelioVector(Body.Mars, date));

export interface Sighting {
  /** Degrees along the ecliptic from the equinox of J2000. */
  longitude: number;
  latitude: number;
  /** Astronomical units from Earth. */
  distance: number;
}

/** Where Mars appears from Earth, allowing for the time its light takes. */
export function sight(date: Date): Sighting {
  const [x, y, z] = ecliptic(GeoVector(Body.Mars, date, true));
  const distance = Math.hypot(x, y, z);
  return {
    longitude: wrap((Math.atan2(y, x) * 180) / Math.PI),
    latitude: (Math.asin(z / distance) * 180) / Math.PI,
    distance,
  };
}

/** Degrees a day along the ecliptic. Negative while Mars is retrograde. */
export function drift(date: Date) {
  const step = DAY / 8;
  const before = sight(new Date(date.getTime() - step)).longitude;
  const after = sight(new Date(date.getTime() + step)).longitude;
  return (wrap(after - before + 180) - 180) * 4;
}

export interface Station {
  date: Date;
  /** The motion that begins here. */
  begins: 'retrograde' | 'direct';
}

/** Moments between two dates when Mars stands still among the stars. */
export function stations(from: Date, to: Date): Station[] {
  const found: Station[] = [];
  const stride = 5 * DAY;
  for (let t = from.getTime(); t < to.getTime(); t += stride) {
    let lo = t;
    let hi = Math.min(t + stride, to.getTime());
    const forward = drift(new Date(lo)) > 0;
    if (drift(new Date(hi)) > 0 === forward) continue;
    while (hi - lo > 60_000) {
      const mid = (lo + hi) / 2;
      if (drift(new Date(mid)) > 0 === forward) lo = mid;
      else hi = mid;
    }
    found.push({ date: new Date(hi), begins: forward ? 'retrograde' : 'direct' });
  }
  return found;
}

/** The next time Earth passes between the Sun and Mars. */
export const oppositionAfter = (date: Date) => SearchRelativeLongitude(Body.Mars, 0, date).date;

/** Longitude counted from the same starry zero as the nakṣatras. */
export const siderealLongitude = (longitude: number) => wrap(longitude - STAR_ZERO);
