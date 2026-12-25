import type { Entry } from '../atlas/types';
import { fold, search } from '../atlas/search';
import { worlds } from '../worlds';
import { el } from './dom';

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

  const row = (href: string, name: string, about: string) =>
    el('li', {}, el('a', { href }, el('strong', {}, name), el('span', {}, about)));

  async function draw() {
    const query = field.value;
    const { entries } = await import('../atlas');
    if (query !== field.value) return;
    const word = fold(query);
    const places = word
      ? worlds.filter((w) => fold(`${w.title} ${w.short}`).includes(word)).slice(0, 3)
      : [];
    const found: Entry[] = search(entries, query);
    results.replaceChildren(
      ...places.map((w) => row(`#/${w.id}`, w.title, 'A world in 3D')),
      ...found.map((e) => row(`#/e/${e.id}`, e.name, e.sutra)),
    );
    if (word && !places.length && !found.length)
      results.append(el('li', {}, 'Nothing by that name yet. Diacritics are optional.'));
  }

  field.addEventListener('input', () => void draw());
  dialog.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp' && e.key !== 'Enter') return;
    const links = [...results.querySelectorAll('a')];
    const at = links.indexOf(document.activeElement as HTMLAnchorElement);
    if (e.key === 'Enter') {
      if (at < 0) links[0]?.click();
      return;
    }
    e.preventDefault();
    const next = at + (e.key === 'ArrowDown' ? 1 : -1);
    (links[next] ?? field).focus();
  });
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
