import type { Reference } from '../atlas/types';

/**
 * The same eight questions are put to every tradition, so that answers can be read side by side.
 * A tradition may reject the question. Then its answer says so.
 */
export const questions = {
  real: 'What is finally real?',
  self: 'What am I?',
  world: 'What is the world, and where did it come from?',
  divine: 'Is there a God, or gods?',
  trouble: 'What is wrong with things as they are?',
  freedom: 'What is the goal?',
  path: 'How is it reached?',
  authority: 'Which books and teachers count, and how do we know?',
} as const;

export type QuestionId = keyof typeof questions;

export interface Answer {
  /** One to three plain sentences, in the tradition's own terms. */
  text: string;
  /** Indexes into the tradition's `sources`. At least one. */
  sources: number[];
}

export type FamilyId =
  'vaishnava' | 'shaiva' | 'shakta' | 'many' | 'darshana' | 'bauddha' | 'jaina' | 'other';

export interface Family {
  id: FamilyId;
  name: string;
  native: string;
  about: string;
  color: string;
}

export interface Teacher {
  name: string;
  when?: string;
  /** Id of an entry in the net. */
  entry?: string;
}

export interface Tradition {
  id: string;
  name: string;
  native?: string;
  /** Language of `native`, when it isn't Sanskrit. */
  lang?: string;
  family: FamilyId;
  /** Other families it also belongs to: Śrī Vaiṣṇavas are Vaiṣṇava and Vedāntin. */
  also?: FamilyId[];
  /** A tradition here that this one is a branch of, by its own account. */
  within?: string;
  /** Plain words, uncertainty included. */
  when: string;
  /** Rough year it first shows in evidence, negative for BCE. Only for placing it in time. */
  from: number;
  /** Rough year it fades from view. Absent if it is living. */
  until?: number;
  where: string;
  /** One line, ours, in the manner of a sūtra. */
  line: string;
  /** Two or three short paragraphs. */
  account: string[];
  /** What its people do. One or two sentences. */
  practice: string;
  /** What scholars or its own members dispute, including whether it counts as Hindu. */
  dispute?: string;
  answers: Partial<Record<QuestionId, Answer>>;
  teachers: Teacher[];
  texts: Teacher[];
  /** Entries of the net that belong with it. */
  entries: string[];
  /** 3D worlds that show something of it. */
  worlds?: string[];
  sources: Reference[];
}

export const tieWords = {
  'grew-from': ['grew out of', 'gave rise to'],
  'argues-with': ['argues with', 'is argued with by'],
  shares: ['shares ground with', 'shares ground with'],
  reworks: ['reworks', 'is reworked by'],
} as const;

export interface Tie {
  from: string;
  to: string;
  type: keyof typeof tieWords;
  /** What the tie is, in one sentence. */
  note: string;
  sources: Reference[];
}
