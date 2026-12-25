import { works } from '../atlas';
import { fold } from '../atlas/search';
import type { Work } from '../atlas/types';
import { el, outside } from '../ui/dom';

const shelves = [...new Set(works.map((w) => w.shelf))];

export function renderLibrary(): HTMLElement[] {
  const list = el('div', { className: 'shelves' });
  const field = el('input', {
    type: 'search',
    placeholder: 'Filter by name or subject',
    attrs: { 'aria-label': 'Filter the library' },
  });
  const draw = () => {
    const words = fold(field.value);
    const kept = works.filter((w) => fold(`${w.name} ${w.holds} ${w.shelf}`).includes(words));
    list.replaceChildren(
      ...(kept.length
        ? shelves.flatMap((shelf) => renderShelf(shelf, kept))
        : [el('p', {}, 'Nothing here matches that. Try a shorter word.')]),
    );
  };
  field.addEventListener('input', draw);
  draw();
  return [
    el('h1', {}, 'The library'),
    el(
      'p',
      { className: 'question' },
      'Other people have spent decades copying, checking and explaining these texts. This is where to find their work. The licence is given as each project states it.',
    ),
    field,
    list,
  ];
}

function renderShelf(shelf: string, kept: Work[]) {
  const here = kept.filter((w) => w.shelf === shelf);
  if (!here.length) return [];
  return [
    el(
      'section',
      {},
      el('h2', {}, shelf),
      el(
        'ul',
        {},
        ...here.map((w) =>
          el('li', {}, outside(w.url, w.name), el('p', {}, w.holds), el('small', {}, w.licence)),
        ),
      ),
    ),
  ];
}
