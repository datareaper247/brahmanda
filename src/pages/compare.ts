import { fold } from '../atlas/search';
import { format } from '../router';
import { families, ties, tiesOf, tradition, traditions } from '../traditions';
import type { QuestionId, Tradition } from '../traditions/types';
import { questions, tieWords } from '../traditions/types';
import { el, outside } from '../ui/dom';
import { walkWithArrows } from '../ui/finder';
import { renderControl } from '../ui/panel';
import { reviewNote } from '../ui/review';
import type { PageHost } from './traditions';
import {
  cites,
  familyOf,
  inFamily,
  listed,
  questionIds,
  renderAnswer,
  sentence,
  SILENT,
  span,
  tinted,
} from './traditions';

const MOST = 4;
/** A select is drawn afresh when it changes the page, and gets the focus back. */
const QUESTION = '.compare-bar .control:nth-child(1) select';
const FAMILY = '.compare-bar .control:nth-child(2) select';

/** Places to begin. Most of these argued with each other; the rest share a god. */
export const starters: { title: string; ids: string[]; q?: QuestionId }[] = [
  {
    title: 'Three Vedāntas on the self',
    ids: ['advaita', 'sri-vaishnava', 'madhva-sampradaya'],
    q: 'self',
  },
  {
    title: 'What is real: Advaita, Madhyamaka and Jain',
    ids: ['advaita', 'madhyamaka', 'digambara'],
    q: 'real',
  },
  {
    title: 'Three without the Veda: Buddhist, Jain and Ājīvika',
    ids: ['early-buddhism', 'digambara', 'ajivika'],
  },
  {
    title: 'For God, for the Veda alone, for neither',
    ids: ['nyaya', 'bhatta-mimamsa', 'lokayata'],
    q: 'divine',
  },
  {
    title: 'Two ways to be saved by the same Lord',
    ids: ['vadakalai', 'tenkalai'],
    q: 'path',
  },
  {
    title: 'Three who turn to Śiva',
    ids: ['shaiva-siddhanta', 'trika', 'virashaiva-lingayat'],
  },
  {
    title: 'How do we know? Logicians and a doubter',
    ids: ['nyaya', 'buddhist-logic', 'lokayata'],
    q: 'authority',
  },
  {
    title: 'Three ways to the Goddess',
    ids: ['srividya', 'kalikula', 'devi-village'],
    q: 'divine',
  },
];

interface State {
  ids: string[];
  q?: QuestionId;
  /** A family id or "all". Only when no ids are chosen. */
  family?: string;
}

const known = (list: string[]) => list.flatMap((id) => tradition(id) ?? []);

export function comparison(ids: string[], params: Record<string, string>) {
  const q = questionIds.find((id) => id === params.q);
  const family = families.find((f) => f.id === params.family)?.id;
  const state: State = {
    ids: known(ids)
      .map((t) => t.id)
      .slice(0, MOST),
    q,
  };
  if (!state.ids.length && (q || family || params.family === 'all')) {
    state.q ??= 'real';
    state.family = family ?? 'all';
  }
  return state;
}

export function titleOf({ ids, q, family }: State) {
  if (family) return questions[q!];
  if (ids.length < 2) return 'Side by side';
  return listed(known(ids).map((t) => t.name)).join('');
}

/** Which traditions the page is about, for the grove to light. */
export const shownIn = ({ ids, family }: State) => {
  if (family && family !== 'all')
    return traditions.filter((t) => inFamily(t, family)).map((t) => t.id);
  return ids.length ? ids : null;
};

const hashOf = ({ ids, q, family }: State) =>
  format({ page: 'compare', ids, params: { ...(q && { q }), ...(family && { family }) } });

export function renderCompare(start: State, host: PageHost): HTMLElement[] {
  let state = start;
  const root = el('div', { className: 'compare' });

  /** Change what is shown without leaving the page, so focus and place are kept. */
  const change = (next: State, push: boolean, focus?: string) => {
    state = next;
    draw();
    host.light(shownIn(state));
    host.remember(hashOf(state), { title: titleOf(state), push });
    if (focus) root.querySelector<HTMLElement>(focus)?.focus({ preventScroll: true });
  };

  const choose = (swap?: Tradition) =>
    openPicker(root, state.ids, swap, (id) => {
      const ids = swap ? state.ids.map((x) => (x === swap.id ? id : x)) : [...state.ids, id];
      change({ ids, q: state.q }, true, `[data-head='${id}'] a`);
    });

  const questionControl = (all: boolean, onChange: (q?: QuestionId) => void) =>
    renderControl(
      {
        kind: 'choice',
        id: 'q',
        label: 'Question',
        options: [
          ...(all ? [{ value: 'all', label: 'All eight questions' }] : []),
          ...questionIds.map((id) => ({ value: id, label: questions[id] })),
        ],
        initial: 'all',
      },
      state.q ?? 'all',
      (value) => onChange(questionIds.find((id) => id === value)),
    );

  const draw = () => {
    if (state.family) root.replaceChildren(...drawFamily(state.q!, state.family));
    else if (state.ids.length) root.replaceChildren(...drawSide(known(state.ids)));
    else root.replaceChildren(...drawStart());
    root.append(reviewNote(hashOf(state)));
  };

  function drawStart() {
    const begin = el('button', { type: 'button', className: 'button' }, 'Choose a tradition');
    begin.addEventListener('click', () => choose());
    return [
      el('h1', { tabIndex: -1 }, 'Side by side'),
      el(
        'p',
        { className: 'question' },
        'Set two, three or four traditions next to each other and read their answers to the same questions. Nothing here is scored.',
      ),
      el('div', { className: 'actions' }, begin),
      el(
        'section',
        {},
        el('h2', {}, 'Good places to begin'),
        el(
          'ul',
          { className: 'starters' },
          ...starters.flatMap(({ title, ids, q }) => {
            const list = known(ids);
            if (list.length < 2) return [];
            return el(
              'li',
              {},
              el(
                'a',
                { href: hashOf({ ids: list.map((t) => t.id), q }) },
                el('strong', {}, title),
                el('span', {}, listed(list.map((t) => t.name)).join('')),
              ),
            );
          }),
        ),
      ),
      el(
        'section',
        {},
        el('h2', {}, 'Or put one question to everyone'),
        el(
          'ul',
          { className: 'ask' },
          ...questionIds.map((q) =>
            el('li', {}, el('a', { href: hashOf({ ids: [], q, family: 'all' }) }, questions[q])),
          ),
        ),
      ),
    ];
  }

  function drawSide(list: Tradition[]) {
    const add = el(
      'button',
      { type: 'button', className: list.length < 2 ? 'button' : 'button button-plain' },
      list.length < 2 ? 'Choose another' : 'Add a tradition',
    );
    add.addEventListener('click', () => choose());

    const head = (t: Tradition) => {
      const swap = el('button', { type: 'button', className: 'quiet' }, 'Swap');
      swap.setAttribute('aria-label', `Swap ${t.name} for another`);
      swap.addEventListener('click', () => choose(t));
      const remove = el('button', { type: 'button', className: 'quiet' }, 'Remove');
      remove.setAttribute('aria-label', `Remove ${t.name}`);
      remove.addEventListener('click', () => {
        const ids = state.ids.filter((id) => id !== t.id);
        change({ ids, q: ids.length ? state.q : undefined }, true, 'h1');
      });
      return tinted(
        el(
          'li',
          { attrs: { 'data-head': t.id } },
          el(
            'div',
            {},
            el('a', { href: `#/tradition/${t.id}` }, t.name),
            el('small', {}, familyOf(t.family).name),
          ),
          el('div', { className: 'head-tools' }, swap, remove),
        ),
        t.family,
      );
    };

    const row = (title: string, cell: (t: Tradition) => HTMLElement) =>
      el(
        'section',
        {},
        el('h2', {}, title),
        el(
          'div',
          { className: 'cells' },
          ...list.map((t) => tinted(el('div', {}, el('h3', {}, t.name), cell(t)), t.family)),
        ),
      );

    const asked = state.q ? [state.q] : questionIds;
    const rows = asked.map((q) => row(questions[q], (t) => renderAnswer(t, t.answers[q])));
    if (!state.q) {
      rows.unshift(
        row('When and where', (t) => el('p', {}, `${sentence(t.when)} ${sentence(t.where)}`)),
      );
      rows.push(row('What do its people do?', (t) => el('p', {}, t.practice)));
      if (list.some((t) => t.dispute))
        rows.push(
          row('What is in dispute?', (t) =>
            t.dispute
              ? el('p', {}, t.dispute)
              : el('p', { className: 'silent' }, 'We have noted nothing here.'),
          ),
        );
    }

    const heading = el('h1', { tabIndex: -1 }, 'Side by side');
    if (list.length < 2)
      return [
        heading,
        el(
          'ul',
          { className: 'heads', attrs: { 'aria-label': 'Being compared' } },
          ...list.map(head),
        ),
        el('div', { className: 'actions' }, add),
        ...drawSuggestions(list[0]!),
      ];
    return [
      heading,
      el(
        'div',
        { className: 'compare-bar' },
        questionControl(true, (q) => change({ ids: state.ids, q }, false, QUESTION)),
        list.length < MOST && add,
      ),
      el(
        'div',
        { className: 'side', attrs: { 'data-count': String(list.length) } },
        el(
          'ul',
          { className: 'heads', attrs: { 'aria-label': 'Being compared' } },
          ...list.map(head),
        ),
        ...rows,
      ),
      ...drawBetween(list),
      el(
        'p',
        { className: 'footnote' },
        'The small numbers open the source of each answer. Each tradition’s own page lists them all.',
      ),
    ];
  }

  function drawSuggestions(t: Tradition) {
    const near = new Map<string, string>();
    for (const tie of tiesOf(t.id)) near.set(tie.from === t.id ? tie.to : tie.from, tie.note);
    for (const other of traditions) {
      if (near.has(other.id)) continue;
      if (other.within === t.id || other.id === t.within) near.set(other.id, other.line);
    }
    for (const other of traditions) {
      if (near.size >= 6) break;
      if (other.id !== t.id && other.family === t.family && !near.has(other.id))
        near.set(other.id, other.line);
    }
    return [
      el(
        'section',
        {},
        el('h2', {}, `To set beside ${t.name}`),
        el(
          'ul',
          { className: 'starters' },
          ...[...near].flatMap(([id, note]) => {
            const other = tradition(id);
            if (!other) return [];
            return el(
              'li',
              {},
              el(
                'a',
                { href: hashOf({ ids: [t.id, id], q: state.q }) },
                el('strong', {}, other.name),
                el('span', {}, note),
              ),
            );
          }),
        ),
      ),
    ];
  }

  function drawFamily(q: QuestionId, family: string) {
    const asked = traditions.filter((t) => family === 'all' || inFamily(t, family));
    const silent = asked.filter((t) => !t.answers[q]);
    const groups = family === 'all' ? families : [familyOf(family as Tradition['family'])];
    const card = (t: Tradition) =>
      tinted(
        el(
          'li',
          {},
          el('h3', {}, el('a', { href: `#/tradition/${t.id}` }, t.name)),
          el('small', {}, span(t)),
          el('p', {}, t.answers[q]!.text, ' ', cites(t, t.answers[q]!.sources)),
          el(
            'a',
            {
              href: hashOf({ ids: [t.id], q }),
              className: 'others',
              attrs: { 'aria-label': `Compare ${t.name} with another` },
            },
            'Compare with…',
          ),
        ),
        t.family,
      );
    return [
      el('h1', { tabIndex: -1 }, questions[q]),
      el(
        'div',
        { className: 'compare-bar' },
        questionControl(false, (next) => change({ ids: [], q: next!, family }, false, QUESTION)),
        renderControl(
          {
            kind: 'choice',
            id: 'family',
            label: 'Asked of',
            options: [
              { value: 'all', label: 'Every family' },
              ...families.map((f) => ({ value: f.id, label: f.name })),
            ],
            initial: 'all',
          },
          family,
          (value) => change({ ids: [], q, family: String(value) }, false, FAMILY),
        ),
        el('a', { href: '#/compare', className: 'button button-plain' }, 'Side by side'),
      ),
      ...groups.flatMap((f) => {
        const here = asked.filter(
          (t) => t.answers[q] && (family === 'all' ? t.family === f.id : true),
        );
        if (!here.length) return [];
        return el(
          'section',
          {},
          el('h2', {}, f.name),
          el('ul', { className: 'cards' }, ...here.map(card)),
        );
      }),
      ...(silent.length
        ? [
            el(
              'section',
              {},
              el('h2', {}, SILENT),
              el(
                'p',
                { className: 'silent' },
                ...listed(silent.map((t) => el('a', { href: `#/tradition/${t.id}` }, t.name))),
              ),
            ),
          ]
        : []),
    ];
  }

  draw();
  return [root];
}

/** What is known to have passed between the ones on the page. */
function drawBetween(list: Tradition[]) {
  const ids = list.map((t) => t.id);
  const between = ties.filter((tie) => ids.includes(tie.from) && ids.includes(tie.to));
  if (!between.length) return [];
  return [
    el(
      'section',
      { className: 'between' },
      el('h2', {}, 'Between them'),
      el(
        'ul',
        {},
        ...between.map((tie) =>
          el(
            'li',
            {},
            el(
              'strong',
              {},
              `${tradition(tie.from)!.name} ${tieWords[tie.type][0]} ${tradition(tie.to)!.name}`,
            ),
            el('p', {}, tie.note),
            el('small', {}, ...listed(tie.sources.map((s) => outside(s.url, s.label)))),
          ),
        ),
      ),
    ),
  ];
}

/** A list of every tradition not yet on the page, to add or to swap in. */
function openPicker(
  root: HTMLElement,
  taken: string[],
  swap: Tradition | undefined,
  onPick: (id: string) => void,
) {
  const label = swap ? `Swap ${swap.name} for` : 'Choose a tradition';
  const field = el('input', {
    type: 'search',
    placeholder: 'Filter by name',
    attrs: { 'aria-label': 'Filter by name', autocomplete: 'off' },
  });
  const close = el('button', { type: 'button', className: 'quiet' }, 'Close');
  const results = el('div', {});
  const dialog = el(
    'dialog',
    { className: 'finder picker', attrs: { 'aria-label': label } },
    el('div', { className: 'picker-head' }, el('h2', {}, label), close),
    field,
    results,
  );
  const draw = () => {
    const word = fold(field.value);
    results.replaceChildren(
      ...families.flatMap((f) => {
        const here = traditions.filter(
          (t) =>
            t.family === f.id &&
            !taken.includes(t.id) &&
            fold(`${t.name} ${t.id} ${f.name}`).includes(word),
        );
        if (!here.length) return [];
        return [
          el('h3', {}, f.name),
          el(
            'ul',
            {},
            ...here.map((t) => {
              const pick = el(
                'button',
                { type: 'button' },
                el('strong', {}, t.name),
                el('span', {}, span(t)),
              );
              pick.addEventListener('click', () => {
                dialog.close();
                onPick(t.id);
              });
              return el('li', {}, tinted(pick, f.id));
            }),
          ),
        ];
      }),
    );
    if (!results.childElementCount)
      results.append(el('p', { className: 'none' }, 'No tradition by that name here.'));
  };
  field.addEventListener('input', draw);
  walkWithArrows(dialog, field, results);
  close.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) dialog.close();
  });
  dialog.addEventListener('close', () => dialog.remove());
  draw();
  root.append(dialog);
  dialog.showModal();
  field.focus();
}
