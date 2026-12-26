import type { Tradition } from '../traditions/types';

/** What a thing must have to be searched. Entries already do. */
export interface Findable {
  name: string;
  native?: string;
  when?: string;
  sutra: string;
  gloss: string[];
}

/** A tradition in the shape of an entry, so that both are ranked together. */
export const findable = (t: Tradition): Findable & { tradition: string } => ({
  tradition: t.id,
  name: t.name,
  native: t.native,
  when: t.when,
  sutra: t.line,
  // The id is a plain spelling, and often the one people type.
  gloss: [t.id, t.where, ...t.account, ...[...t.teachers, ...t.texts].map((x) => x.name)],
});

/** Lower case, no diacritics, and the usual loose spellings brought together. */
export function fold(text: string) {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/sh/g, 's')
    .replace(/ch/g, 'c')
    .replace(/ri(?=[^aeiou]|$)/g, 'r')
    .replace(/[nm](?=[kgcjtdpb])/g, 'n')
    .replace(/w/g, 'v')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

export function search<T extends Findable>(entries: T[], query: string, limit = 12): T[] {
  const words = fold(query).split(' ').filter(Boolean);
  if (!words.length) return [];
  const scored = entries.flatMap((entry) => {
    const name = fold(entry.name);
    const rest = fold([entry.sutra, ...entry.gloss, entry.when ?? ''].join(' '));
    if (entry.native?.includes(query.trim())) return [{ entry, score: 20 }];
    let score = 0;
    for (const word of words) {
      if (name.startsWith(word)) score += 12;
      else if (name.includes(word)) score += 8;
      else if (rest.includes(word)) score += 1;
      else return [];
    }
    return [{ entry, score }];
  });
  return scored
    .sort((a, b) => b.score - a.score || a.entry.name.localeCompare(b.entry.name))
    .slice(0, limit)
    .map((s) => s.entry);
}
