/** [book, hymn, verses, deity, traditional heading, first pāda] */
export type Row = [number, number, number, string, string, string];

export interface Verse {
  /** Devanagari, without accents. */
  d: string;
  /** Accented pādas in transliteration. */
  p: string[];
  /** Griffith's English. Absent where the printed English leaves the verse out. */
  e?: string;
}

export interface Hymn {
  h: number;
  deity: string;
  heading: string;
  v: Verse[];
  /** Griffith translates the half-verses two at a time. */
  paired?: boolean;
}

/** Books 2 to 7 each belong to one family of poets. */
export const families: Record<number, string> = {
  2: 'Gṛtsamada',
  3: 'Viśvāmitra',
  4: 'Vāmadeva',
  5: 'Atri',
  6: 'Bharadvāja',
  7: 'Vasiṣṭha',
};

export const metres: [name: string, inHeading: RegExp][] = [
  ['Gāyatrī', /गायत्री/],
  ['Uṣṇih', /उष्णि/],
  ['Anuṣṭubh', /अनुष्टु/],
  ['Bṛhatī', /बृहती/],
  ['Paṅkti', /प[ंङ]्?क्ति/],
  ['Triṣṭubh', /त्रिष्टु/],
  ['Jagatī', /जगती/],
  ['Virāj', /विराट्|विराज/],
];

/** Lower case, without accents or dots, so "indra" finds "Índra". */
export const fold = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

export interface Filter {
  book?: number;
  deity?: string;
  metre?: string;
  /** A reference such as 10.129, or words from the first line or deity. */
  find?: string;
}

export function select(rows: Row[], { book, deity, metre, find }: Filter): Row[] {
  const pattern = metres.find(([name]) => name === metre)?.[1];
  const words = fold((find ?? '').trim());
  const ref = /^(\d+)(?:\.(\d*))?$/.exec(words);
  return rows.filter(([b, h, , god, heading, first]) => {
    if (book && b !== book) return false;
    if (deity && god !== deity) return false;
    if (pattern && !pattern.test(heading)) return false;
    if (ref) return b === Number(ref[1]) && (!ref[2] || h === Number(ref[2]));
    return fold(`${god} ${first}`).includes(words);
  });
}
