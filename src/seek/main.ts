import '@fontsource/mukta/400.css';
import '@fontsource/mukta/600.css';
import '@fontsource/tiro-devanagari-sanskrit/400.css';
import './style.css';
import { el, outside } from '../ui/dom';
import { done, goal, start, tap, tick } from './act';
import { closing, doubter, opening, realms } from './realms';
import type { Realm, Source } from './realms';
import { glow, painters } from './scenes';
import { Sound } from './sound';

const ISSUES = 'https://github.com/datareaper247/brahmanda/issues';
const canvas = document.querySelector('canvas')!;
const g = canvas.getContext('2d')!;
const stage = document.getElementById('stage')!;
const about = document.getElementById('about') as HTMLDialogElement;
const tools = document.getElementById('tools')!;
const sound = new Sound();

const still = matchMedia('(prefers-reduced-motion: reduce)');
let calm = still.matches;
let realm: Realm | null = null;
let index = 0;
let progress = start();
let held = false;
let breath = 0;
let clock = 0;
let visited = new Set<string>();
try {
  visited = new Set(JSON.parse(localStorage.getItem('seek.visited') ?? '[]') as string[]);
} catch {
  // Remembering is a convenience only.
}

const button = (label: string, onclick: () => void, extra: Record<string, unknown> = {}) =>
  el('button', { type: 'button', onclick, attrs: {}, ...extra }, label);

const labels = {
  unreviewed: 'Not yet reviewed',
  'reader-checked': 'Reader checked',
  disputed: 'Disputed',
  corrected: 'Corrected',
};

function report(where: Realm) {
  const page = `${location.origin}${location.pathname}#${where.id}`;
  return `${ISSUES}/new?template=correction.yml&where=${encodeURIComponent(page)}`;
}

function sourceBlock(s: Source) {
  return el(
    'div',
    { className: 'source' },
    el('p', {}, outside(s.url, `${s.work} ${s.locus}`)),
    s.original ? el('p', { className: 'original' }, s.original) : '',
    el('p', {}, s.quoted ? `“${s.words}” (${s.quoted})` : `In our words: ${s.words}`),
  );
}

function showSources() {
  if (!realm) return;
  const r = realm.review;
  about.replaceChildren(
    el('h2', {}, 'What the text says'),
    ...realm.sources.map(sourceBlock),
    el(
      'p',
      {},
      'The story as you meet it here is staged. Lines in quotation marks are retellings, not translations.',
    ),
    el(
      'p',
      {},
      `${labels[r.status]}${r.readers ? ` (${r.readers} readers, ${r.date})` : ''}. Reports need a free GitHub account.`,
    ),
    el(
      'p',
      {},
      outside(report(realm), 'Something wrong? Tell us'),
      ' · ',
      outside(`${ISSUES}?q=label%3Acorrection`, 'Public log'),
    ),
    button('Close', () => about.close()),
  );
  about.showModal();
}

/** Only the words of the current step are rebuilt; the buttons stay while you press them. */
function render() {
  held = false;
  progress = start();
  if (!realm) return sky();
  const beat = realm.beats[index]!;
  const act = beat.act;
  const controls: HTMLElement[] = [];
  const said = el('p', { className: 'said' });
  if (act.kind === 'next') controls.push(button(act.label, advance, { className: 'primary' }));
  if (act.kind === 'tap')
    controls.push(
      button(
        act.label,
        () => {
          if (done(act, progress)) return;
          progress = tap(progress);
          said.textContent = act.answers[progress.count - 1]!;
          sound.bell(progress.count);
          if (done(act, progress))
            controls[0]!.replaceWith(button('Go on', advance, { className: 'primary' }));
        },
        { className: 'primary' },
      ),
    );
  if (act.kind === 'hold' || act.kind === 'breathe') {
    const press = button(act.kind === 'hold' ? act.label : 'Hold to breathe in', () => {}, {
      className: 'primary press',
    });
    press.addEventListener('pointerdown', () => (held = true));
    press.addEventListener('keydown', (e) => {
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        held = true;
      }
    });
    press.addEventListener('keyup', () => (held = false));
    controls.push(press);
  }
  if (act.kind !== 'next') controls.push(button('Skip this step', advance, { className: 'quiet' }));
  stage.replaceChildren(
    el('p', { className: 'where' }, `${realm.title} · ${index + 1} of ${realm.beats.length}`),
    el('p', { className: 'text' }, beat.text),
    said,
    el('p', { className: 'hint' }, beat.hint ?? ''),
    el('div', { className: 'controls' }, ...controls),
    el('meter', {
      min: 0,
      max: 1,
      value: 0,
      hidden: act.kind === 'next' || act.kind === 'tap',
      attrs: { 'aria-label': 'Progress through this step' },
    }),
  );
  sound.bell(index);
}

function sky() {
  stage.replaceChildren(
    el('p', { className: 'verse' }, opening, el('cite', {}, 'Ṛgveda 10.129.3, tr. Griffith')),
    el('h1', {}, 'What do you seek?'),
    el(
      'nav',
      { className: 'questions', attrs: { 'aria-label': 'Questions' } },
      ...realms.map((r) =>
        el(
          'a',
          { href: `#${r.id}`, className: visited.has(r.id) ? 'visited' : '' },
          r.question,
          el('small', {}, `${r.path}${visited.has(r.id) ? ' · walked' : ''}`),
        ),
      ),
      el('a', { href: '#net' }, 'Show me the net', el('small', {}, 'all the answers together')),
    ),
  );
}

function net() {
  const said = el(
    'p',
    { className: 'text' },
    'Each jewel is a path that answers in its own way. None is placed above the others.',
  );
  stage.replaceChildren(
    el('h1', {}, 'The net of jewels'),
    said,
    el(
      'div',
      { className: 'questions' },
      ...realms.map((r) =>
        el(
          'a',
          { href: `#${r.id}`, className: visited.has(r.id) ? 'visited' : '' },
          r.title,
          el('small', {}, `${r.path}: ${r.question}`),
        ),
      ),
      button(doubter.path, () => (said.textContent = `“${doubter.words}” ${doubter.note}`)),
    ),
    el('p', { className: 'verse' }, closing, el('cite', {}, 'Ṛgveda 10.129.7, tr. Griffith')),
    el('p', {}, el('a', { href: '#' }, 'Back to the questions')),
  );
}

function advance() {
  if (!realm) return;
  if (index < realm.beats.length - 1) {
    index += 1;
    render();
    stage.querySelector<HTMLElement>('button')?.focus();
  } else {
    visited.add(realm.id);
    try {
      localStorage.setItem('seek.visited', JSON.stringify([...visited]));
    } catch {
      // See above.
    }
    location.hash = 'net';
  }
}

function route() {
  const id = location.hash.slice(1);
  realm = realms.find((r) => r.id === id) ?? null;
  index = 0;
  about.close();
  if (id === 'net') {
    held = false;
    progress = start();
    net();
  } else render();
  tools.querySelector<HTMLElement>('#sources')!.hidden = !realm;
}

tools.append(
  button('Sound off', () => {}, { id: 'sound', attrs: { 'aria-pressed': 'false' } }),
  button(calm ? 'Calm on' : 'Calm off', () => {}, {
    id: 'calm',
    attrs: { 'aria-pressed': String(calm) },
  }),
  button('Source', showSources, { id: 'sources' }),
);
const soundButton = tools.querySelector<HTMLButtonElement>('#sound')!;
soundButton.onclick = () => {
  const on = !sound.on;
  soundButton.textContent = on ? 'Sound on' : 'Sound off';
  soundButton.setAttribute('aria-pressed', String(on));
  void sound.set(on);
};
const calmButton = tools.querySelector<HTMLButtonElement>('#calm')!;
calmButton.onclick = () => {
  calm = !calm;
  calmButton.textContent = calm ? 'Calm on' : 'Calm off';
  calmButton.setAttribute('aria-pressed', String(calm));
};

canvas.addEventListener('pointerdown', () => (held = true));
for (const type of ['pointerup', 'pointercancel', 'blur'])
  addEventListener(type, () => (held = false));
addEventListener('keydown', (e) => {
  const onControl = e.target instanceof HTMLElement && e.target.closest('button, a, dialog');
  if (e.code === 'Space' && !onControl) {
    e.preventDefault();
    held = true;
  }
});
addEventListener('keyup', (e) => {
  if (e.code === 'Space') held = false;
});
addEventListener('hashchange', route);

let width = 0;
let height = 0;
function size() {
  const d = Math.min(devicePixelRatio || 1, 2);
  width = innerWidth;
  height = innerHeight;
  canvas.width = width * d;
  canvas.height = height * d;
  g.setTransform(d, 0, 0, d, 0, 0);
}
addEventListener('resize', size);
size();

let last = performance.now();
function frame(now: number) {
  // Real seconds drive the steps, so a slow phone is not made to hold longer.
  const seconds = Math.max(0, Math.min((now - last) / 1000, 0.5));
  last = now;
  if (!calm) clock += seconds;
  breath += ((held ? 1 : 0) - breath) * Math.min(seconds, 0.05) * 1.2;

  const beat = realm?.beats[index];
  let k = 0;
  if (beat && !about.open) {
    progress = tick(beat.act, progress, held, seconds);
    const total = goal(beat.act);
    k = total ? Math.min(progress.count / total, 1) : 0;
    const meter = stage.querySelector('meter');
    if (meter) meter.value = k;
    if (beat.act.kind !== 'tap' && done(beat.act, progress)) advance();
  }

  g.fillStyle = '#05040b';
  g.fillRect(0, 0, width, height);
  for (let i = 0; i < 220; i++) {
    const x = ((Math.sin(i * 91.7) + 1) / 2) * width;
    const y = ((Math.sin(i * 47.3 + 2) + 1) / 2) * height;
    g.fillStyle = `rgba(225,225,255,${0.25 + 0.2 * Math.sin(clock + i)})`;
    g.fillRect(x, y, 1.4, 1.4);
  }
  const m = Math.min(width, height * 0.8);
  const x = width / 2;
  const y = height * 0.3;
  const shown = realm?.beats[index];
  if (realm && shown) {
    painters[shown.scene]!({
      g,
      w: width,
      h: height,
      x,
      y,
      m,
      t: clock,
      breath,
      k,
      taps: progress.count,
      light: realm.light,
    });
  } else {
    realms.forEach((r, i) => {
      const a = (i / realms.length) * Math.PI * 2 - Math.PI / 2 + clock * 0.04;
      glow(
        g,
        x + Math.cos(a) * m * 0.3,
        height * 0.22 + Math.sin(a) * m * 0.2,
        visited.has(r.id) ? 44 : 26,
        r.light,
        0.9,
      );
    });
  }
  requestAnimationFrame(frame);
}

route();
requestAnimationFrame(frame);
