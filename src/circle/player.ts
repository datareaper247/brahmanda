import type { Stage } from '../stage/stage';
import { el } from '../ui/dom';
import { reviewNote } from '../ui/review';
import { worlds } from '../worlds';
import type { Shot, World, WorldScene } from '../worlds/types';
import { steps } from './steps';
import type { Step } from './steps';

/** Seconds a step stays before the flight goes on: time to fall in, then time to read. */
export function dwell(step: Step) {
  const words = `${step.line} ${step.turn ?? ''}`.split(/\s+/).length;
  return Math.min(18, 5 + words * 0.27);
}

export interface Host {
  stage: Stage | null;
  reducedMotion: boolean;
  /** Read and set the "hide the guesswork" switch, which the whole app shares. */
  guesswork: () => boolean;
  setGuesswork: (hidden: boolean) => void;
  leave: () => void;
}

/** The step's camera, drawn in on a tall screen. */
function framed({ shot, tall = 1 }: Step): Shot {
  if (tall === 1 || innerWidth / innerHeight >= 0.85) return shot;
  const position = shot.position.map((p, i) => shot.target[i]! + (p - shot.target[i]!) * tall);
  return { position: position as Shot['position'], target: shot.target };
}

const SVG = 'http://www.w3.org/2000/svg';

/** The steps as beads on a circle. */
function ring() {
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('viewBox', '-26 -26 52 52');
  svg.setAttribute('class', 'circle-ring');
  svg.setAttribute('aria-hidden', 'true');
  const shape = (name: string, attrs: Record<string, string | number>) => {
    const node = document.createElementNS(SVG, name);
    for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, String(value));
    svg.append(node);
    return node;
  };
  shape('circle', { r: 20, class: 'thread' });
  // The last step is the first seen again, so they share a bead.
  const count = steps.length - 1;
  const beads = Array.from({ length: count }, (_, i) => {
    const a = (i / count) * Math.PI * 2 - Math.PI / 2;
    return shape('circle', { cx: Math.cos(a) * 20, cy: Math.sin(a) * 20, r: 2, class: 'bead' });
  });
  return {
    svg,
    mark(index: number) {
      beads.forEach((bead, i) => {
        const here = i === index % count;
        bead.classList.toggle('here', here);
        bead.classList.toggle('seen', i <= index);
        bead.setAttribute('r', here ? '4' : '2');
      });
    },
  };
}

export function createCircle(host: Host) {
  const beads = ring();
  const count = el('p', { className: 'circle-count' });
  const title = el('h1', { attrs: { tabindex: '-1' } });
  const line = el('p', { className: 'circle-line' });
  const measure = el('p', { className: 'circle-measure' });
  const turn = el('p', { className: 'circle-turn' });
  const passage = el('p', { className: 'circle-passage' });
  const words = el(
    'div',
    { className: 'circle-words', attrs: { 'aria-live': 'polite', 'aria-atomic': 'true' } },
    title,
    line,
    turn,
    el('div', { className: 'circle-meta' }, measure, passage),
  );

  const button = (label: string, text: string, act: () => void) => {
    const node = el(
      'button',
      { type: 'button', className: 'circle-button', attrs: { 'aria-label': label } },
      text,
    );
    node.addEventListener('click', act);
    return node;
  };
  const back = button('Back one step', '‹', () => go(at - 1));
  const play = button('Pause', '❚❚', () => setPlaying(!playing));
  const forward = button('Forward one step', '›', () => go(at + 1));
  const guess = el('input', { type: 'checkbox' });
  guess.addEventListener('change', () => {
    host.setGuesswork(guess.checked);
    scene?.hideGuesswork(guess.checked);
  });
  const leave = button('Leave the circle', 'Leave', () => host.leave());
  leave.classList.add('circle-leave');
  const progress = el('span', { className: 'circle-progress' });
  // Keep the report out of the live narration and its target still while a reader uses it.
  const review = el('div', {});
  review.addEventListener('focusin', () => setPlaying(false));

  const root = el(
    'section',
    { className: 'circle', attrs: { 'aria-label': 'The Great Circle' } },
    el('div', { className: 'circle-top' }, beads.svg, count),
    leave,
    words,
    el(
      'div',
      { className: 'circle-bar' },
      back,
      play,
      forward,
      el('label', { className: 'switch' }, guess, 'Hide the guesswork'),
    ),
    review,
    progress,
  );

  let at = 0;
  let playing = !host.reducedMotion;
  let elapsed = 0;
  let running = false;
  /** Goes up with every move, so a slow load can tell it has been overtaken. */
  let move = 0;
  let world: World | null = null;
  let scene: WorldScene | null = null;
  let arriving = false;
  let ahead: { world: World; scene: Promise<WorldScene> } | null = null;
  let timer = 0;

  const load = (next: World) =>
    next.load({
      reducedMotion: host.reducedMotion,
      detail: host.stage!.detail,
      // The circle holds the camera itself.
      flyTo: () => {},
    });

  const drop = (pending: Promise<WorldScene>) =>
    void pending.then((unused) => host.stage?.discard(unused)).catch(() => {});

  function prepare() {
    const next = steps[(at + 1) % steps.length]!;
    if (!host.stage || next.world === world?.id || ahead?.world.id === next.world) return;
    if (ahead) drop(ahead.scene);
    const found = worlds.find((w) => w.id === next.world)!;
    const loading = { world: found, scene: load(found) };
    ahead = loading;
    // Forget a failed load, but not one that has since taken its place.
    loading.scene.catch(() => {
      if (ahead === loading) ahead = null;
    });
  }

  function tell(step: Step) {
    title.textContent = step.title;
    line.textContent = step.line;
    measure.textContent = step.measure ?? '';
    measure.hidden = !step.measure;
    turn.textContent = step.turn ?? '';
    turn.hidden = !step.turn;
    passage.replaceChildren(
      ...(step.passage
        ? [
            el(
              'a',
              { href: step.passage.url, target: '_blank', rel: 'noopener' },
              step.passage.locus,
            ),
          ]
        : [el('span', {}, 'Our own words. Go round again, or leave and look closer.')]),
    );
    words.classList.remove('arrive');
    void words.offsetWidth;
    words.classList.add('arrive');
    const shown = (at % (steps.length - 1)) + 1;
    count.textContent = `The Great Circle · ${shown} of ${steps.length - 1}`;
    beads.mark(at === steps.length - 1 ? 0 : at);
    back.disabled = at === 0;
  }

  async function show(index: number) {
    const mine = ++move;
    const from = steps[at]!;
    at = index;
    elapsed = 0;
    progress.style.transform = 'scaleX(0)';
    const step = steps[at]!;
    tell(step);
    const hash = at ? `#/circle/${at + 1}` : '#/circle';
    review.replaceChildren(reviewNote(hash, undefined, true));
    history.replaceState(null, '', hash);
    const stage = host.stage;
    if (!stage) return;
    const next = worlds.find((w) => w.id === step.world)!;
    if (world === next && scene) {
      // Any load still on its way has been overtaken.
      arriving = false;
      for (const [id, value] of Object.entries(step.set ?? {})) scene.set(id, value);
      stage.flyTo(framed(step), 4.5);
      prepare();
      return;
    }
    arriving = true;
    let loaded: WorldScene;
    try {
      if (ahead?.world === next) {
        const pending = ahead.scene;
        ahead = null;
        loaded = await pending;
      } else loaded = await load(next);
    } catch (error) {
      console.error(error);
      if (mine === move) arriving = false;
      return;
    }
    if (mine !== move || !running) return stage.discard(loaded);
    for (const [id, value] of Object.entries(step.set ?? {})) loaded.set(id, value);
    loaded.hideGuesswork(host.guesswork());
    const limits = { min: 0.1, max: 1000 };
    const first = !scene;
    // Fall inward only when going on; going back is a plain change of scene.
    const through = from.through ?? from.shot.target;
    world = next;
    scene = loaded;
    arriving = false;
    elapsed = 0;
    if (first || !steps[at - 1] || steps[at - 1] !== from)
      await stage.show(loaded, framed(step), limits);
    else stage.dive(loaded, framed(step), limits, through);
    prepare();
  }

  function go(index: number) {
    if (index < 0) return;
    // The last step is the first again: going on from it starts the second.
    void show(index >= steps.length ? 1 : index);
  }

  function setPlaying(next: boolean) {
    playing = next;
    play.textContent = playing ? '❚❚' : '▶';
    play.setAttribute('aria-label', playing ? 'Pause' : 'Play');
    if (host.stage) host.stage.drift = playing && !host.reducedMotion ? 0.006 : 0;
  }

  function tick() {
    if (!playing || arriving || document.hidden) return;
    elapsed += 0.1;
    const wait = dwell(steps[at]!);
    progress.style.transform = `scaleX(${Math.min(1, elapsed / wait)})`;
    if (elapsed >= wait) go(at + 1);
  }

  function onKey(e: KeyboardEvent) {
    if (e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]')) return;
    const control = (e.target as HTMLElement).closest?.('a, button, input');
    const act: Record<string, () => void> = {
      ArrowRight: () => go(at + 1),
      ArrowLeft: () => go(at - 1),
      PageDown: () => go(at + 1),
      PageUp: () => go(at - 1),
      Home: () => go(0),
      Escape: () => host.leave(),
      ...(!control && { ' ': () => setPlaying(!playing) }),
    };
    const found = act[e.key];
    if (!found) return;
    e.preventDefault();
    e.stopPropagation();
    found();
  }

  return {
    root,
    /** Start at a step, counted from 0. */
    start(index: number) {
      const wanted = Math.min(steps.length - 1, Math.max(0, index));
      if (running) {
        if (wanted !== at) go(wanted);
        return;
      }
      running = true;
      at = wanted;
      world = scene = null;
      guess.checked = host.guesswork();
      setPlaying(!host.reducedMotion);
      timer = window.setInterval(tick, 100);
      addEventListener('keydown', onKey, true);
      void show(wanted);
      play.focus({ preventScroll: true });
    },
    stop() {
      if (!running) return;
      running = false;
      move++;
      clearInterval(timer);
      removeEventListener('keydown', onKey, true);
      if (host.stage) host.stage.drift = 0;
      if (ahead) drop(ahead.scene);
      ahead = null;
      world = scene = null;
    },
    get running() {
      return running;
    },
  };
}
