import { describe, expect, it } from 'vitest';
import {
  beads,
  places,
  pratyaharas,
  run,
  seat,
  shortOf,
  soundOf,
  sounds,
  soundsIn,
  sutras,
} from './model';

const ids = (list: { id: string }[]) => list.map((s) => s.id).sort();
const named = (id: string) => {
  const p = pratyaharas.find((x) => x.id === id)!;
  return soundsIn(run(p.start, p.marker));
};

describe('the sounds', () => {
  it('are thirteen vowels and thirty-three consonants, all different', () => {
    expect(sounds.filter((s) => s.manner === 'vowel')).toHaveLength(13);
    expect(sounds.filter((s) => s.manner !== 'vowel')).toHaveLength(33);
    expect(new Set(sounds.map((s) => s.id)).size).toBe(46);
    expect(new Set(sounds.map((s) => s.glyph)).size).toBe(46);
  });

  it('give each place five stops: two unvoiced, two voiced and a nasal', () => {
    for (const place of places) {
      const row = sounds.filter((s) => s.manner === 'stop' && s.places[0] === place);
      expect(row.map((s) => s.voiced)).toEqual([false, false, true, true, true]);
      expect(row.map((s) => s.aspirated)).toEqual([false, true, false, true, false]);
      expect(row.map((s) => s.nasal)).toEqual([false, false, false, false, true]);
    }
  });
});

describe('the Śivasūtras', () => {
  it('are fourteen, each closed by one marker', () => {
    expect(sutras).toHaveLength(14);
    expect(beads.filter((b) => b.marker)).toHaveLength(14);
  });

  it('list every sound once, except that ha comes twice and long vowels are left out', () => {
    const listed = sutras.flatMap((s) => s.sounds);
    expect(listed.filter((id) => id === 'ha')).toHaveLength(2);
    const once = new Set(listed);
    expect(once.size).toBe(listed.length - 1);
    const missing = sounds.filter((s) => !once.has(s.id)).map((s) => s.id);
    expect(missing.sort()).toEqual(Object.keys(shortOf).sort());
    for (const id of once) expect(() => soundOf(id)).not.toThrow();
  });
});

describe('the pratyāhāras', () => {
  it('name exactly the groups they are said to name', () => {
    const where = (test: (s: (typeof sounds)[number]) => boolean) => ids(sounds.filter(test));
    const stop = (s: (typeof sounds)[number]) => s.manner === 'stop' && !s.nasal;
    expect(ids(named('aC'))).toEqual(where((s) => s.manner === 'vowel'));
    expect(ids(named('haL'))).toEqual(where((s) => s.manner !== 'vowel'));
    expect(ids(named('yaṆ'))).toEqual(where((s) => s.manner === 'glide'));
    expect(ids(named('śaL'))).toEqual(where((s) => s.manner === 'fricative'));
    expect(ids(named('jhaŚ'))).toEqual(where((s) => stop(s) && s.voiced));
    expect(ids(named('jhaṢ'))).toEqual(where((s) => stop(s) && s.voiced && s.aspirated));
    expect(ids(named('khaR'))).toEqual(where((s) => s.manner !== 'vowel' && !s.voiced));
    expect(ids(named('aK'))).toEqual(
      where((s) => s.manner === 'vowel' && !['e', 'ai', 'o', 'au'].includes(s.id)),
    );
  });
});

describe('the vault', () => {
  it('moves forward through the five places, and opens towards the vowels', () => {
    const row = sounds.filter((s) => s.manner === 'stop').map((s) => seat(s).across);
    expect([...row].sort((a, b) => a - b)).toEqual(row);
    expect(seat(soundOf('ka')).radius).toBeGreaterThan(seat(soundOf('ya')).radius);
    expect(seat(soundOf('ya')).radius).toBeGreaterThan(seat(soundOf('śa')).radius);
    expect(seat(soundOf('śa')).radius).toBeGreaterThan(seat(soundOf('i')).radius);
  });

  it('gives every sound a seat of its own', () => {
    const seats = sounds.map((s) => `${seat(s).across.toFixed(3)} ${seat(s).radius}`);
    expect(new Set(seats).size).toBe(sounds.length);
  });
});
