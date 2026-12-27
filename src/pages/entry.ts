import { linksOf, realms } from '../atlas';
import type { Entry, Passage } from '../atlas/types';
import { relationWords } from '../atlas/types';
import type { Tradition } from '../traditions/types';
import { el, outside } from '../ui/dom';
import { reviewNote } from '../ui/review';
import { worlds } from '../worlds';

export function renderEntry(entry: Entry, traditions: Tradition[] = []): HTMLElement[] {
  const realm = realms.find((r) => r.id === entry.realm)!;
  const world = worlds.find((w) => w.id === entry.world);
  const parts: HTMLElement[] = [
    el('p', { className: 'place' }, el('a', { href: `#/net?realm=${realm.id}` }, realm.name)),
    el('h1', {}, entry.name),
  ];
  if (entry.native)
    parts.push(el('p', { className: 'native', lang: entry.lang ?? 'sa' }, entry.native));
  if (entry.when) parts.push(el('p', { className: 'when' }, sentence(entry.when)));
  parts.push(
    el('p', { className: 'sutra' }, entry.sutra),
    el('p', { className: 'ours' }, 'Our own line, not a quotation'),
  );
  parts.push(...entry.gloss.map((text) => el('p', { className: 'gloss' }, text)));
  if (entry.dispute)
    parts.push(el('p', { className: 'dispute' }, el('strong', {}, 'In dispute. '), entry.dispute));
  if (entry.passage) parts.push(renderPassage(entry.passage, entry.id));
  if (world)
    parts.push(
      el('a', { href: `#/${world.id}`, className: 'button' }, `See it in 3D: ${world.short}`),
    );
  parts.push(renderLinks(entry));
  if (traditions.length)
    parts.push(
      el(
        'section',
        { className: 'ties' },
        el('h2', {}, 'Traditions it belongs to'),
        el(
          'ul',
          {},
          ...traditions.map((t) =>
            el('li', {}, el('a', { href: `#/tradition/${t.id}` }, t.name), el('span', {}, t.line)),
          ),
        ),
      ),
    );
  parts.push(
    el(
      'section',
      { className: 'refs' },
      el('h2', {}, 'Read further'),
      el('ul', {}, ...entry.sources.map((s) => el('li', {}, outside(s.url, s.label)))),
    ),
  );
  return parts;
}

const sentence = (text: string) =>
  `${text.charAt(0).toUpperCase()}${text.slice(1).replace(/\.$/, '')}.`;

function renderPassage(p: Passage, entryId: string) {
  return el(
    'figure',
    { className: 'passage' },
    p.original && el('blockquote', { lang: p.lang ?? 'sa' }, p.original),
    p.translit && el('p', { className: 'translit', lang: `${p.lang ?? 'sa'}-Latn` }, p.translit),
    el('p', {}, p.english),
    el(
      'figcaption',
      {},
      outside(p.url, p.locus),
      p.translator === 'ours' ? '. Our translation.' : `. Translated by ${p.translator}.`,
      reviewNote(`#/e/${entryId}`, 'passage', true),
    ),
  );
}

function renderLinks(entry: Entry) {
  const groups = new Map<string, HTMLElement[]>();
  for (const { other, relation, outward } of linksOf(entry.id)) {
    const word = relationWords[relation.type][outward ? 0 : 1];
    const item = el(
      'li',
      {},
      el('a', { href: `#/e/${other.id}` }, other.name),
      relation.note ? el('span', {}, relation.note) : null,
    );
    groups.set(word, [...(groups.get(word) ?? []), item]);
  }
  return el(
    'section',
    { className: 'ties' },
    el('h2', {}, 'Threads from here'),
    ...[...groups].flatMap(([word, items]) => [
      el('h3', {}, sentence(word).slice(0, -1)),
      el('ul', {}, ...items),
    ]),
  );
}
