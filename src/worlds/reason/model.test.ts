import { describe, expect, it } from 'vitest';
import {
  APPLICATION,
  breaksAt,
  counterexamples,
  EXAMPLE,
  members,
  places,
  proves,
  reasons,
  speech,
  standing,
  STEPS,
} from './model';
import type { ReasonId } from './model';

const ids = Object.keys(reasons) as ReasonId[];

describe('the five members', () => {
  it('come in the order of the sūtra', () => {
    expect(members.map((m) => m.name)).toEqual([
      'Pratijñā',
      'Hetu',
      'Udāharaṇa',
      'Upanaya',
      'Nigamana',
    ]);
  });
});

describe('which reasons hold', () => {
  it('only smoke proves the fire', () => {
    expect(ids.filter((id) => breaksAt(id) === null)).toEqual(['smoke']);
  });

  it('smoke has no counterexample, and the lake lacks both', () => {
    expect(counterexamples(reasons.smoke)).toEqual([]);
    expect(places.lake.fire || places.lake.smoke).toBe(false);
  });

  it('being knowable is undone by the lake', () => {
    expect(counterexamples(reasons.knowable)).toEqual(['lake']);
    expect(breaksAt('knowable')).toBe(EXAMPLE);
  });

  it('fire as a sign of smoke is undone by the hot iron', () => {
    expect(counterexamples(reasons.fire)).toEqual(['iron']);
    expect(breaksAt('fire')).toBe(EXAMPLE);
  });

  it('mist keeps the rule and fails on the hill itself', () => {
    expect(counterexamples(reasons.mist)).toEqual([]);
    expect(breaksAt('mist')).toBe(APPLICATION);
  });
});

describe('standing', () => {
  it('concludes only when all five members have been spoken', () => {
    for (let step = 1; step < STEPS; step++) expect(proves('smoke', step)).toBe(false);
    expect(proves('smoke', STEPS)).toBe(true);
    for (const id of ids) expect(proves(id, STEPS)).toBe(breaksAt(id) === null);
  });

  it('breaks at one member and leaves the later ones idle', () => {
    const all = [1, 2, 3, 4, 5].map((m) => standing('knowable', m, STEPS));
    expect(all).toEqual(['holds', 'holds', 'broken', 'idle', 'idle']);
    expect(standing('knowable', 3, 2)).toBe('waiting');
  });
});

it('has something to say at every step', () => {
  for (const id of ids)
    for (let step = 1; step <= STEPS; step++) expect(speech(id, step)).toMatch(/[.]$/);
});
