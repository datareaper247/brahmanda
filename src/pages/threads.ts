import { entry, threads } from '../atlas';
import type { Thread } from '../atlas/types';
import { el } from '../ui/dom';

export function renderThreadList(): HTMLElement[] {
  return [
    el('h1', {}, 'Threads'),
    el(
      'p',
      { className: 'question' },
      'Each one follows a single question through the net, from one jewel to the next.',
    ),
    el(
      'ul',
      { className: 'thread-list' },
      ...threads.map((t) =>
        el('li', {}, el('a', { href: `#/thread/${t.id}/1` }, t.title), el('span', {}, t.question)),
      ),
    ),
  ];
}

export function renderStep(thread: Thread, index: number): HTMLElement[] {
  const step = thread.steps[index]!;
  const here = entry(step.entry)!;
  const last = index === thread.steps.length - 1;
  const to = (i: number) => `#/thread/${thread.id}/${i + 1}`;
  return [
    el(
      'p',
      { className: 'progress' },
      el('a', { href: '#/thread' }, thread.title),
      `, ${index + 1} of ${thread.steps.length}`,
    ),
    el('h1', {}, here.name),
    ...(here.native
      ? [el('p', { className: 'native', lang: here.lang ?? 'sa' }, here.native)]
      : []),
    el('p', { className: 'telling' }, step.text),
    el(
      'div',
      { className: 'actions' },
      index > 0 && el('a', { href: to(index - 1), className: 'button button-plain' }, 'Back'),
      last
        ? el('a', { href: '#/thread', className: 'button' }, 'More threads')
        : el('a', { href: to(index + 1), className: 'button' }, 'Next'),
      el('a', { href: `#/e/${here.id}`, className: 'link' }, 'Read the full entry'),
    ),
  ];
}
