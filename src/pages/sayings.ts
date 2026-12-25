import { entry, sayings } from '../atlas';
import type { Saying, Verdict } from '../atlas/types';
import { el, outside } from '../ui/dom';

const verdicts: Record<Verdict, string> = {
  'says so': 'Yes, the text says it',
  'in part': 'Partly',
  'a later reading': 'That’s a later reading',
  'not found': 'Not found in the text',
};

export function renderSayings(): HTMLElement[] {
  return [
    el('h1', {}, 'Did they really say that?'),
    el(
      'p',
      { className: 'question' },
      'Things often repeated about these books, in praise and in scorn, held up against the books themselves.',
    ),
    ...sayings.map(renderSaying),
  ];
}

function renderSaying(s: Saying) {
  return el(
    'details',
    { className: 'saying' },
    el(
      'summary',
      {},
      el('strong', {}, s.saying),
      el('span', { attrs: { 'data-verdict': s.verdict } }, verdicts[s.verdict]),
    ),
    ...s.answer.map((text) => el('p', {}, text)),
    el(
      'ul',
      {},
      ...s.sources.map((r) => el('li', {}, outside(r.url, r.label))),
      ...(s.entries ?? []).map((id) =>
        el('li', {}, el('a', { href: `#/e/${id}` }, `In the net: ${entry(id)!.name}`)),
      ),
    ),
  );
}
