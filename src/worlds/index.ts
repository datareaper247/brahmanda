import { altar } from './altar';
import { grove } from './grove';
import { heart } from './heart';
import { mandukya } from './mandukya';
import { mars } from './mars';
import { meru } from './meru';
import { metre } from './metre';
import { moments } from './moments';
import { net } from './net';
import { ocean } from './ocean';
import { pillar } from './pillar';
import { reason } from './reason';
import { rings } from './rings';
import { samkhya } from './samkhya';
import { sky } from './sky';
import { sound } from './sound';
import { temple } from './temple';
import { time } from './time';
import type { World } from './types';

export const worlds: World[] = [
  rings,
  meru,
  sky,
  mars,
  time,
  moments,
  ocean,
  pillar,
  altar,
  temple,
  sound,
  metre,
  reason,
  samkhya,
  mandukya,
  heart,
  grove,
  net,
];

/** How the menu sorts them. The net has a place of its own in the bar. */
export const worldGroups: { name: string; worlds: World[] }[] = [
  { name: 'Earth and sky', worlds: [rings, meru, sky, mars] },
  { name: 'Time and beginnings', worlds: [time, moments, ocean, pillar] },
  { name: 'Altar and temple', worlds: [altar, temple] },
  { name: 'Sound and reason', worlds: [sound, metre, reason] },
  { name: 'The self', worlds: [samkhya, mandukya, heart] },
  { name: 'The traditions', worlds: [grove] },
];
