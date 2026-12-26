import veda from './entries/veda-and-transmission.json' with { type: 'json' };
import philosophy from './entries/philosophy.json' with { type: 'json' };
import number from './entries/number-sky-body.json' with { type: 'json' };
import word from './entries/word-and-law.json' with { type: 'json' };
import story from './entries/story-and-arts.json' with { type: 'json' };
import tongues from './entries/many-tongues.json' with { type: 'json' };
import vast from './entries/vast-cosmos.json' with { type: 'json' };
import hymns from './entries/vedic-hymns.json' with { type: 'json' };
import realmData from './realms.json' with { type: 'json' };
import relationData from './relations.json' with { type: 'json' };
import threadData from './threads.json' with { type: 'json' };
import sayingData from './sayings.json' with { type: 'json' };
import workData from './library.json' with { type: 'json' };
import type { Entry, Realm, Relation, Saying, Thread, Work } from './types';

export const realms = realmData as Realm[];
export const entries: Entry[] = [
  veda,
  philosophy,
  number,
  word,
  story,
  tongues,
  vast,
  hymns,
].flat() as Entry[];
export const relations = relationData as Relation[];
export const threads = threadData as Thread[];
export const sayings = sayingData as Saying[];
export const works = workData as Work[];

const byId = new Map(entries.map((e) => [e.id, e]));
export const entry = (id: string) => byId.get(id);

export interface Link {
  other: Entry;
  relation: Relation;
  /** True when the entry asked about is the `from` end. */
  outward: boolean;
}

export function linksOf(id: string): Link[] {
  return relations.flatMap((relation) => {
    const outward = relation.from === id;
    if (!outward && relation.to !== id) return [];
    return [{ other: byId.get(outward ? relation.to : relation.from)!, relation, outward }];
  });
}
