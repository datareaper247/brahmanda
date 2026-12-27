import { describe, expect, test } from 'vitest';
import { BREATH, done, start, tap, tick } from './act';
import { realms } from './realms';
import type { Act } from './realms';
import { painters } from './scenes';
import { Sound } from './sound';

describe('realms', () => {
  test('there is one realm for each question, each with a source and steps', () => {
    expect(new Set(realms.map((r) => r.id)).size).toBe(5);
    expect(new Set(realms.map((r) => r.question)).size).toBe(5);
    for (const r of realms) {
      expect(r.beats.length).toBeGreaterThan(2);
      expect(r.sources.length).toBeGreaterThan(0);
      for (const s of r.sources) expect(s.url).toMatch(/^https:\/\//);
      for (const b of r.beats) expect(painters[b.scene], b.scene).toBeDefined();
    }
  });

  test('each journey distinguishes staging and quotations from the retelling', () => {
    for (const r of realms) {
      expect(r.staging.trim()).not.toBe('');
      for (const source of r.sources) {
        expect(source.locus.trim()).not.toBe('');
        if (source.original) expect(source.lang).toBeTruthy();
      }
      for (const beat of r.beats) {
        expect(beat.text).not.toMatch(/[“”"]/);
        if (beat.act.kind === 'tap') {
          for (const answer of beat.act.answers) expect(answer).not.toMatch(/[“”"]/);
        }
      }
    }
  });

  test('each Nachiketa cue has its own caption even without Web Audio', () => {
    const sound = new Sound();
    const story = realms.find((r) => r.id === 'death')!;
    const cues = story.beats.map((_, i) => {
      sound.scene(story.id, i);
      return sound.caption;
    });
    expect(new Set(cues).size).toBe(story.beats.length);
    expect(sound.on).toBe(false);
  });

  test('nothing claims a review that has not happened', () => {
    for (const r of realms) {
      if (r.review.status === 'reader-checked') expect(r.review.readers).toBeGreaterThanOrEqual(3);
    }
  });
});

describe('steps', () => {
  const run = (act: Act, moves: [boolean, number][]) =>
    moves.reduce((p, [held, s]) => tick(act, p, held, s), start());

  test('a breath counts only after a long enough press is released', () => {
    const act: Act = { kind: 'breathe', cycles: 1 };
    expect(
      done(
        act,
        run(act, [
          [true, BREATH / 2],
          [false, 1],
        ]),
      ),
    ).toBe(false);
    expect(
      done(
        act,
        run(act, [
          [true, BREATH],
          [false, 0.1],
        ]),
      ),
    ).toBe(true);
  });

  test('touching breaks stillness', () => {
    const act: Act = { kind: 'still', seconds: 5 };
    expect(
      done(
        act,
        run(act, [
          [false, 4],
          [true, 0.1],
          [false, 4],
        ]),
      ),
    ).toBe(false);
    expect(done(act, run(act, [[false, 5]]))).toBe(true);
  });

  test('holding adds up across presses, and taps are counted', () => {
    const hold: Act = { kind: 'hold', seconds: 3, label: '' };
    expect(
      done(
        hold,
        run(hold, [
          [true, 2],
          [false, 9],
          [true, 1],
        ]),
      ),
    ).toBe(true);
    const taps: Act = { kind: 'tap', label: '', answers: ['a', 'b'] };
    expect(done(taps, tap(tap(start())))).toBe(true);
  });
});
