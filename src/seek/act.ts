import type { Act } from './realms';

/** How far a visitor has come through one step. Pure, so it can be tested. */
export interface Progress {
  /** Seconds held or still, breaths taken, or taps made. */
  count: number;
  /** Seconds the current press has lasted. */
  press: number;
  held: boolean;
}

export const start = (): Progress => ({ count: 0, press: 0, held: false });

/** A press this long counts as a breath in. */
export const BREATH = 2;

export function tick(act: Act, p: Progress, held: boolean, seconds: number): Progress {
  const released = p.held && !held;
  const press = held ? p.press + seconds : 0;
  let count = p.count;
  if (act.kind === 'breathe' && released && p.press >= BREATH) count += 1;
  if (act.kind === 'hold' && held) count += seconds;
  if (act.kind === 'still') count = held ? 0 : count + seconds;
  return { count, press, held };
}

export const tap = (p: Progress): Progress => ({ ...p, count: p.count + 1 });

export function goal(act: Act): number {
  if (act.kind === 'breathe') return act.cycles;
  if (act.kind === 'hold' || act.kind === 'still') return act.seconds;
  if (act.kind === 'tap') return act.answers.length;
  return 0;
}

export const done = (act: Act, p: Progress) => act.kind !== 'next' && p.count >= goal(act);
