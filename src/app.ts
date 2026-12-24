import { fromParam, toParam } from './controls';
import { stops } from './journey/stops';
import type { Stop } from './journey/stops';
import { format, parse } from './router';
import type { Route } from './router';
import { Tanpura } from './sound/tanpura';
import { isShown, Stage } from './stage/stage';
import { el } from './ui/dom';
import { renderControl, renderSources } from './ui/panel';
import { worlds } from './worlds';
import type { ControlValue, Shot, World, WorldScene } from './worlds/types';

const REPO = 'https://github.com/datareaper247/brahmanda';

/** Low over the outer oceans, looking in towards Meru. */
const homeShot: Shot = { position: [3.4, 2.5, 9.6], target: [0, 0.5, 0] };

export class App {
  private readonly canvas = el('canvas', {
    tabIndex: 0,
    attrs: {
      role: 'img',
      'aria-label': '3D scene. Arrow keys turn it, plus and minus zoom. The text describes it.',
    },
  });
  private readonly labels = el('div', { className: 'labels', attrs: { 'aria-hidden': 'true' } });
  private readonly panel = el('section', { className: 'panel', attrs: { 'aria-live': 'off' } });
  private readonly nav = el('nav', { className: 'worlds', attrs: { 'aria-label': 'Worlds' } });
  private readonly readout = el('p', { className: 'readout', attrs: { role: 'status' } });
  private readonly note = el('div', { className: 'note', attrs: { role: 'status' }, hidden: true });
  private readonly drawer = el('dialog', {
    className: 'drawer',
    attrs: { 'aria-labelledby': 'drawer-title' },
  });
  private readonly main = el('main', {}, this.panel);

  private readonly tanpura = new Tanpura();
  private stage: Stage | null = null;
  private world: World | null = null;
  private scene: WorldScene | null = null;
  private values: Record<string, ControlValue> = {};
  private guesswork = false;
  /** The camera the current world last asked for, given its settings. */
  private framing: { shot: Shot } = { shot: homeShot };
  /** Goes up on every navigation, so a slow load can tell it has been overtaken. */
  private visit = 0;
  private saving = 0;

  constructor(private readonly root: HTMLElement) {}

  start() {
    const sound = el(
      'button',
      { type: 'button', className: 'quiet', attrs: { 'aria-pressed': 'false' } },
      'Sound',
    );
    sound.addEventListener('click', async () => {
      if (this.tanpura.playing) this.tanpura.stop();
      else await this.tanpura.start();
      sound.setAttribute('aria-pressed', String(this.tanpura.playing));
    });
    const about = el('button', { type: 'button', className: 'quiet' }, 'About');
    about.addEventListener('click', () => this.openAbout());

    this.root.append(
      el('div', { className: 'stage' }, this.canvas, this.labels),
      el(
        'header',
        {},
        el('a', { href: '#/', className: 'wordmark' }, 'Brahmāṇḍa'),
        el('div', { className: 'tools' }, sound, about),
      ),
      this.main,
      this.note,
      el('p', { className: 'hint' }, 'Drag to turn. Tap something to see what it is.'),
      this.nav,
      this.drawer,
    );
    this.nav.append(
      ...worlds.map((w) => el('a', { href: `#/${w.id}`, attrs: { 'data-world': w.id } }, w.short)),
    );
    this.drawer.addEventListener('click', (e) => {
      if (e.target === this.drawer) this.drawer.close();
    });

    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    try {
      this.stage = new Stage(this.canvas, this.labels, reduced);
      this.stage.onPick = (hit) => this.showNote(hit && { name: hit.name, detail: hit.detail });
    } catch {
      // No WebGL. The text, sources and journey still work.
      document.body.classList.add('no-webgl');
      this.readout.textContent =
        'The 3D scenes need WebGL, which isn’t available in this browser. The text and sources are all here.';
    }

    addEventListener('resize', () => this.frame());
    addEventListener('hashchange', this.navigate);
    addEventListener('keydown', (e) => {
      if (e.key === 'Escape') this.showNote(null);
    });
    this.navigate();
  }

  private readonly navigate = () => {
    this.go(parse(location.hash)).catch((error) => {
      console.error(error);
      this.showNote({
        name: 'This world didn’t load',
        detail: 'Check your connection and reload the page.',
      });
    });
  };

  private async go(route: Route) {
    const visit = ++this.visit;
    clearTimeout(this.saving);
    const first = visit === 1;
    if (this.drawer.open) this.drawer.close();
    this.showNote(null);
    document.body.dataset.page = route.page;
    this.frame();

    if (route.page === 'journey') {
      const index = Math.min(stops.length, route.stop) - 1;
      const stop = stops[index]!;
      const world = worlds.find((w) => w.id === stop.world)!;
      this.renderStop(index);
      this.mark(null);
      if (!first) this.focusHeading();
      await this.open(world, stop.set ?? {}, stop.shot ?? world.shot, visit);
      if (visit === this.visit) this.stage?.flyTo(stop.shot ?? world.shot, 3);
      return;
    }

    const world = route.page === 'home' ? worlds[0]! : worlds.find((w) => w.id === route.id);
    if (!world) {
      location.replace('#/');
      return;
    }
    const params = route.page === 'world' ? route.params : {};
    if (params.bare) this.guesswork = params.bare === '1';
    const values = Object.fromEntries(
      world.controls.map((c) => [c.id, fromParam(c, params[c.id])]),
    );
    if (route.page === 'home') this.renderHome();
    else this.renderWorld(world, values);
    this.mark(route.page === 'home' ? null : world.id);
    if (!first) this.focusHeading();
    const shot = route.page === 'home' ? homeShot : null;
    await this.open(world, values, shot, visit);
    // The world may have been on stage already, for another page.
    if (visit === this.visit) this.stage?.flyTo(shot ?? this.framing.shot);
  }

  /** Bring a world on stage, or just update it if it's already there. */
  private async open(
    world: World,
    values: Record<string, ControlValue>,
    shot: Shot | null,
    visit: number,
  ) {
    document.title =
      document.body.dataset.page === 'home' ? 'Brahmāṇḍa' : `${world.title} · Brahmāṇḍa`;
    const defaults = Object.fromEntries(world.controls.map((c) => [c.id, c.initial]));
    this.values = { ...defaults, ...values };
    if (!this.stage) return;
    if (this.world !== world) {
      // Controls must not reach the old scene while the new one loads.
      this.world = null;
      this.scene = null;
      this.showReadout();
      const stage = this.stage;
      const framing = { shot: world.shot };
      const scene = await world.load({
        reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches,
        detail: stage.detail,
        flyTo: (next, seconds) => {
          framing.shot = next;
          if (this.scene === scene) stage.flyTo(next, seconds);
        },
      });
      if (visit !== this.visit) return scene.dispose();
      for (const [id, value] of Object.entries(this.values)) scene.set(id, value);
      scene.hideGuesswork(this.guesswork);
      this.world = world;
      this.framing = framing;
      this.scene = scene;
      this.showReadout();
      await stage.show(scene, shot ?? framing.shot, {
        min: world.minDistance,
        max: world.maxDistance,
      });
    } else {
      for (const [id, value] of Object.entries(this.values)) this.scene?.set(id, value);
      this.showReadout();
    }
  }

  /** Tell the stage which part of the screen the text covers. */
  private frame() {
    const portrait = innerWidth / innerHeight < 0.85;
    const home = document.body.dataset.page === 'home';
    this.stage?.setInset(
      portrait ? 0 : home ? innerWidth * 0.24 : Math.min(440, innerWidth * 0.36),
      portrait ? innerHeight * 0.48 : 0,
    );
  }

  /** Following a link inside the panel removes it, which would drop focus back to the top. */
  private focusHeading() {
    if (document.activeElement !== document.body) return;
    const heading = this.panel.querySelector('h1');
    heading?.setAttribute('tabindex', '-1');
    heading?.focus({ preventScroll: true });
  }

  private mark(id: string | null) {
    for (const link of this.nav.querySelectorAll('a')) {
      if (link.dataset.world === id) {
        link.setAttribute('aria-current', 'page');
        link.scrollIntoView({ block: 'nearest', inline: 'center' });
      } else link.removeAttribute('aria-current');
    }
  }

  private renderHome() {
    this.panel.replaceChildren(
      el('h1', {}, 'Brahmāṇḍa'),
      el('p', { className: 'native', lang: 'sa' }, 'ब्रह्माण्ड'),
      el(
        'p',
        { className: 'lede' },
        'The universe as Sanskrit texts describe it. A mountain wider at the top than the base, oceans of milk, a sky counted by the Moon.',
      ),
      el(
        'div',
        { className: 'actions' },
        el('a', { href: '#/journey/1', className: 'button' }, 'Take the journey'),
        el('a', { href: '#/rings', className: 'button button-plain' }, 'Explore the worlds'),
      ),
    );
  }

  private renderWorld(world: World, values: Record<string, ControlValue>) {
    const controls = world.controls.map((control) =>
      renderControl(control, values[control.id]!, (value) => {
        this.values[control.id] = value;
        this.scene?.set(control.id, value);
        this.showReadout();
        this.remember(world);
      }),
    );
    const guess = renderControl(
      { kind: 'toggle', id: 'guesswork', label: 'Hide the guesswork', initial: false },
      this.guesswork,
      (value) => {
        this.guesswork = Boolean(value);
        this.scene?.hideGuesswork(this.guesswork);
        this.remember(world);
      },
    );
    const sources = el('button', { type: 'button', className: 'link' }, 'Where this comes from');
    sources.addEventListener('click', () => this.openSources(world));

    this.panel.replaceChildren(
      el('p', { className: 'native', lang: 'sa' }, world.native),
      el('h1', {}, world.title),
      el('p', { className: 'question' }, world.question),
      el('div', { className: 'controls' }, ...controls),
      this.readout,
      this.renderMore(world),
      el('div', { className: 'evidence-row' }, guess, sources),
    );
    this.panel.scrollTop = 0;
  }

  /** The introduction, and in words everything that can be tapped in the scene. */
  private renderMore(world: World) {
    const parts = el('dl', {});
    const more = el(
      'details',
      {},
      el('summary', {}, 'More about this world'),
      el('p', {}, world.intro),
      parts,
    );
    more.addEventListener('toggle', () => {
      const shown = more.open ? (this.scene?.pickables ?? []) : [];
      parts.replaceChildren(
        ...shown
          .filter((p) => isShown(p.object))
          .flatMap((p) => [el('dt', {}, p.name), el('dd', {}, p.detail)]),
      );
    });
    return more;
  }

  private renderStop(index: number) {
    const stop = stops[index]!;
    const last = index === stops.length - 1;
    this.panel.replaceChildren(
      el('p', { className: 'progress' }, `${index + 1} of ${stops.length}`),
      el('h1', {}, stop.title),
      el('p', { className: 'telling' }, stop.text),
      ...(stop.locus ? [el('p', { className: 'locus' }, stop.locus)] : []),
      el(
        'div',
        { className: 'actions' },
        index > 0 &&
          el('a', { href: `#/journey/${index}`, className: 'button button-plain' }, 'Back'),
        last
          ? el('a', { href: '#/rings', className: 'button' }, 'Explore on your own')
          : el('a', { href: `#/journey/${index + 2}`, className: 'button' }, 'Next'),
        !last && el('a', { href: worldLink(stop), className: 'link' }, 'Stay and explore'),
      ),
    );
  }

  /** Keep the address bar in step with the controls, so any view can be shared. */
  private remember(world: World) {
    const params: Record<string, string> = {};
    for (const c of world.controls) {
      if (this.values[c.id] !== c.initial) params[c.id] = toParam(this.values[c.id]!);
    }
    if (this.guesswork) params.bare = '1';
    // Safari limits how often the address may change, and sliders fire a lot.
    clearTimeout(this.saving);
    this.saving = window.setTimeout(() => {
      history.replaceState(null, '', format({ page: 'world', id: world.id, params }));
    }, 200);
  }

  private showReadout() {
    if (!this.stage) return;
    this.readout.textContent = this.scene?.readout() ?? '';
  }

  private showNote(note: { name: string; detail: string } | null) {
    this.note.hidden = !note;
    this.note.replaceChildren(
      ...(note ? [el('strong', {}, note.name), el('span', {}, note.detail)] : []),
    );
  }

  private openDrawer(title: string, ...body: HTMLElement[]) {
    const close = el('button', { type: 'button', className: 'quiet' }, 'Close');
    close.addEventListener('click', () => this.drawer.close());
    this.drawer.replaceChildren(
      el('div', { className: 'drawer-head' }, el('h2', { id: 'drawer-title' }, title), close),
      el('div', { className: 'drawer-body' }, ...body),
    );
    this.drawer.showModal();
  }

  private openSources(world: World) {
    this.openDrawer('Where this comes from', ...renderSources(world));
  }

  private openAbout() {
    const link = (href: string, text: string) =>
      el('a', { href, target: '_blank', rel: 'noopener' }, text);
    this.openDrawer(
      'About',
      el(
        'p',
        {},
        'Brahmāṇḍa means “the egg of Brahmā”, which is to say, the universe. This is an atlas of some of the ways Sanskrit texts have pictured it.',
      ),
      el(
        'p',
        {},
        'Every scene is built from named passages. To draw a thing in 3D you also have to decide a great deal the passages leave open, so each world lists what the text says, what follows from it, and what we chose. “Hide the guesswork” takes out most of what we chose.',
      ),
      el(
        'p',
        {},
        'These are religious and philosophical works, and living ones. The atlas shows what they say. It doesn’t treat them as failed physics or as physics in disguise.',
      ),
      el(
        'p',
        {},
        'No Sanskritist has reviewed it yet. If you find a mistake, please ',
        link(`${REPO}/issues/new/choose`, 'report it'),
        '.',
      ),
      el('p', {}, link(REPO, 'Source code on GitHub')),
    );
  }
}

function worldLink({ world, set = {} }: Stop) {
  const params = Object.fromEntries(Object.entries(set).map(([id, v]) => [id, toParam(v)]));
  return format({ page: 'world', id: world, params });
}
