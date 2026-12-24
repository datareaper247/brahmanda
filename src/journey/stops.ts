import type { ControlValue, Shot } from '../worlds/types';

export interface Stop {
  world: string;
  set?: Record<string, ControlValue>;
  shot?: Shot;
  title: string;
  text: string;
  /** Where the words above come from. */
  locus?: string;
}

export const stops: Stop[] = [
  {
    world: 'rings',
    set: { text: 'bhagavata', scale: 'even' },
    title: 'A world drawn in rings',
    text: 'Begin at the centre and count outward. Land, ocean, land, ocean, seven times over.',
    locus: 'Bhāgavata Purāṇa 5.20',
  },
];
