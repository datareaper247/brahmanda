import { entry } from '../atlas';
import { fold } from '../atlas/search';
import { format } from '../router';
import { families, tiesOf, tradition, traditions } from '../traditions';
import type { Answer, Family, FamilyId, QuestionId, Teacher, Tradition } from '../traditions/types';
import { questions, tieWords } from '../traditions/types';
import { el, outside } from '../ui/dom';
import { renderControl } from '../ui/panel';
import { worlds } from '../worlds';

/** What a page may ask of the app while it stays open. */
export interface PageHost {
  /** Light these traditions in the grove. */
  light(ids: string[] | null): void;
  /** Keep the address in step. With `push`, Back returns to where it was. */
  remember(hash: string, options?: { title?: string; push?: boolean }): void;
}

export const questionIds = Object.keys(questions) as QuestionId[];
export const SILENT = 'The sources we read don’t say.';

export const familyOf = (id: FamilyId) => families.find((f) => f.id === id)!;
export const inFamily = (t: Tradition, id: string) =>
  t.family === id || Boolean(t.also?.some((f) => f === id));

/** The family's colour, for a stylesheet to use. It never stands without the family's name. */
export function tinted<T extends HTMLElement>(node: T, family: FamilyId) {
  node.style.setProperty('--family', familyOf(family).color);
  return node;
}

const year = (n: number) => (n < 0 ? `${-n} BCE` : `${n} CE`);
/** From the rough years. The tradition's own page has the careful wording. */
export function span({ from, until }: Tradition) {
  if (until === undefined) return `About ${year(from)}, and living`;
  const start = from < 0 === until < 0 ? String(Math.abs(from)) : year(from);
  return `About ${start} to ${year(until)}`;
}

/** Small numbers that open the sources they stand for. */
export function cites(t: Tradition, indexes: number[]) {
  return el(
    'span',
    { className: 'cites' },
    ...[...indexes]
      .sort((a, b) => a - b)
      .map((i) => {
        const source = t.sources[i]!;
        const link = outside(source.url, String(i + 1));
        link.title = source.label;
        link.setAttribute('aria-label', `Source ${i + 1}: ${source.label}`);
        return link;
      }),
  );
}

export function renderAnswer(t: Tradition, answer: Answer | undefined) {
  if (!answer) return el('p', { className: 'silent' }, SILENT);
  return el('p', { className: 'answer' }, answer.text, ' ', cites(t, answer.sources));
}

/** Parents first and each followed by its branches, oldest first. */
function asTree(list: Tradition[]) {
  const here = new Set(list.map((t) => t.id));
  const sorted = [...list].sort((a, b) => a.from - b.from);
  return {
    roots: sorted.filter((t) => !t.within || !here.has(t.within)),
    branches: (id: string) => sorted.filter((t) => t.within === id),
  };
}

const FIRST = -1500;
const LAST = 2000;
const along = (n: number) => `${Math.max(0, Math.min(1, (n - FIRST) / (LAST - FIRST))) * 100}%`;

function bar(t: Tradition) {
  const node = el('i', { className: t.until === undefined ? 'era era-living' : 'era' });
  node.style.setProperty('--from', along(t.from));
  node.style.setProperty('--until', along(t.until ?? LAST));
  node.setAttribute('aria-hidden', 'true');
  return node;
}

export function renderTraditionList(params: Record<string, string>, host: PageHost) {
  let family = families.some((f) => f.id === params.family) ? params.family! : 'all';
  let now = params.now === 'living' || params.now === 'past' ? params.now : 'all';
  const field = el('input', {
    type: 'search',
    value: params.find ?? '',
    placeholder: 'A name, place or teacher',
    attrs: { 'aria-label': 'Filter the traditions' },
  });
  const count = el('p', { className: 'count', attrs: { role: 'status' } });
  const list = el('div', { className: 'families' });

  const draw = () => {
    const words = fold(field.value).split(' ').filter(Boolean);
    const kept = traditions.filter((t) => {
      if (family !== 'all' && !inFamily(t, family)) return false;
      if (now !== 'all' && (now === 'living') !== (t.until === undefined)) return false;
      const all = fold(
        [t.id, t.name, t.where, t.line, ...[...t.teachers, ...t.texts].map((x) => x.name)].join(
          ' ',
        ),
      );
      return words.every((word) => all.includes(word)) || Boolean(t.native?.includes(field.value));
    });
    count.textContent = kept.length === 1 ? '1 tradition' : `${kept.length || 'No'} traditions`;
    list.replaceChildren(
      ...families.flatMap((f) => {
        // One that also belongs elsewhere is listed once, unless that family alone is asked for.
        if (family !== 'all' && family !== f.id) return [];
        const own = kept.filter((t) => t.family === f.id);
        const also = family !== 'all' ? kept.filter((t) => t.family !== f.id) : [];
        return own.length + also.length ? [renderFamily(f, own, also)] : [];
      }),
    );
    if (!kept.length)
      list.append(el('p', { className: 'none' }, 'None match all of that. Try a shorter word.'));
    return kept.length === traditions.length ? null : kept.map((t) => t.id);
  };
  const change = () => {
    host.light(draw());
    host.remember(
      format({
        page: 'traditions',
        params: {
          ...(family !== 'all' && { family }),
          ...(now !== 'all' && { now }),
          ...(field.value.trim() && { find: field.value.trim() }),
        },
      }),
    );
  };
  field.addEventListener('input', change);

  const body = [
    el(
      'div',
      { className: 'list-head' },
      el('h1', {}, 'Traditions'),
      el('a', { href: '#/compare', className: 'button' }, 'Side by side'),
    ),
    el(
      'p',
      { className: 'question' },
      'Each in its own terms, all asked the same eight questions. Some of them are not Hindu, or don’t agree that they are.',
    ),
    el(
      'div',
      { className: 'filters' },
      renderControl(
        {
          kind: 'choice',
          id: 'family',
          label: 'Family',
          options: [
            { value: 'all', label: 'Every family' },
            ...families.map((f) => ({ value: f.id, label: f.name })),
          ],
          initial: 'all',
        },
        family,
        (value) => {
          family = String(value);
          change();
        },
      ),
      renderControl(
        {
          kind: 'choice',
          id: 'now',
          label: 'Followed today',
          options: [
            { value: 'all', label: 'All' },
            { value: 'living', label: 'Living' },
            { value: 'past', label: 'Past' },
          ],
          initial: 'all',
        },
        now,
        (value) => {
          now = String(value);
          change();
        },
      ),
      field,
    ),
    count,
    el(
      'p',
      { className: 'era-key' },
      'Each line runs from 1500 BCE to today, lit for roughly the time we have evidence of.',
    ),
    list,
  ];
  return { body, focus: draw() };
}

function renderFamily(f: Family, own: Tradition[], also: Tradition[]) {
  const row = (t: Tradition, branches: Tradition[]): HTMLElement =>
    el(
      'li',
      {},
      el(
        'a',
        { href: `#/tradition/${t.id}` },
        el('strong', {}, t.name),
        el('small', {}, span(t)),
        bar(t),
        el('span', {}, t.line),
      ),
      branches.length > 0 &&
        el('ul', { attrs: { 'aria-label': `Branches of ${t.name}` } }, ...draw(branches)),
    );
  const tree = asTree(own);
  const draw = (list: Tradition[]) => list.map((t) => row(t, tree.branches(t.id)));
  return tinted(
    el(
      'section',
      { className: 'family' },
      el('h2', {}, f.name, ' ', el('span', { lang: 'sa' }, f.native)),
      el('p', { className: 'about' }, f.about),
      el('ul', { className: 'rows' }, ...draw(tree.roots)),
      also.length > 0 && el('h3', {}, 'Counted here as well'),
      also.length > 0 &&
        el('ul', { className: 'rows' }, ...also.map((t) => tinted(row(t, []), t.family))),
    ),
    f.id,
  );
}

export const sentence = (text: string) =>
  `${text.charAt(0).toUpperCase()}${text.slice(1).replace(/\.$/, '')}.`;

export function renderTradition(t: Tradition): HTMLElement[] {
  const parent = t.within ? tradition(t.within) : undefined;
  const branches = traditions.filter((other) => other.within === t.id);
  const nameLink = (other: Tradition) => el('a', { href: `#/tradition/${other.id}` }, other.name);
  const shown = worlds.filter((w) => t.worlds?.includes(w.id));

  const parts: (HTMLElement | false | undefined)[] = [
    tinted(
      el(
        'p',
        { className: 'place of-family' },
        ...listed(
          [t.family, ...(t.also ?? [])].map((id) =>
            el('a', { href: `#/traditions?family=${id}` }, familyOf(id).name),
          ),
        ),
      ),
      t.family,
    ),
    el('h1', {}, t.name),
    t.native !== undefined && el('p', { className: 'native', lang: t.lang ?? 'sa' }, t.native),
    el('p', { className: 'when' }, sentence(t.when)),
    el('p', { className: 'when' }, sentence(t.where)),
    parent && el('p', { className: 'when' }, 'A branch of ', nameLink(parent), '.'),
    branches.length > 0 &&
      el('p', { className: 'when' }, 'Its branches here: ', ...listed(branches.map(nameLink)), '.'),
    el('p', { className: 'sutra' }, t.line),
    el('p', { className: 'ours' }, 'Our own line, not a quotation'),
    ...t.account.map((text) => el('p', { className: 'gloss' }, text)),
    t.dispute !== undefined &&
      el('p', { className: 'dispute' }, el('strong', {}, 'In dispute. '), t.dispute),
    el(
      'div',
      { className: 'actions' },
      el('a', { href: `#/compare/${t.id}`, className: 'button' }, 'Compare with…'),
      ...shown.map((w) =>
        el(
          'a',
          { href: `#/${w.id}`, className: 'button button-plain' },
          `See it in 3D: ${w.short}`,
        ),
      ),
    ),
    el(
      'section',
      { className: 'eight' },
      el('h2', {}, 'Eight questions'),
      ...questionIds.flatMap((q) => [
        el('h3', {}, questions[q]),
        renderAnswer(t, t.answers[q]),
        el(
          'a',
          {
            href: `#/compare?q=${q}&family=${t.family}`,
            className: 'others',
            attrs: { 'aria-label': `Other ${familyOf(t.family).name} answers to: ${questions[q]}` },
          },
          'Other answers in this family',
        ),
      ]),
    ),
    el('section', {}, el('h2', {}, 'What its people do'), el('p', {}, t.practice)),
    renderPeople('Teachers', t.teachers),
    renderPeople('Books', t.texts),
    renderTies(t),
    t.entries.length > 0 &&
      el(
        'section',
        { className: 'ties' },
        el('h2', {}, 'In the net'),
        el(
          'ul',
          {},
          ...t.entries.flatMap((id) => {
            const e = entry(id);
            return e
              ? [el('li', {}, el('a', { href: `#/e/${id}` }, e.name), el('span', {}, e.sutra))]
              : [];
          }),
        ),
      ),
    el(
      'section',
      { className: 'refs' },
      el('h2', {}, 'Sources'),
      el('ol', {}, ...t.sources.map((s) => el('li', {}, outside(s.url, s.label)))),
    ),
  ];
  return parts.filter((p): p is HTMLElement => Boolean(p));
}

/** a, b and c */
export function listed(items: (HTMLElement | string)[]) {
  return items.flatMap((item, i) =>
    i === 0 ? [item] : [i === items.length - 1 ? ' and ' : ', ', item],
  );
}

function renderPeople(title: string, list: Teacher[]) {
  if (!list.length) return false;
  return el(
    'section',
    { className: 'ties' },
    el('h2', {}, title),
    el(
      'ul',
      {},
      ...list.map((x) =>
        el(
          'li',
          {},
          x.entry ? el('a', { href: `#/e/${x.entry}` }, x.name) : x.name,
          x.when && el('span', {}, sentence(x.when)),
        ),
      ),
    ),
  );
}

function renderTies(t: Tradition) {
  const groups = new Map<string, HTMLElement[]>();
  for (const tie of tiesOf(t.id)) {
    const outward = tie.from === t.id;
    const other = tradition(outward ? tie.to : tie.from);
    if (!other) continue;
    const word = tieWords[tie.type][outward ? 0 : 1];
    const item = el(
      'li',
      {},
      el('a', { href: `#/tradition/${other.id}` }, other.name),
      el('span', {}, tie.note),
      el('small', {}, ...listed(tie.sources.map((s) => outside(s.url, s.label)))),
    );
    groups.set(word, [...(groups.get(word) ?? []), item]);
  }
  if (!groups.size) return false;
  return el(
    'section',
    { className: 'ties' },
    el('h2', {}, 'Among the others'),
    ...[...groups].flatMap(([word, items]) => [
      el('h3', {}, sentence(word).slice(0, -1)),
      el('ul', {}, ...items),
    ]),
  );
}
