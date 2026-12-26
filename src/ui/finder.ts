import { findable, fold, search } from '../atlas/search';
import { worlds } from '../worlds';
import { el } from './dom';

/** Arrow keys move between the field and the results. Enter in the field takes the first. */
export function walkWithArrows(box: HTMLElement, field: HTMLElement, results: HTMLElement) {
  box.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp' && e.key !== 'Enter') return;
    const items = [...results.querySelectorAll<HTMLElement>('a, button')];
    const at = items.indexOf(document.activeElement as HTMLElement);
    if (e.key === 'Enter') {
      if (document.activeElement !== field) return;
      // The click may move the focus, and what it lands on must not be pressed as well.
      e.preventDefault();
      items[0]?.click();
      return;
    }
    e.preventDefault();
    const next = at + (e.key === 'ArrowDown' ? 1 : -1);
    (items[next] ?? field).focus();
  });
}

/** The search box. Opens with a click or the "/" key. */
export function createFinder() {
  const field = el('input', {
    type: 'search',
    placeholder: 'Zero, Pāṇini, dream, मेरु',
    attrs: { 'aria-label': 'Search the atlas', autocomplete: 'off' },
  });
  const results = el('ul', {});
  const dialog = el(
    'dialog',
    { className: 'finder', attrs: { 'aria-label': 'Search' } },
    field,
    results,
  );

  const row = (href: string, name: string, about: string, kind?: string) =>
    el(
      'li',
      {},
      el(
        'a',
        { href },
        el('strong', {}, name),
        kind && el('small', {}, kind),
        el('span', {}, about),
      ),
    );

  async function draw() {
    const query = field.value;
    const [{ entries }, { traditions }] = await Promise.all([
      import('../atlas'),
      import('../traditions'),
    ]);
    if (query !== field.value) return;
    const word = fold(query);
    const places = word
      ? worlds.filter((w) => fold(`${w.title} ${w.short}`).includes(word)).slice(0, 3)
      : [];
    const found = search([...entries, ...traditions.map(findable)], query);
    results.replaceChildren(
      ...places.map((w) => row(`#/${w.id}`, w.title, 'A world in 3D')),
      ...found.map((x) =>
        'tradition' in x
          ? row(`#/tradition/${x.tradition}`, x.name, x.sutra, 'Tradition')
          : row(`#/e/${x.id}`, x.name, x.sutra),
      ),
    );
    if (word && !places.length && !found.length)
      results.append(el('li', {}, 'Nothing by that name yet. Diacritics are optional.'));
  }

  field.addEventListener('input', () => void draw());
  walkWithArrows(dialog, field, results);
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog || (e.target as Element).closest('a')) dialog.close();
    // Closing hands focus back to the Search button. After a result it belongs to the new page.
    if ((e.target as Element).closest('a')) (document.activeElement as HTMLElement).blur();
  });

  const open = () => {
    if (dialog.open) return;
    dialog.showModal();
    field.select();
  };
  addEventListener('keydown', (e) => {
    const typing = (e.target as Element).closest?.('input, select, textarea, dialog');
    if (e.key !== '/' || typing || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    open();
  });
  return { dialog, open };
}
