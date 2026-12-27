import '@fontsource/mukta/400.css';
import '@fontsource/mukta/600.css';
import '@fontsource/tiro-devanagari-sanskrit/400.css';
import './style.css';
import { el, outside } from '../ui/dom';
import { BREATH, done, goal, start, tap, tick } from './act';
import { closing, doubter, opening, realms } from './realms';
import type { Realm, Source } from './realms';
import { painters } from './scenes';
import { constellation } from './sky';
import { Sound } from './sound';
import { readAloud } from './voice';

const ISSUES = 'https://github.com/datareaper247/brahmanda/issues';
const hymn = '../rigveda/#/10/129';
const canvas = document.querySelector('canvas')!;
const g = canvas.getContext('2d');
const stage = document.getElementById('stage')!;
const about = document.getElementById('about') as HTMLDialogElement;
const tools = document.getElementById('tools')!;
const sound = new Sound();
const caption = el('p', { className: 'caption' });
const said = el('p', { className: 'said', attrs: { role: 'status' } });
const controls = el('div', { className: 'controls' });
const meter = el('meter', {
  min: 0,
  max: 1,
  attrs: { 'aria-label': 'Progress through this step' },
});

let calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
let realm: Realm | undefined;
let net = false;
let index = 0;
let progress = start();
let held = false;
let pointer: number | undefined;
let key: string | undefined;
let breath = 0;
let clock = 0;
let active = '';
let redraw = true;
let voice: ReturnType<typeof readAloud> | undefined;
let visited = new Set<string>();
try {
  visited = new Set(JSON.parse(localStorage.getItem('seek.visited') ?? '[]') as string[]);
} catch {
  // Remembering is a convenience only.
}

const button = (label: string, onclick: () => void, className = '') =>
  el('button', { type: 'button', onclick, className }, label);

const labels = {
  unreviewed: 'Not yet reviewed',
  'reader-checked': 'Reader checked',
  disputed: 'Disputed',
  corrected: 'Corrected',
};

function sourceBlock(s: Source) {
  return el(
    'div',
    { className: 'source' },
    el('p', {}, outside(s.url, `${s.work} ${s.locus}`)),
    s.original ? el('p', { className: 'original', lang: s.lang }, s.original) : '',
    el('p', {}, s.quoted ? `“${s.words}” (${s.quoted})` : `In our words · ${s.words}`),
  );
}

// Interrupted presses never count as a deliberate release.
function cancelPress() {
  held = false;
  key = undefined;
  pointer = undefined;
  progress = { ...progress, held: false, press: 0 };
}

function showSources() {
  cancelPress();
  voice?.stop();
  const r = realm?.review;
  const step = realm ? `#${realm.id} · step ${index + 1}` : net ? '#net' : '';
  const page = 'https://datareaper247.github.io/brahmanda/seek/' + step;
  const report = `${ISSUES}/new?template=correction.yml&where=${encodeURIComponent(page)}`;
  const notes = realm
    ? [el('p', {}, realm.staging), ...realm.sources.map(sourceBlock)]
    : [
        el(
          'p',
          {},
          el('a', { href: hymn }, `Ṛgveda 10.129.${net ? 7 : 3}`),
          ' · Excerpt from R. T. H. Griffith’s translation, ',
          outside(
            'https://en.wikisource.org/wiki/The_Hymns_of_the_Rigveda/Book_10/Hymn_129',
            'Wikisource transcription',
          ),
          '.',
        ),
      ];
  if (net) {
    notes.push(
      el(
        'p',
        {},
        'The jewels borrow an image of interdependence from ',
        outside('https://plato.stanford.edu/entries/buddhism-huayan/', 'Huayan Buddhism'),
        '. The paths we have placed here can disagree.',
      ),
      sourceBlock(doubter),
      el(
        'p',
        {},
        'This is a reconstruction. One witness is ',
        outside(
          'https://www.gutenberg.org/files/34125/34125-h/34125-h.htm',
          'Mādhava, chapter I, pp. 2–3',
        ),
        ', an opponent of the view.',
      ),
    );
  }
  about.replaceChildren(
    el('h2', { id: 'source-title' }, realm ? 'Story and source' : 'Sources'),
    ...notes,
    el(
      'p',
      {},
      el('strong', {}, labels[r?.status ?? 'unreviewed']),
      r?.readers ? ` (${r.readers} readers, ${r.date})` : '',
      '. Corrections are public and require a GitHub account.',
    ),
    el(
      'p',
      {},
      outside(report, 'Something wrong? Tell us'),
      ' · ',
      outside(`${ISSUES}?q=label%3Acorrection`, 'Public log'),
    ),
    button('Close', () => about.close(), 'primary'),
  );
  about.showModal();
  about.scrollTop = 0;
}

function advance() {
  if (!realm) return;
  if (index < realm.beats.length - 1) {
    index++;
    render();
  } else {
    visited.add(realm.id);
    try {
      localStorage.setItem('seek.visited', JSON.stringify([...visited]));
    } catch {
      // Storage is optional.
    }
    location.hash = 'net';
  }
}

function complete() {
  const focus = controls.contains(document.activeElement);
  cancelPress();
  const next = button('Go on', advance, 'primary');
  controls.replaceChildren(next);
  if (focus) next.focus({ preventScroll: true });
}

function updateCaption() {
  caption.textContent = sound.on ? sound.caption : `Sound cue · ${sound.caption}`;
}

function story(r: Realm) {
  const beat = r.beats[index]!;
  const act = beat.act;
  voice = readAloud(beat.text);
  sound.scene(r.id, index);
  updateCaption();
  said.textContent = '';
  meter.hidden = act.kind === 'next' || act.kind === 'tap';
  meter.value = 0;
  controls.replaceChildren();
  if (act.kind === 'next') controls.append(button(act.label, advance, 'primary'));
  if (act.kind === 'tap') {
    const knock = button(
      act.label,
      () => {
        progress = tap(progress);
        said.textContent = act.answers[progress.count - 1]!;
        sound.bell(progress.count);
        updateCaption();
        redraw = true;
        if (done(act, progress)) complete();
      },
      'primary',
    );
    controls.append(knock);
  }
  if (act.kind === 'hold' || act.kind === 'breathe') {
    const label = act.kind === 'hold' ? act.label : 'Hold to breathe in';
    const press = button(label, () => {}, 'primary press');
    press.onpointerdown = beginPointer;
    press.onkeydown = (event) => {
      if (event.key === ' ' || event.key === 'Enter') {
        event.preventDefault();
        if (!event.repeat && !held) {
          key = event.code;
          held = true;
        }
      }
    };
    press.onblur = cancelPress;
    controls.append(press);
  }
  if (act.kind !== 'next') controls.append(button('Skip this step', advance, 'quiet'));
  const breadcrumb = el('a', { href: '#' }, 'All questions');
  stage.replaceChildren(
    el(
      'p',
      { className: 'where' },
      breadcrumb,
      `  /  ${r.path}  /  ${index + 1} of ${r.beats.length}`,
    ),
    el('h1', {}, r.title),
    el('p', { className: 'text', id: 'narration' }, beat.text),
    said,
    el(
      'p',
      { className: 'hint' },
      beat.hint ?? '',
      act.kind === 'breathe'
        ? ` Press for ${BREATH} seconds and release, ${act.cycles} times. Breathe at your own pace.`
        : '',
    ),
    meter,
    controls,
    el('div', { className: 'audio' }, voice.button, caption),
    el('small', { className: 'credit' }, 'A retelling · Gestures and pictures are our own'),
  );
}

function link(r: Realm) {
  const walked = visited.has(r.id);
  const item = el(
    'a',
    { href: `#${r.id}`, className: walked ? 'visited' : '' },
    el('span', {}, net ? r.title : r.question),
    el('small', {}, `${r.path}${walked ? ' · walked' : ''}`),
  );
  item.style.setProperty('--jewel', r.light);
  item.onmouseenter = item.onfocus = () => {
    active = r.id;
    redraw = true;
  };
  item.onmouseleave = item.onblur = () => {
    active = '';
    redraw = true;
  };
  return item;
}

function questions() {
  const choices = el(
    'nav',
    { className: 'questions', attrs: { 'aria-label': 'Questions' } },
    ...realms.map(link),
  );
  const verse = el(
    'p',
    { className: 'verse' },
    net ? closing : opening,
    el('cite', {}, el('a', { href: hymn }, `Ṛgveda 10.129.${net ? 7 : 3}, tr. Griffith`)),
  );
  if (net) {
    const doubt = el(
      'p',
      { className: 'doubt', attrs: { role: 'status' } },
      'Follow another thread, or ask what ends with the body.',
    );
    choices.append(
      button('Cārvāka', () =>
        doubt.replaceChildren(
          doubter.words,
          ' ',
          outside(doubter.url, 'A reconstruction'),
          ' · Known in part through a critic’s account.',
        ),
      ),
    );
    stage.replaceChildren(
      el('h1', {}, 'The net of jewels'),
      doubt,
      choices,
      verse,
      el('a', { className: 'return', href: '#' }, 'Back to the questions'),
    );
  } else {
    stage.replaceChildren(
      el('h1', {}, 'What do you seek?'),
      verse,
      choices,
      el('a', { className: 'return', href: '#net' }, 'Show me the net'),
    );
  }
}

function render() {
  voice?.stop();
  voice = undefined;
  cancelPress();
  breath = 0;
  active = '';
  progress = start();
  redraw = true;
  document.body.classList.toggle('story', !!realm);
  document.body.style.setProperty('--accent', realm?.light ?? '255,207,137');
  if (realm) story(realm);
  else {
    sound.scene(null);
    questions();
  }
  const heading = stage.querySelector('h1')!;
  document.title = `${heading.textContent} · Seek · Brahmāṇḍa`;
  heading.tabIndex = -1;
  if (realm) heading.setAttribute('aria-describedby', 'narration');
  heading.focus({ preventScroll: true });
  scrollTo(0, 0);
}

function route() {
  const id = location.hash.slice(1);
  realm = realms.find((r) => r.id === id);
  net = id === 'net';
  index = 0;
  about.close();
  render();
}

const soundButton = button('Sound off', async () => {
  const wanted = !sound.on;
  soundButton.disabled = true;
  const on = await sound.set(wanted);
  soundButton.disabled = false;
  soundButton.textContent = on ? 'Sound on' : wanted ? 'Sound unavailable' : 'Sound off';
  soundButton.setAttribute('aria-pressed', String(on));
  updateCaption();
});
soundButton.setAttribute('aria-pressed', 'false');
const calmButton = button(calm ? 'Calm on' : 'Calm off', () => {
  calm = !calm;
  redraw = true;
  calmButton.textContent = calm ? 'Calm on' : 'Calm off';
  calmButton.setAttribute('aria-pressed', String(calm));
});
calmButton.setAttribute('aria-pressed', String(calm));
tools.append(soundButton, calmButton, button('Source', showSources));

function beginPointer(event: PointerEvent) {
  if (held || !event.isPrimary || event.button !== 0) return;
  (event.currentTarget as Element).setPointerCapture(event.pointerId);
  pointer = event.pointerId;
  held = true;
}

canvas.onpointerdown = beginPointer;
addEventListener('pointerup', (event) => {
  if (event.pointerId === pointer) {
    pointer = undefined;
    held = false;
  }
});
addEventListener('pointercancel', (event) => {
  if (event.pointerId === pointer) cancelPress();
});
addEventListener('blur', cancelPress);
controls.onkeydown = (event) => {
  if (event.repeat && (event.key === 'Enter' || event.key === ' ')) event.preventDefault();
};
addEventListener('keydown', (event) => {
  const target = event.target;
  if (target instanceof HTMLElement && target.closest('button, a, dialog')) return;
  if (event.code === 'Space' && realm && !about.open && !meter.hidden) {
    event.preventDefault();
    if (!event.repeat && !held) {
      key = event.code;
      held = true;
    }
  }
});
addEventListener('keyup', (event) => {
  if (event.code === key) {
    key = undefined;
    held = false;
  }
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    cancelPress();
    voice?.stop();
  }
  last = performance.now();
});
addEventListener('hashchange', route);
addEventListener('pagehide', () => {
  voice?.stop();
  void sound.set(false);
  soundButton.textContent = 'Sound off';
  soundButton.setAttribute('aria-pressed', 'false');
});

let width = 0;
let height = 0;
function size() {
  const d = Math.min(devicePixelRatio || 1, 2);
  width = canvas.clientWidth;
  height = canvas.clientHeight;
  canvas.width = width * d;
  canvas.height = height * d;
  g?.setTransform(d, 0, 0, d, 0, 0);
  redraw = true;
}
new ResizeObserver(size).observe(canvas);
size();

function draw(k: number) {
  if (!g || !width || !height) return;
  g.save();
  g.clearRect(0, 0, width, height);
  for (let i = 0; i < 320; i++) {
    const x = ((Math.sin(i * 91.7) + 1) / 2) * width;
    const y = ((Math.sin(i * 47.3 + 2) + 1) / 2) * height;
    g.fillStyle = `rgba(225,225,255,${0.32 + 0.21 * Math.sin(clock + i)})`;
    g.fillRect(x, y, 1.4, 1.4);
  }
  const frame = {
    g,
    w: width,
    h: height,
    x: width / 2,
    y: height / 2,
    m: Math.min(width, height * (realm ? 1.48 : 1)),
    t: clock,
    calm,
    breath: calm ? 0 : breath,
    k: calm ? 0 : k,
    taps: progress.count,
    light: realm?.light ?? '255,207,137',
  };
  if (realm) painters[realm.beats[index]!.scene]!(frame);
  else constellation(frame, net, visited, active);
  g.restore();
}

let last = performance.now();
function frame(now: number) {
  const seconds = Math.max(0, Math.min((now - last) / 1000, 0.5));
  last = now;
  const act = realm?.beats[index]?.act;
  if (!about.open && !document.hidden) {
    if (!calm) clock += seconds;
    breath += ((held ? 1 : 0) - breath) * Math.min(seconds, 0.05) * 1.2;
    if (act && act.kind !== 'next' && act.kind !== 'tap' && !done(act, progress)) {
      progress = tick(act, progress, held, seconds);
      meter.value = Math.min(progress.count / goal(act), 1);
      if (act.kind === 'breathe') {
        const ready = progress.press >= BREATH;
        const status = ready ? 'Release now' : `${progress.count} of ${act.cycles} complete`;
        if (said.textContent !== status) said.textContent = status;
      }
      if (done(act, progress)) complete();
    }
    if (!calm || redraw) {
      draw(act && goal(act) ? Math.min(progress.count / goal(act), 1) : 0);
      redraw = false;
    }
  }
  requestAnimationFrame(frame);
}

route();
requestAnimationFrame(frame);
