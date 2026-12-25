export type Kind = 'text' | 'idea' | 'person' | 'school' | 'practice' | 'place';

export interface Realm {
  id: string;
  name: string;
  native: string;
  /** One line on what belongs here. */
  about: string;
  color: string;
}

export interface Passage {
  /** In the original script. Only what has been seen in the edition linked. */
  original?: string;
  /** Language of the original, when it isn't Sanskrit. */
  lang?: string;
  translit?: string;
  english: string;
  /** Who made the English. "ours" for the atlas's own. */
  translator: string;
  locus: string;
  url: string;
}

export interface Reference {
  label: string;
  url: string;
}

export interface Entry {
  id: string;
  name: string;
  native?: string;
  /** Language of `native`, when it isn't Sanskrit. */
  lang?: string;
  kind: Kind;
  realm: string;
  /** Plain words, uncertainty included: "between 200 BCE and 200 CE". */
  when?: string;
  /** One line, in the manner of a sūtra. Ours, and labelled so. */
  sutra: string;
  /** The commentary: short paragraphs. */
  gloss: string[];
  /** What scholars disagree about, or a popular belief that isn't so. */
  dispute?: string;
  passage?: Passage;
  sources: Reference[];
  /** A 3D world that shows this. */
  world?: string;
}

export const relationWords = {
  composed: ['composed', 'composed by'],
  'comments-on': ['comments on', 'commented on by'],
  'part-of': ['is part of', 'contains'],
  'belongs-to': ['belongs to', 'includes'],
  'argues-against': ['argues against', 'is argued against by'],
  'responds-to': ['responds to', 'is answered by'],
  'builds-on': ['builds on', 'is built on by'],
  explains: ['explains', 'is explained by'],
  practises: ['practises', 'is practised by'],
  transmits: ['passes on', 'is passed on by'],
  'speaks-in': ['speaks in', 'gives a voice to'],
} as const;

export type RelationType = keyof typeof relationWords;

export interface Relation {
  from: string;
  to: string;
  type: RelationType;
  note?: string;
}

export interface Step {
  entry: string;
  text: string;
}

/** A walk through the net that answers one question. */
export interface Thread {
  id: string;
  title: string;
  question: string;
  steps: Step[];
}

export type Verdict = 'says so' | 'in part' | 'a later reading' | 'not found';

/** Something often said about these texts, held up against them. */
export interface Saying {
  id: string;
  saying: string;
  verdict: Verdict;
  answer: string[];
  sources: Reference[];
  entries?: string[];
}

/** Someone else's work, worth your time. */
export interface Work {
  id: string;
  name: string;
  url: string;
  shelf: string;
  holds: string;
  licence: string;
}
