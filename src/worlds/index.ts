import { altar } from './altar';
import { mandukya } from './mandukya';
import { mars } from './mars';
import { meru } from './meru';
import { metre } from './metre';
import { net } from './net';
import { reason } from './reason';
import { rings } from './rings';
import { samkhya } from './samkhya';
import { sky } from './sky';
import { sound } from './sound';
import { time } from './time';
import type { World } from './types';

export const worlds: World[] = [
  rings,
  meru,
  sky,
  mars,
  time,
  altar,
  sound,
  metre,
  reason,
  samkhya,
  mandukya,
  net,
];
