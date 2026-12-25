/**
 * The sounds of Sanskrit, sorted twice: by where the mouth makes them, and by the
 * fourteen Śivasūtras that open Pāṇini's grammar.
 */
export type Place = 'throat' | 'palate' | 'roof' | 'teeth' | 'lips';
/** Ordered from full contact to none. */
export type Manner = 'stop' | 'glide' | 'fricative' | 'vowel';

export interface Sound {
  /** IAST. Consonants carry the short a that makes them sayable, as in the texts. */
  id: string;
  glyph: string;
  /** Where it is made, from the back of the mouth to the front. A few use two places. */
  places: Place[];
  manner: Manner;
  voiced: boolean;
  aspirated: boolean;
  nasal: boolean;
  long: boolean;
}

export const places: Place[] = ['throat', 'palate', 'roof', 'teeth', 'lips'];

export const placeNames: Record<Place, [english: string, sanskrit: string]> = {
  throat: ['Throat', 'kaṇṭha'],
  palate: ['Palate', 'tālu'],
  roof: ['Roof', 'mūrdhan'],
  teeth: ['Teeth', 'danta'],
  lips: ['Lips', 'oṣṭha'],
};

const plain = { voiced: true, aspirated: false, nasal: false, long: false };

/** Each row runs unvoiced, unvoiced with breath, voiced, voiced with breath, nasal. */
const rows: [Place, [id: string, glyph: string][]][] = [
  ['throat', pair('ka क kha ख ga ग gha घ ṅa ङ')],
  ['palate', pair('ca च cha छ ja ज jha झ ña ञ')],
  ['roof', pair('ṭa ट ṭha ठ ḍa ड ḍha ढ ṇa ण')],
  ['teeth', pair('ta त tha थ da द dha ध na न')],
  ['lips', pair('pa प pha फ ba ब bha भ ma म')],
];

function pair(text: string) {
  const words = text.split(' ');
  return words.flatMap((id, i) => (i % 2 ? [] : [[id, words[i + 1]!] as [string, string]]));
}

const stops: Sound[] = rows.flatMap(([place, row]) =>
  row.map(([id, glyph], i) => ({
    id,
    glyph,
    places: [place],
    manner: 'stop' as const,
    voiced: i > 1,
    aspirated: i === 1 || i === 3,
    nasal: i === 4,
    long: false,
  })),
);

const glides: Sound[] = [
  { ...plain, id: 'ya', glyph: 'य', places: ['palate'], manner: 'glide' },
  { ...plain, id: 'ra', glyph: 'र', places: ['roof'], manner: 'glide' },
  { ...plain, id: 'la', glyph: 'ल', places: ['teeth'], manner: 'glide' },
  { ...plain, id: 'va', glyph: 'व', places: ['lips'], manner: 'glide' },
];

const breaths: Sound[] = [
  { ...plain, id: 'śa', glyph: 'श', places: ['palate'], manner: 'fricative', voiced: false },
  { ...plain, id: 'ṣa', glyph: 'ष', places: ['roof'], manner: 'fricative', voiced: false },
  { ...plain, id: 'sa', glyph: 'स', places: ['teeth'], manner: 'fricative', voiced: false },
  { ...plain, id: 'ha', glyph: 'ह', places: ['throat'], manner: 'fricative' },
];

const vowel = (id: string, glyph: string, long: boolean, ...at: Place[]): Sound => ({
  ...plain,
  id,
  glyph,
  places: at,
  manner: 'vowel',
  long,
});

const vowels: Sound[] = [
  vowel('a', 'अ', false, 'throat'),
  vowel('ā', 'आ', true, 'throat'),
  vowel('i', 'इ', false, 'palate'),
  vowel('ī', 'ई', true, 'palate'),
  vowel('u', 'उ', false, 'lips'),
  vowel('ū', 'ऊ', true, 'lips'),
  vowel('ṛ', 'ऋ', false, 'roof'),
  vowel('ṝ', 'ॠ', true, 'roof'),
  vowel('ḷ', 'ऌ', false, 'teeth'),
  vowel('e', 'ए', true, 'throat', 'palate'),
  vowel('ai', 'ऐ', true, 'throat', 'palate'),
  vowel('o', 'ओ', true, 'throat', 'lips'),
  vowel('au', 'औ', true, 'throat', 'lips'),
];

export const sounds: Sound[] = [...vowels, ...stops, ...glides, ...breaths];

export const soundOf = (id: string) => {
  const found = sounds.find((s) => s.id === id);
  if (!found) throw new Error(`No sound called ${id}`);
  return found;
};

/** Each sūtra lists sounds and closes with a marker, a consonant that is not itself counted. */
export interface Sutra {
  sounds: string[];
  marker: string;
  markerGlyph: string;
}

const line = (text: string, marker: string, markerGlyph: string): Sutra => ({
  sounds: text.split(' '),
  marker,
  markerGlyph,
});

export const sutras: Sutra[] = [
  line('a i u', 'ṇ', 'ण्'),
  line('ṛ ḷ', 'k', 'क्'),
  line('e o', 'ṅ', 'ङ्'),
  line('ai au', 'c', 'च्'),
  line('ha ya va ra', 'ṭ', 'ट्'),
  line('la', 'ṇ', 'ण्'),
  line('ña ma ṅa ṇa na', 'm', 'म्'),
  line('jha bha', 'ñ', 'ञ्'),
  line('gha ḍha dha', 'ṣ', 'ष्'),
  line('ja ba ga ḍa da', 'ś', 'श्'),
  line('kha pha cha ṭha tha ca ṭa ta', 'v', 'व्'),
  line('ka pa', 'y', 'य्'),
  line('śa ṣa sa', 'r', 'र्'),
  line('ha', 'l', 'ल्'),
];

/** The short vowel that stands for each long one in the sūtras. */
export const shortOf: Record<string, string> = { ā: 'a', ī: 'i', ū: 'u', ṝ: 'ṛ' };

/** One bead on the fourteen strings. `row` counts down the string. */
export interface Bead {
  sutra: number;
  row: number;
  id: string;
  marker: boolean;
}

export const beads: Bead[] = sutras.flatMap((s, sutra) => [
  ...s.sounds.map((id, row) => ({ sutra, row, id, marker: false })),
  { sutra, row: s.sounds.length, id: s.marker, marker: true },
]);

/**
 * A pratyāhāra is a sound and a marker, and names everything from one to the other.
 * Returns the first and last bead, the last being the marker.
 */
export function run(start: string, marker: string): [first: number, last: number] {
  const first = beads.findIndex((b) => !b.marker && b.id === start);
  const last = beads.findIndex((b, i) => i > first && b.marker && b.id === marker);
  if (first < 0 || last < 0) throw new Error(`No run from ${start} to ${marker}`);
  return [first, last];
}

/** The different sounds in a run, with the long vowels their short ones stand for. */
export function soundsIn([first, last]: [number, number]) {
  const named = new Set(
    beads
      .slice(first, last)
      .filter((b) => !b.marker)
      .map((b) => b.id),
  );
  return sounds.filter((s) => named.has(s.id) || named.has(shortOf[s.id] ?? ''));
}

export interface Pratyahara {
  id: string;
  start: string;
  marker: string;
  meaning: string;
}

export const pratyaharas: Pratyahara[] = [
  { id: 'aC', start: 'a', marker: 'c', meaning: 'every vowel' },
  { id: 'haL', start: 'ha', marker: 'l', meaning: 'every consonant' },
  { id: 'aK', start: 'a', marker: 'k', meaning: 'the simple vowels' },
  { id: 'yaṆ', start: 'ya', marker: 'ṇ', meaning: 'the semivowels' },
  { id: 'jhaŚ', start: 'jha', marker: 'ś', meaning: 'the voiced stops' },
  { id: 'jhaṢ', start: 'jha', marker: 'ṣ', meaning: 'the voiced stops with breath' },
  { id: 'khaR', start: 'kha', marker: 'r', meaning: 'the unvoiced consonants' },
  { id: 'śaL', start: 'śa', marker: 'l', meaning: 'the sibilants and h' },
];

/** Where a letter sits in the vault: `across` from -1 (throat) to 1 (lips), and its radius. */
export interface Seat {
  across: number;
  radius: number;
}

export const VAULT_RADIUS = 6.1;
/** Half the angle the vault turns through. A little more than a half circle. */
export const VAULT_ANGLE = 1.72;

const ring: Record<Manner, number> = { stop: 5.28, glide: 4.08, fricative: 3.26, vowel: 2.36 };

/** Vowels run along their own ring, so that e and ai fall between throat and palate. */
const vowelSeat: Record<string, number> = {
  a: -0.93,
  ā: -0.78,
  e: -0.63,
  ai: -0.48,
  i: -0.33,
  ī: -0.18,
  ṛ: -0.01,
  ṝ: 0.14,
  ḷ: 0.4,
  u: 0.74,
  ū: 0.89,
};
/** O and au belong to throat and lips, the two ends, so they close the ring underneath. */
const under: Record<string, number> = {
  o: Math.PI / VAULT_ANGLE + 0.09,
  au: Math.PI / VAULT_ANGLE - 0.09,
};

export function seat(s: Sound): Seat {
  const radius = ring[s.manner];
  if (s.manner === 'vowel') return { across: vowelSeat[s.id] ?? under[s.id]!, radius };
  const bay = places.indexOf(s.places[0]!);
  const middle = (bay - 2) * 0.4;
  if (s.manner !== 'stop') return { across: middle, radius };
  const inRow = stops.filter((x) => x.places[0] === s.places[0]).indexOf(s);
  return { across: middle + (inRow - 2) * 0.077, radius };
}

export const STRING_GAP = 0.99;
export const STRINGS_TOP = 4.25;

export const beadAt = (b: { sutra: number; row: number }): [x: number, y: number] => [
  (b.sutra - 6.5) * STRING_GAP,
  STRINGS_TOP - b.row * STRING_GAP,
];
