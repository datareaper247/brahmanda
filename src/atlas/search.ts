import type { Entry } from './types';

/** Lower case, no diacritics, and the usual loose spellings brought together. */
export function fold(text: string) {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/sh/g, 's')
    .replace(/ch/g, 'c')
    .replace(/ri(?=[^aeiou]|$)/g, 'r')
    .replace(/w/g, 'v')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

export function search(entries: Entry[], query: string, limit = 12): Entry[] {
  const words = fold(query).split(' ').filter(Boolean);
  if (!words.length) return [];
  const scored = entries.flatMap((entry) => {
    const name = fold(entry.name);
    const rest = fold([entry.sutra, ...entry.gloss, entry.when ?? ''].join(' '));
    let score = entry.native?.includes(query.trim()) ? 20 : 0;
    for (const word of words) {
      if (name.startsWith(word)) score += 12;
      else if (name.includes(word)) score += 8;
      else if (rest.includes(word)) score += 1;
      else if (!score) return [];
    }
    return score ? [{ entry, score }] : [];
  });
  return scored
    .sort((a, b) => b.score - a.score || a.entry.name.localeCompare(b.entry.name))
    .slice(0, limit)
    .map((s) => s.entry);
}
