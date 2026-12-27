import type { createCircle } from './circle/player';
import { fromParam, toParam } from './controls';
import { stops } from './journey/stops';
import type { Stop } from './journey/stops';
import { format, parse } from './router';
import type { Route } from './router';
import { Tanpura } from './sound/tanpura';
import { isShown, Stage } from './stage/stage';
import { el, outside } from './ui/dom';
import { createFinder } from './ui/finder';
import { createWorldsMenu } from './ui/menu';
import { renderControl, renderSources } from './ui/panel';
import { reviewNote } from './ui/review';
import { worlds } from './worlds';
import { grove } from './worlds/grove';
import { net } from './worlds/net';
import type { PageHost } from './pages/traditions';
import type { ControlValue, Shot, World, WorldScene } from './worlds/types';

const REPO = 'https://github.com/datareaper247/brahmanda';

type Values = Record<string, ControlValue>;
/** Pages of words, which have the net or the grove behind them. */
type ReadingRoute = Exclude<Route, { page: 'home' | 'world' | 'journey' | 'circle' }>;

interface Reading {
  title: string;
  /** Which link in the navigation bar to mark. */
  nav: string;
  body: HTMLElement[];
  /** Override the route when a step was clamped or the address contains a private search. */
  reviewPath?: string;
  world?: World;
  focus?: string[] | null;
}

interface Opening {
  values?: Values;
  shot?: Shot;
  /** Entries to light in the net, or traditions in the grove. */
  focus?: string[] | null;
  title?: string;
}

/** Low over the outer oceans, looking in towards Meru. */
const homeShot: Shot = { position: [3.4, 2.5, 9.6], target: [0, 0.5, 0] };

/** How much of an upright screen the words take, where it isn't the usual half. */
const pageShare: Record<string, number> = { traditions: 0.7, tradition: 0.62 };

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
  private readonly nav = el('nav', { className: 'worlds', attrs: { 'aria-label': 'Main' } });
  private readonly readout = el('p', { className: 'readout', attrs: { role: 'status' } });
  private readonly note = el('div', { className: 'note', attrs: { role: 'status' }, hidden: true });
  private readonly drawer = el('dialog', {
    className: 'drawer',
    attrs: { 'aria-labelledby': 'drawer-title' },
  });
  private readonly main = el('main', {}, this.panel);

  private readonly menu = createWorldsMenu();
  private readonly finder = createFinder();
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
  /** What to light. Kept here because a page can change it while its world is still loading. */
  private lit: string[] | null = null;
  private circle: ReturnType<typeof createCircle> | null = null;

  constructor(private readonly root: HTMLElement) {}

  start() {
    const sound = el(
      'button',
      { type: 'button', className: 'quiet tanpura', attrs: { 'aria-pressed': 'false' } },
      'Tanpura',
    );
    sound.addEventListener('click', async () => {
      if (this.tanpura.playing) this.tanpura.stop();
      else await this.tanpura.start();
      sound.setAttribute('aria-pressed', String(this.tanpura.playing));
    });
    const find = el('button', { type: 'button', className: 'quiet' }, 'Search');
    find.addEventListener('click', this.finder.open);
    const about = el('button', { type: 'button', className: 'quiet' }, 'About');
    about.addEventListener('click', () => this.openAbout());

    this.root.append(
      el('div', { className: 'stage' }, this.canvas, this.labels),
      el(
        'header',
        {},
        el('a', { href: '#/', className: 'wordmark' }, 'Brahmāṇḍa'),
        el('div', { className: 'tools' }, find, sound, about),
      ),
      this.main,
      this.note,
      el('p', { className: 'hint' }, 'Drag to turn. Tap something to see what it is.'),
      this.nav,
      this.drawer,
      this.finder.dialog,
    );
    this.nav.append(
      this.menu.button,
      ...[
        ['traditions', 'Traditions'],
        [net.id, 'Net'],
        ['thread', 'Threads'],
        ['sayings', 'Sayings'],
        ['library', 'Library'],
      ].map(([id, name]) =>
        el('a', { href: `#/${id}`, className: 'nav-item', attrs: { 'data-page': id! } }, name!),
      ),
    );
    this.addNavArrows();
    this.nav.append(this.menu.dialog);
    this.drawer.addEventListener('click', (e) => {
      if (e.target === this.drawer) this.drawer.close();
    });

    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    try {
      this.stage = new Stage(this.canvas, this.labels, reduced);
      this.stage.onPick = (hit) => {
        // A touch on the sky must not end the flight.
        if (document.body.dataset.page === 'circle') return;
        if (hit?.href) location.hash = hit.href;
        else this.showNote(hit && { name: hit.name, detail: hit.detail });
      };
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

  /** The row can be wider than a phone, so say so and offer a way along it. */
  private addNavArrows() {
    const arrow = (side: 'back' | 'on', label: string, text: string) => {
      const node = el(
        'button',
        { type: 'button', className: `nav-arrow nav-${side}`, attrs: { 'aria-label': label } },
        text,
      );
      node.addEventListener('click', () =>
        this.nav.scrollBy({ left: (side === 'on' ? 0.7 : -0.7) * this.nav.clientWidth }),
      );
      return node;
    };
    const back = arrow('back', 'Earlier in the list', '‹');
    const on = arrow('on', 'More in the list', '›');
    this.nav.prepend(back);
    this.nav.append(on);
    const update = () => {
      back.classList.toggle('spent', this.nav.scrollLeft < 2);
      on.classList.toggle(
        'spent',
        this.nav.scrollLeft > this.nav.scrollWidth - this.nav.clientWidth - 2,
      );
    };
    this.nav.addEventListener('scroll', update, { passive: true });
    new ResizeObserver(update).observe(this.nav);
  }

  private readonly navigate = () => {
    this.go(parse(location.hash)).catch((error) => {
      console.error(error);
      this.showNote({
        name: 'This page didn’t load',
        detail: 'Check your connection and reload the page.',
      });
    });
  };

  private async go(route: Route) {
    const visit = ++this.visit;
    clearTimeout(this.saving);
    const first = visit === 1;
    if (this.drawer.open) this.drawer.close();
    this.finder.dialog.close();
    this.menu.dialog.close();
    this.showNote(null);
    document.body.dataset.page = route.page;
    // Behind a comparison the scene is all but invisible, and must not be tapped by accident.
    this.canvas.inert = route.page === 'compare';
    if (this.stage) this.stage.resting = route.page === 'compare';
    if (route.page === 'circle') return this.goCircle(route.step, visit);
    this.circle?.stop();
    this.circle?.root.remove();
    this.frame();

    if (route.page === 'journey') {
      const index = Math.min(stops.length, route.stop) - 1;
      const stop = stops[index]!;
      const world = worlds.find((w) => w.id === stop.world)!;
      this.renderStop(index);
      this.mark(null);
      if (!first) this.focusHeading();
      await this.open(world, visit, { values: stop.set, shot: stop.shot });
      if (visit === this.visit) this.stage?.flyTo(stop.shot ?? this.framing.shot, 3);
      return;
    }

    if (route.page !== 'home' && route.page !== 'world') return this.goAtlas(route, visit, first);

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
    const shot = route.page === 'home' ? homeShot : undefined;
    await this.open(world, visit, { values, shot });
    // The world may have been on stage already, for another page.
    if (visit === this.visit) this.stage?.flyTo(shot ?? this.framing.shot);
  }

  /** One unbroken flight. It has the stage to itself until the visitor leaves. */
  private async goCircle(step: number, visit: number) {
    const { createCircle } = await import('./circle/player');
    if (visit !== this.visit) return;
    document.title = 'The Great Circle · Brahmāṇḍa';
    this.panel.replaceChildren();
    // Whatever was on stage is the circle's to replace, and must be loaded again afterwards.
    this.world = null;
    this.scene = null;
    this.circle ??= createCircle({
      stage: this.stage,
      reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches,
      guesswork: () => this.guesswork,
      setGuesswork: (hidden) => (this.guesswork = hidden),
      leave: () => (location.hash = '#/'),
    });
    if (!this.circle.root.isConnected) this.root.append(this.circle.root);
    this.frame();
    this.circle.start(step - 1);
  }

  /** Pages made from the atlas's entries, with the net behind them, or from its traditions. */
  private async goAtlas(route: ReadingRoute, visit: number, first: boolean) {
    const atlas = await import('./atlas');
    if (visit !== this.visit) return;
    const content = await this.atlasPage(route, atlas);
    if (visit !== this.visit) return;
    if (!content) {
      location.replace(route.page === 'tradition' ? '#/traditions' : '#/net');
      return;
    }
    // Comparisons redraw their own report link as the selection changes.
    if (route.page !== 'compare')
      content.body.push(reviewNote(content.reviewPath ?? format(route)));
    this.panel.replaceChildren(...content.body);
    this.panel.scrollTop = 0;
    this.mark(content.nav);
    if (!first) this.focusHeading();
    await this.open(content.world ?? net, visit, { focus: content.focus, title: content.title });
    if (visit === this.visit) this.stage?.flyTo(this.framing.shot);
  }

  private async atlasPage(
    route: ReadingRoute,
    atlas: typeof import('./atlas'),
  ): Promise<Reading | null> {
    switch (route.page) {
      case 'entry': {
        const entry = atlas.entry(route.id);
        if (!entry) return null;
        const [{ renderEntry }, { traditionsOfEntry }] = await Promise.all([
          import('./pages/entry'),
          import('./traditions'),
        ]);
        const body = renderEntry(entry, traditionsOfEntry(entry.id));
        return { title: entry.name, nav: net.id, body, focus: [entry.id] };
      }
      case 'thread': {
        const thread = atlas.threads.find((t) => t.id === route.id);
        if (!thread) return null;
        const { renderStep } = await import('./pages/threads');
        const at = Math.min(thread.steps.length, route.step) - 1;
        return {
          title: thread.title,
          nav: 'thread',
          body: renderStep(thread, at),
          reviewPath: `#/thread/${thread.id}/${at + 1}`,
          focus: thread.steps.slice(0, at + 1).map((s) => s.entry),
        };
      }
      case 'threads': {
        const { renderThreadList } = await import('./pages/threads');
        return { title: 'Threads', nav: 'thread', body: renderThreadList() };
      }
      case 'sayings': {
        const { renderSayings } = await import('./pages/sayings');
        return { title: 'Did they really say that?', nav: 'sayings', body: renderSayings() };
      }
      case 'library': {
        const { renderLibrary } = await import('./pages/library');
        return { title: 'The library', nav: 'library', body: renderLibrary() };
      }
      case 'traditions': {
        const { renderTraditionList } = await import('./pages/traditions');
        const page = renderTraditionList(route.params, this.pageHost());
        return {
          title: 'The traditions',
          nav: 'traditions',
          world: grove,
          reviewPath: '#/traditions',
          ...page,
        };
      }
      case 'tradition': {
        const [{ tradition }, { renderTradition }] = await Promise.all([
          import('./traditions'),
          import('./pages/traditions'),
        ]);
        const t = tradition(route.id);
        if (!t) return null;
        const body = renderTradition(t);
        return { title: t.name, nav: 'traditions', world: grove, body, focus: [t.id] };
      }
      case 'compare': {
        const page = await import('./pages/compare');
        const state = page.comparison(route.ids, route.params);
        return {
          title: page.titleOf(state),
          nav: 'traditions',
          world: grove,
          body: page.renderCompare(state, this.pageHost()),
          focus: page.shownIn(state),
        };
      }
    }
  }

  /** Lets a page change what is lit and what the address says, for as long as it is the page. */
  private pageHost(): PageHost {
    const visit = this.visit;
    return {
      light: (ids) => {
        if (visit !== this.visit) return;
        this.lit = ids;
        if (this.world === grove) this.scene?.focus?.(ids);
      },
      remember: (hash, { title, push } = {}) => {
        if (visit !== this.visit) return;
        if (title) document.title = `${title} · Brahmāṇḍa`;
        if (push) clearTimeout(this.saving);
        if (push) return history.pushState(null, '', hash);
        this.save(hash);
      },
    };
  }

  /** Bring a world on stage, or just update it if it's already there. */
  private async open(world: World, visit: number, { values, shot, focus, title }: Opening) {
    document.title =
      document.body.dataset.page === 'home' ? 'Brahmāṇḍa' : `${title ?? world.title} · Brahmāṇḍa`;
    const defaults = Object.fromEntries(world.controls.map((c) => [c.id, c.initial]));
    this.values = { ...defaults, ...values };
    this.lit = focus ?? null;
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
      scene.focus?.(this.lit);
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
      this.scene?.focus?.(this.lit);
      this.scene?.hideGuesswork(this.guesswork);
      this.showReadout();
    }
  }

  /** Tell the stage which part of the screen the text covers. */
  private frame() {
    const portrait = innerWidth / innerHeight < 0.85;
    if (document.body.dataset.page === 'circle') {
      // The words lie along the bottom; the sky above them is all the scene's.
      const bottom = portrait ? (innerHeight < 700 ? 0.38 : 0.3) : 0.29;
      this.stage?.setInset(0, innerHeight * bottom, portrait ? 36 : 12);
      return;
    }
    const page = document.body.dataset.page!;
    const home = page === 'home';
    const words = this.panel.parentElement!.getBoundingClientRect().right;
    const share = pageShare[page] ?? 0.48;
    this.stage?.setInset(
      portrait
        ? 0
        : home
          ? innerWidth * 0.24
          : Math.min(words + 8, innerWidth * (page === 'traditions' ? 0.62 : 0.46)),
      // A short phone's words reach higher up the screen than a tall one's.
      portrait ? innerHeight * Math.max(share, innerHeight < 700 && !home ? 0.56 : 0) : 0,
      // Keeps tall scenes out from under the header on a phone.
      portrait && !home ? 40 : 0,
      // The style sheet's height for these pages, and the bar below them.
      portrait && page === 'traditions'
        ? innerHeight * 0.68 + 70
        : portrait && page === 'tradition'
          ? innerHeight * 0.6 + 70
          : undefined,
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
    this.menu.mark(id);
    for (const link of this.nav.querySelectorAll<HTMLElement>(':scope > a')) {
      if (link.dataset.page === id) {
        link.setAttribute('aria-current', 'page');
        link.scrollIntoView({ block: 'nearest', inline: 'center' });
      } else link.removeAttribute('aria-current');
    }
  }

  /** The lunar day at this moment. Civil calendars count it from the local sunrise instead. */
  private async tellMoon(line: HTMLElement) {
    const { ayanamsha, division, momentAt, NAKSHATRA, nakshatras, reckon } =
      await import('./worlds/sky/model');
    const now = new Date();
    const moment = momentAt(now);
    const { day, paksha, lit } = reckon(moment.elongation);
    const half = paksha === 'śukla' ? 'bright' : 'dark';
    const mansion = nakshatras[division(moment.moon, NAKSHATRA, ayanamsha(now))];
    line.replaceChildren(
      `Right now it is tithi ${day} of the ${half} half. The Moon is ${Math.round(lit * 100)}% lit and stands in ${mansion}. `,
      el('a', { href: '#/sky' }, 'See it'),
    );
  }

  private renderHome() {
    const moon = el('p', { className: 'tonight' });
    this.panel.replaceChildren(
      el('h1', {}, 'Brahmāṇḍa'),
      el('p', { className: 'native', lang: 'sa' }, 'ब्रह्माण्ड'),
      el(
        'p',
        { className: 'lede' },
        'A 3D atlas of ancient Indian ideas about the sky, the self, sound, number and proof.',
      ),
      el(
        'div',
        { className: 'actions' },
        el('a', { href: '#/circle', className: 'button button-circle' }, 'Enter the Great Circle'),
        el('a', { href: './seek/', className: 'button button-plain' }, 'Seek · Five questions'),
      ),
      el(
        'nav',
        { className: 'home-links', attrs: { 'aria-label': 'Explore the atlas' } },
        el(
          'button',
          { type: 'button', onclick: this.menu.open, attrs: { 'aria-haspopup': 'dialog' } },
          '3D worlds',
        ),
        el('a', { href: '#/grove' }, 'The grove'),
        el('a', { href: '#/traditions' }, 'The traditions'),
        el('a', { href: '#/compare' }, 'Compare traditions'),
        el('a', { href: './read/index.html#vedic-hymns' }, 'Vedic hymns & passages'),
        el('a', { href: './rigveda/' }, 'The whole Ṛgveda'),
        el('a', { href: '#/journey/1' }, 'Take the journey'),
        el('a', { href: '#/net' }, 'Enter the net'),
      ),
      el(
        'p',
        { className: 'stories' },
        'Or begin with a story: ',
        el('a', { href: '#/ocean' }, 'The sleeper on the waters'),
        el('a', { href: '#/pillar' }, 'The pillar with no end'),
        el('a', { href: '#/moments' }, 'Two clocks'),
      ),
      moon,
      reviewNote('#/'),
    );
    this.panel.scrollTop = 0;
    void this.tellMoon(moon);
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
      reviewNote(`#/${world.id}`),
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
    const held = el('div', {});
    more.append(held);
    more.addEventListener('toggle', async () => {
      const shown = more.open ? (this.scene?.pickables ?? []) : [];
      parts.replaceChildren(
        ...shown
          .filter((p) => isShown(p.object))
          .flatMap((p) => [
            el('dt', {}, p.href ? el('a', { href: p.href }, p.name) : p.name),
            el('dd', {}, p.detail),
          ]),
      );
      if (!more.open || held.childElementCount) return;
      const { traditions } = await import('./traditions');
      const holders = traditions.filter((t) => t.worlds?.includes(world.id));
      if (!holders.length) return;
      held.replaceChildren(
        el('h2', {}, 'Traditions this belongs to'),
        el(
          'ul',
          { className: 'plain-list' },
          ...holders.map((t) => el('li', {}, el('a', { href: `#/tradition/${t.id}` }, t.name))),
        ),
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
      reviewNote(`#/journey/${index + 1}`),
    );
  }

  /** Keep the address bar in step with the controls, so any view can be shared. */
  private remember(world: World) {
    const params: Record<string, string> = {};
    for (const c of world.controls) {
      if (this.values[c.id] !== c.initial) params[c.id] = toParam(this.values[c.id]!);
    }
    if (this.guesswork) params.bare = '1';
    this.save(format({ page: 'world', id: world.id, params }));
  }

  /** Safari limits how often the address may change, and sliders fire a lot. */
  private save(hash: string) {
    clearTimeout(this.saving);
    const from = location.hash;
    this.saving = window.setTimeout(() => {
      // A link may have been followed a moment ago, with its page still to come.
      if (location.hash === from) history.replaceState(null, '', hash);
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
    this.openDrawer(
      'About',
      el(
        'p',
        {},
        'Brahmāṇḍa means “the egg of Brahmā”, which is to say, the universe. This is an atlas of what people in ancient India thought about it, and about themselves.',
      ),
      el(
        'p',
        {},
        'Every 3D world is built from named passages. To draw a thing in 3D you also have to decide a great deal the passages leave open, so each world lists what the text says, what follows from it, and what we chose. “Hide the guesswork” takes out most of what we chose.',
      ),
      el(
        'p',
        {},
        'The net joins short entries on texts, people and ideas. The line at the head of each is ours. The rest leans on editions and studies by other people, and links to them. It is a selection, and much is missing.',
      ),
      el(
        'p',
        {},
        'Many of these are religious and philosophical works, and living ones. The atlas shows what they say. It doesn’t treat them as failed physics or as physics in disguise.',
      ),
      el('p', {}, 'No Sanskritist has reviewed it yet.'),
      reviewNote('#/', 'About'),
      el(
        'p',
        {},
        'The traditions are described as their own members might accept, with what is disputed said plainly. Buddhists, Jains, Ājīvikas and Lokāyatas are not branches of Hinduism, and some others here are divided on the name.',
      ),
      el('p', {}, el('a', { href: './read/index.html' }, 'All entries as plain pages')),
      el(
        'p',
        {},
        el('a', { href: './read/traditions/index.html' }, 'All traditions as plain pages'),
      ),
      el('p', {}, outside(REPO, 'Source code on GitHub')),
    );
  }
}

function worldLink({ world, set = {} }: Stop) {
  const params = Object.fromEntries(Object.entries(set).map(([id, v]) => [id, toParam(v)]));
  return format({ page: 'world', id: world, params });
}
