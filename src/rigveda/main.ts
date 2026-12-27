import '@fontsource/mukta/400.css';
import '@fontsource/mukta/600.css';
import '@fontsource/tiro-devanagari-sanskrit/400.css';
import './style.css';
import { el, outside } from '../ui/dom';
import { reviewNote } from '../ui/review';
import { families, metres, select } from './data';
import type { Filter, Hymn, Row } from './data';

const app = document.getElementById('app')!;
const cache = new Map<string, Promise<unknown>>();

function load<T>(name: string): Promise<T> {
  let got = cache.get(name);
  if (!got) {
    got = fetch(`./${name}`).then((r) => {
      if (!r.ok) throw new Error(`${name}: ${r.status}`);
      return r.json();
    });
    got.catch(() => cache.delete(name));
    cache.set(name, got);
  }
  return got as Promise<T>;
}

const filter: Filter = {};

function option(value: string, label: string, chosen: string) {
  return el('option', { value, selected: value === chosen }, label);
}

function choose(label: string, all: string, chosen: string, options: [string, string][]) {
  return el(
    'select',
    { attrs: { 'aria-label': label } },
    option('', all, chosen),
    ...options.map(([value, text]) => option(value, text, chosen)),
  );
}

function list(index: Row[]): HTMLElement[] {
  const counts = new Map<string, number>();
  for (const row of index) counts.set(row[3], (counts.get(row[3]) ?? 0) + 1);
  const deities = [...counts].filter(([d]) => d).sort((a, b) => b[1] - a[1]);

  const book = choose(
    'Book',
    'All ten books',
    String(filter.book ?? ''),
    Array.from({ length: 10 }, (_, i): [string, string] => {
      const n = i + 1;
      const family = families[n] ? `, ${families[n]} family` : n === 9 ? ', Soma' : '';
      return [String(n), `Book ${n}${family}`];
    }),
  );
  const deity = choose(
    'Deity',
    'Every deity',
    filter.deity ?? '',
    deities.map(([d, n]): [string, string] => [d, `${d} (${n})`]),
  );
  const metre = choose(
    'Metre',
    'Any metre',
    filter.metre ?? '',
    metres.map(([name]): [string, string] => [name, name]),
  );
  const find = el('input', {
    type: 'search',
    placeholder: '10.129, or a deity or first words',
    value: filter.find ?? '',
    attrs: { 'aria-label': 'Find a hymn' },
  });

  const total = el('p', { className: 'dim', attrs: { role: 'status' } });
  const rows = el('ol', { className: 'hymns' });
  const draw = () => {
    filter.book = Number(book.value) || undefined;
    filter.deity = deity.value || undefined;
    filter.metre = metre.value || undefined;
    filter.find = find.value;
    const kept = select(index, filter);
    total.textContent = kept.length
      ? `${kept.length.toLocaleString('en')} ${kept.length === 1 ? 'hymn' : 'hymns'}`
      : 'No hymn matches. Try fewer filters.';
    rows.replaceChildren(
      ...kept.map(([b, h, verses, god, , first]) =>
        el(
          'li',
          {},
          el(
            'a',
            { href: `#/${b}/${h}` },
            el('b', {}, `${b}.${h}`),
            el('span', {}, god),
            el('i', { lang: 'sa-Latn' }, first),
            el('small', {}, `${verses} verses`),
          ),
        ),
      ),
    );
  };
  for (const control of [book, deity, metre]) control.addEventListener('change', draw);
  find.addEventListener('input', draw);
  draw();

  return [
    el('h1', {}, 'Ṛgveda'),
    el('p', { lang: 'sa', className: 'native' }, 'ऋग्वेदः'),
    el(
      'p',
      {},
      'All 1,028 hymns of the Śākala version, the one that has come down complete. Deity names follow a modern index, and metres are those named in each hymn’s traditional heading.',
    ),
    reviewNote('rigveda/'),
    el('div', { className: 'filters' }, book, deity, metre, find),
    total,
    rows,
    about(),
  ];
}

function hymnPage(index: Row[], b: number, hymn: Hymn): HTMLElement[] {
  const path = `/${b}/${hymn.h}`;
  const at = index.findIndex((r) => r[0] === b && r[1] === hymn.h);
  const step = (row: Row | undefined, label: string) =>
    row ? el('a', { href: `#/${row[0]}/${row[1]}` }, `${label} ${row[0]}.${row[1]}`) : el('span');

  const verses = hymn.v.map((verse, i) => {
    const n = i + 1;
    const id = `${path}/${n}`;
    let english: HTMLElement | null = null;
    if (verse.e) {
      const covers = hymn.paired && n < hymn.v.length ? `Verses ${n} and ${n + 1}: ` : '';
      english = el('p', { className: 'en', lang: 'en' }, covers + verse.e);
    } else if (!hymn.paired) {
      english = el('p', { className: 'en dim' }, 'Griffith’s English leaves this verse out.');
    }
    return el(
      'li',
      {},
      el(
        'div',
        { className: 'verse-head' },
        el('a', { id, href: `#${id}`, attrs: { 'aria-label': `Verse ${n}` } }, String(n)),
        reviewNote(`rigveda/#${id}`, undefined, true),
      ),
      el('p', { className: 'sa', lang: 'sa' }, verse.d),
      el('p', { className: 'iast', lang: 'sa-Latn' }, verse.p.join('\n')),
      english,
    );
  });

  const layers = (
    [
      ['sa', 'Devanagari'],
      ['iast', 'Transliteration'],
      ['en', 'English'],
    ] as const
  ).map(([name, label]) => {
    const box = el('input', {
      type: 'checkbox',
      checked: !app.classList.contains(`no-${name}`),
    });
    box.addEventListener('change', () => app.classList.toggle(`no-${name}`, !box.checked));
    return el('label', {}, box, ` ${label}`);
  });

  const family = families[b];
  return [
    el('h1', {}, `Ṛgveda ${b}.${hymn.h}`),
    el(
      'p',
      {},
      [hymn.deity && `Deity: ${hymn.deity}`, family && `${family} family`]
        .filter(Boolean)
        .join(' · '),
    ),
    el('p', { lang: 'sa', className: 'dim' }, hymn.heading),
    reviewNote(`rigveda/#${path}`),
    el('div', { className: 'layers' }, ...layers),
    el('ol', { className: 'verses' }, ...verses),
    el(
      'nav',
      {},
      step(index[at - 1], '← Hymn'),
      el('a', { href: '#/' }, 'All hymns'),
      step(index[at + 1], 'Hymn →'),
    ),
    about(),
  ];
}

function about() {
  const link = outside;
  return el(
    'footer',
    {},
    el(
      'p',
      {},
      'Devanagari from ',
      link('https://sa.wikisource.org/wiki/ऋग्वेदः', 'Sanskrit Wikisource'),
      ' (CC BY-SA 4.0), without pitch accents. Accented transliteration is A. Lubotsky’s text, split by pāda, from the ',
      link('https://zenodo.org/records/21527084', 'Zurich annotation corpus'),
      ' (CC BY 4.0). Deity names from ',
      link('https://zenodo.org/records/4601264', 'VedaWeb'),
      ' (CC BY 4.0). English by Ralph T. H. Griffith, 1896, public domain, from ',
      link('https://en.wikisource.org/wiki/The_Hymns_of_the_Rigveda', 'Wikisource'),
      '.',
    ),
    el(
      'p',
      {},
      'Griffith wrote in a Victorian idiom, and modern scholars read many verses differently. These copies were assembled by script and have not been proofread against print.',
    ),
  );
}

let turn = 0;

async function show() {
  const mine = ++turn;
  const [, b, h, v] = /^#\/(\d+)\/(\d+)(?:\/(\d+))?$/.exec(location.hash) ?? [];
  try {
    const index = await load<Row[]>('index.json');
    const hymn = b ? (await load<Hymn[]>(`book-${Number(b)}.json`))[Number(h) - 1] : undefined;
    if (mine !== turn) return;
    app.replaceChildren(...(hymn ? hymnPage(index, Number(b), hymn) : list(index)));
    document.title = `${hymn ? `Ṛgveda ${Number(b)}.${hymn.h}` : 'Ṛgveda'} · Brahmāṇḍa`;
    // The browser may have tried to follow the fragment before the book loaded.
    const verse = hymn && v && document.getElementById(`/${Number(b)}/${hymn.h}/${Number(v)}`);
    if (verse) {
      verse.setAttribute('aria-current', 'location');
      verse.focus({ preventScroll: true });
      verse.scrollIntoView();
    } else {
      scrollTo(0, 0);
    }
  } catch {
    if (mine !== turn) return;
    app.replaceChildren(
      el('p', {}, 'That hymn couldn’t be loaded. Check the address or your connection.'),
    );
  }
}

addEventListener('hashchange', () => void show());
void show();
