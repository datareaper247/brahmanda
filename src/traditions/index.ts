import bauddha from './data/bauddha.json' with { type: 'json' };
import darshana from './data/darshana.json' with { type: 'json' };
import jaina from './data/jaina-and-others.json' with { type: 'json' };
import familyData from './data/families.json' with { type: 'json' };
import shaiva from './data/shaiva.json' with { type: 'json' };
import shakta from './data/shakta-and-many.json' with { type: 'json' };
import vaishnava from './data/vaishnava.json' with { type: 'json' };
import type { Family, Tie, Tradition } from './types';

interface Part {
  traditions: Tradition[];
  ties: Tie[];
}
const parts = [vaishnava, shaiva, shakta, darshana, bauddha, jaina] as unknown as Part[];

export const families = familyData as Family[];
export const traditions: Tradition[] = parts.flatMap((p) => p.traditions);
export const ties: Tie[] = parts.flatMap((p) => p.ties);

const byId = new Map(traditions.map((t) => [t.id, t]));
export const tradition = (id: string) => byId.get(id);
export const traditionsOfEntry = (id: string) => traditions.filter((t) => t.entries.includes(id));
export const tiesOf = (id: string) => ties.filter((t) => t.from === id || t.to === id);
