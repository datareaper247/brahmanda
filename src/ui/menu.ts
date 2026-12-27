import { worldGroups } from '../worlds';
import { el } from './dom';

/** The button in the bar, and the list of 3D worlds it opens. */
export function createWorldsMenu() {
  const here = el('span', {});
  const button = el(
    'button',
    { type: 'button', className: 'nav-item', attrs: { 'aria-haspopup': 'dialog' } },
    el('span', {}, 'Worlds', here),
  );
  const close = el('button', { type: 'button', className: 'quiet' }, 'Close');
  const row = (href: string, id: string, name: string, about: string) =>
    el(
      'li',
      {},
      el('a', { href, attrs: { 'data-page': id } }, el('strong', {}, name), el('span', {}, about)),
    );
  const dialog = el(
    'dialog',
    { className: 'finder menu', attrs: { 'aria-labelledby': 'menu-title' } },
    el('div', { className: 'menu-head' }, el('h2', { id: 'menu-title' }, 'Worlds in 3D'), close),
    el(
      'div',
      { className: 'menu-groups' },
      ...worldGroups.map((g) =>
        el(
          'section',
          {},
          el('h3', {}, g.name),
          el('ul', {}, ...g.worlds.map((w) => row(`#/${w.id}`, w.id, w.short, w.title))),
        ),
      ),
      el(
        'section',
        {},
        el('h3', {}, 'All in one flight'),
        el('ul', {}, row('#/circle', 'circle', 'The Great Circle', 'From the cosmos to the heart')),
      ),
    ),
  );
  const open = () => {
    dialog.showModal();
    dialog.querySelector<HTMLElement>('[aria-current]')?.focus();
  };
  button.addEventListener('click', open);
  close.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (e) => {
    const link = (e.target as Element).closest('a');
    if (e.target === dialog || link) dialog.close();
    // Closing hands focus back to the button. After a link it belongs to the new page.
    if (link) (document.activeElement as HTMLElement).blur();
  });

  return {
    button,
    dialog,
    open,
    /** Say which world is open, in the bar and in the list. */
    mark(id: string | null) {
      let name = '';
      for (const link of dialog.querySelectorAll('a')) {
        if (link.dataset.page !== id) link.removeAttribute('aria-current');
        else {
          link.setAttribute('aria-current', 'page');
          name = link.querySelector('strong')!.textContent;
        }
      }
      here.textContent = name && `: ${name}`;
      if (name) {
        button.setAttribute('aria-current', 'true');
        button.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      } else button.removeAttribute('aria-current');
    },
  };
}
