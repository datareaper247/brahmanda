import {
  BoxGeometry,
  BufferGeometry,
  DoubleSide,
  DynamicDrawUsage,
  Group,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  LatheGeometry,
  Mesh,
  MeshBasicMaterial,
  Object3D,
  PlaneGeometry,
  RingGeometry,
  ShaderMaterial,
  SphereGeometry,
  TorusGeometry,
  Vector2,
  Vector3,
} from 'three';
import { Glide, lerp } from '../../stage/tween';
import { drawGlyphs } from '../shared/glyphs';
import type { Label, Pickable, SceneContext, WorldScene } from '../types';
import { cellOf, counted, LONGEST, meru, mora, patterns, rowOf, verse, wheel } from './model';
import type { Count, Pattern } from './model';
import {
  cellFragment,
  cellVertex,
  flameFragment,
  goldFragment,
  goldVertex,
  lampFragment,
  lampVertex,
  petalFragment,
  petalVertex,
} from './shaders';

type View = 'syllables' | 'duration' | 'verse';

const INNER = 0.55;
const OUTER = 7;
const BASE = 0.86;
const LAMPS = 8.1;
const cell = new Vector3(0.74, 0.69, 0.62);

/** Seconds a row stays in front, seconds the wheel takes to turn, and seconds to a mātrā. */
const HOLD = 2.6;
const TURN = 0.9;
const BEAT = 0.36;

const TAU = Math.PI * 2;
const digits = '०१२३४५६७८९';
const inDevanagari = (n: number) => [...String(n)].map((d) => digits[Number(d)]!).join('');

const table = meru(LONGEST + 1);
const cells = table.flatMap((row, length) => row.map((value, light) => ({ length, light, value })));
const indexOf = (length: number, light: number) => (length * (length + 1)) / 2 + light;

function instanced(base: BufferGeometry, attributes: Record<string, InstancedBufferAttribute>) {
  const geometry = new InstancedBufferGeometry();
  for (const name of ['position', 'normal', 'uv']) {
    geometry.setAttribute(name, base.getAttribute(name));
  }
  geometry.setIndex(base.getIndex());
  for (const [name, data] of Object.entries(attributes)) geometry.setAttribute(name, data);
  return geometry;
}

const changing = (count: number, size: number) =>
  new InstancedBufferAttribute(new Float32Array(count * size), size).setUsage(DynamicDrawUsage);

export async function createMetre(ctx: SceneContext): Promise<WorldScene> {
  const signs = ['ऽ', '।'];
  const glyphs = await drawGlyphs(
    [...signs, ...cells.map((c) => inDevanagari(c.value))],
    ctx.detail < 1 ? 128 : 192,
  );
  const root = new Group();
  let view: View = 'syllables';
  let n: number = LONGEST;
  let list: Pattern[] = [];
  /** Rows brought to the front in turn, and where we are among them. */
  let order: number[] = [];
  let step = 0;
  let waited = 0;
  let beats = 0;

  const opening = new Glide(1, 2.2);
  const rising = new Glide(n, 1.8);
  const lighting = new Glide(1, 1.2);
  const turning = new Glide(0, TURN);
  const ghosting = new Glide(0, 0.9);

  const uniforms = {
    uTime: { value: 0 },
    uGhost: { value: 0 },
    uGlyphs: { value: glyphs.texture },
    uColumns: { value: glyphs.columns },
    uTurn: { value: 0 },
    uOpen: { value: 1 },
    uRings: { value: n },
    uInner: { value: INNER },
    uOuter: { value: OUTER },
    uRow: { value: 0 },
    uHalfRow: { value: 0.1 },
    uGlow: { value: 1 },
    uN: { value: n },
    uLitMix: { value: 1 },
    uBase: { value: BASE },
    uCell: { value: cell },
    uPulse: { value: 0 },
    uPulseGlow: { value: 0 },
    uRadius: { value: LAMPS },
    uStruck: { value: 0 },
  };

  const most = wheel('syllables', LONGEST).length;
  const span = changing(most, 4);
  const heavy = changing(most, 1);
  const across = Math.round(4 + 14 * ctx.detail);
  const petalGeometry = instanced(new PlaneGeometry(1, 1, across, Math.round(5 + 6 * ctx.detail)), {
    span,
    heavy,
  });
  const petals = new Mesh(
    petalGeometry,
    new ShaderMaterial({
      vertexShader: petalVertex,
      fragmentShader: petalFragment,
      uniforms,
      side: DoubleSide,
    }),
  );

  const lit = changing(cells.length, 2);
  const pyramid = new Mesh(
    instanced(new BoxGeometry(1, 1, 1), {
      lit,
      cell: new InstancedBufferAttribute(
        new Float32Array(
          cells.flatMap((c, i) => [c.length, c.light, glyphs.cell(inDevanagari(c.value)), i]),
        ),
        4,
      ),
    }),
    new ShaderMaterial({ vertexShader: cellVertex, fragmentShader: cellFragment, uniforms }),
  );
  pyramid.geometry.instanceCount = cells.length;

  const lampData = changing(LONGEST, 4);
  const lampMaterial = (fragmentShader: string, flame: number) =>
    new ShaderMaterial({
      vertexShader: lampVertex,
      fragmentShader,
      uniforms: { ...uniforms, uFlame: { value: flame } },
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
    });
  const plates = new Mesh(
    instanced(new PlaneGeometry(1, 1), { lamp: lampData }),
    lampMaterial(lampFragment, 0),
  );
  const flames = new Mesh(
    instanced(new PlaneGeometry(1, 1, 1, 8), { lamp: lampData }),
    lampMaterial(flameFragment, 1),
  );
  plates.geometry.instanceCount = flames.geometry.instanceCount = LONGEST;
  flames.renderOrder = 1;

  const gold = new ShaderMaterial({
    vertexShader: goldVertex,
    fragmentShader: goldFragment,
    uniforms,
    side: DoubleSide,
  });
  const rim = new Mesh(new TorusGeometry(OUTER + 0.34, 0.055, 8, 128), gold);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = -0.12;
  const plinth = new Mesh(new BoxGeometry(1, 0.17, 1.02), gold);
  plinth.position.y = BASE - 0.1;
  const finial = new Mesh(
    new LatheGeometry(
      [
        [0.2, 0],
        [0.24, 0.05],
        [0.1, 0.12],
        [0.25, 0.27],
        [0.27, 0.36],
        [0.1, 0.5],
        [0.13, 0.56],
        [0.03, 0.72],
        [0, 1],
      ].map(([r, y]) => new Vector2(r, y)),
      24,
    ),
    gold,
  );
  finial.scale.setScalar(0.8);
  root.add(petals, pyramid, plates, flames, rim, plinth, finial);
  for (const mesh of [petals, pyramid, plates, flames]) mesh.frustumCulled = false;

  const labels: Label[] = [];
  const pickables: Pickable[] = [];
  const mark = (text: string, minor = false) => {
    const anchor = new Object3D();
    root.add(anchor);
    const label: Label = { text, anchor, minor };
    labels.push(label);
    return label;
  };
  const rowLabel = mark('');
  rowLabel.anchor.position.set(0, -0.95, LAMPS + 0.4);
  const sumLabel = mark('');
  const whatLabel = mark('');
  const lampLabels = Array.from({ length: LONGEST }, () => mark('', true));

  const unseen = new MeshBasicMaterial({ visible: false, side: DoubleSide });
  const box = new BoxGeometry(1, 1, 1);
  const target = (object: Mesh, name: string, detail: string) => {
    const pickable = { object, name, detail };
    root.add(object);
    pickables.push(pickable);
    return pickable;
  };
  const cellTargets = cells.map((c) =>
    target(
      new Mesh(box, unseen),
      `${c.value} ${c.value === 1 ? 'pattern' : 'patterns'}`,
      describeCell(c.length, c.light),
    ),
  );
  const rowTargets = table.map((row, length) =>
    target(
      new Mesh(box, unseen),
      length ? `Row for ${length} ${length === 1 ? 'syllable' : 'syllables'}` : 'The first square',
      length
        ? `${row.join(', ')}. Together they make ${2 ** length}.`
        : 'Halāyudha starts the table with a single square holding a one.',
    ),
  );
  const disc = new Mesh(new RingGeometry(0.4, OUTER + 0.2, 48), unseen);
  disc.rotation.x = -Math.PI / 2;
  disc.position.y = 0.3;
  const wheelTarget = target(disc, 'The list (prastāra)', '');
  const lampSeat = new Mesh(new SphereGeometry(1, 12, 8), unseen);
  lampSeat.position.set(0, 0.5, LAMPS - 0.4);
  lampSeat.scale.set(4.4, 0.8, 0.9);
  const lampTarget = target(
    lampSeat,
    'The row in front',
    'The brightest spoke of the wheel, read from the rim inwards. A broad red lamp is a heavy syllable, a narrow pale one is light.',
  );
  lampTarget.object.renderOrder = 2;

  const counting = (): Count => (view === 'duration' ? 'duration' : 'syllables');

  function relist() {
    const count = counting();
    list = patterns(count, n);
    const all = wheel(count, n);
    all.forEach((p, i) => {
      span.setXYZW(
        i,
        ((p.start + p.end) / 2) * TAU,
        ((p.end - p.start) / 2) * TAU,
        p.inner,
        p.outer,
      );
      heavy.setX(i, p.heavy ? 1 : 0);
    });
    span.needsUpdate = heavy.needsUpdate = true;
    petalGeometry.instanceCount = all.length;
    uniforms.uRings.value = n;
    uniforms.uHalfRow.value = Math.PI / list.length;
    order =
      view === 'verse'
        ? verse.map((line) => rowOf(line.pattern.slice(0, n)) - 1)
        : list.map((_, i) => i);
    // Start a third of the way in, where heavy and light are mixed.
    step = view === 'verse' ? 0 : Math.floor(list.length / 3);

    const held = lighting.value;
    const now = cells.map((_, i) => lerp(lit.getX(i), lit.getY(i), held));
    now.forEach((value, i) => lit.setXY(i, value, 0));
    for (const c of counted(count, n)) lit.setY(indexOf(c.length, c.light), 1);
    lit.needsUpdate = true;
    settle();
  }

  function settle() {
    const top = BASE + n * cell.y;
    cells.forEach((c, i) => {
      const { object } = cellTargets[i]!;
      object.visible = lit.getY(i) === 1;
      object.position.set((c.light - c.length / 2) * cell.x, top - (c.length - 0.5) * cell.y, 0.1);
      object.scale.copy(cell);
    });
    rowTargets.forEach(({ object }, length) => {
      object.visible = length <= n;
      object.position.set(0, top - (length - 0.5) * cell.y, 0);
      object.scale.set((length + 1) * cell.x, cell.y, cell.z * 0.8);
    });
    const half = ((n + 1) * cell.x) / 2;
    const duration = view === 'duration';
    whatLabel.text = duration
      ? `${n} ${n === 1 ? 'mātrā' : 'mātrās'}`
      : `${n} ${n === 1 ? 'syllable' : 'syllables'}`;
    sumLabel.text = `${list.length} ${list.length === 1 ? 'pattern' : 'patterns'}`;
    whatLabel.anchor.position.set(-half - 1, BASE + cell.y / 2, 0);
    sumLabel.anchor.position.set(half + 1, BASE + cell.y / 2, 0);
    wheelTarget.detail = duration
      ? `Every pattern lasting ${n} ${n === 1 ? 'mātrā' : 'mātrās'}, a spoke to each. A heavy petal is twice as long as a light one.`
      : `Every pattern of ${n} ${n === 1 ? 'syllable' : 'syllables'}, a spoke to each, in Piṅgala’s order. The first syllable is on the rim, where heavy and light alternate.`;
  }

  /** Bring a row to the front of the wheel and set its lamps out. */
  function present(immediate: boolean) {
    const row = order[step]!;
    const pattern = list[row]!;
    const angle = ((row + 0.5) / list.length) * TAU;
    // Go the short way round.
    const from = turning.value;
    const swing = ((((-angle - from) % TAU) + TAU * 1.5) % TAU) - Math.PI;
    turning.aim(from + swing, immediate);
    uniforms.uRow.value = angle;

    const total = view === 'duration' ? n : pattern.length;
    const unit = Math.min(1.3, 9.4 / total);
    let at = -total / 2;
    for (let i = 0; i < LONGEST; i++) {
      const s = pattern[i];
      const label = lampLabels[i]!;
      label.visible = false;
      if (!s) {
        lampData.setXYZW(i, 0, 0, 0, i);
        continue;
      }
      const room = view === 'duration' ? mora(s) : 1;
      const a = ((at + room / 2) * unit) / LAMPS;
      at += room;
      const wide = s === 'G' ? Math.min(1.12, unit * 0.94) : 0.54;
      lampData.setXYZW(
        i,
        a,
        view === 'duration' && s === 'G' ? unit * 1.7 : wide,
        s === 'G' ? 1 : 0,
        i,
      );
      if (view === 'verse') {
        label.text = verse[step]!.syllables[i]!;
        label.visible = true;
        label.anchor.position.set(Math.sin(a) * (LAMPS + 0.3), -0.42, Math.cos(a) * (LAMPS + 0.3));
      }
    }
    lampData.needsUpdate = true;
    const { length, light } = cellOf(pattern);
    uniforms.uPulse.value = indexOf(length, light);
    rowLabel.text =
      view === 'verse'
        ? `Line ${step + 1} of the verse: row ${row + 1} of ${list.length}`
        : `Row ${row + 1} of ${list.length}`;
    waited = 0;
    beats = immediate ? 1e3 : -TURN;
  }

  /** How many lamps are lit: one after another, each held for as long as its syllable lasts. */
  function strike() {
    const pattern = list[order[step]!]!;
    const pace = view === 'verse' ? BEAT : 0.07;
    let left = beats / pace;
    let struck = 0;
    for (const s of pattern) {
      const part = Math.min(1, Math.max(0, left / (view === 'verse' ? 0.35 : 1)));
      struck += part;
      left -= view === 'verse' ? mora(s) : 1;
      if (left <= 0) break;
    }
    uniforms.uStruck.value = struck;
    uniforms.uPulseGlow.value = pattern.length ? struck / pattern.length : 0;
  }

  function restart() {
    relist();
    opening.aim(0, true);
    opening.aim(1, ctx.reducedMotion);
    lighting.aim(0, true);
    lighting.aim(1, ctx.reducedMotion);
    rising.aim(n, ctx.reducedMotion);
    present(ctx.reducedMotion);
    strike();
    apply();
  }

  function apply() {
    uniforms.uOpen.value = opening.value;
    uniforms.uLitMix.value = lighting.value;
    uniforms.uGhost.value = ghosting.value;
    uniforms.uTurn.value = turning.value;
    uniforms.uN.value = rising.value;
    plinth.scale.x = (rising.value + 1) * cell.x + 0.36;
    finial.position.y = BASE + (rising.value + 1) * cell.y;
  }

  relist();
  present(true);
  strike();
  apply();

  return {
    root,
    labels,
    pickables,
    set(id, value) {
      if (id === 'count' && value !== view) {
        view = value as View;
        restart();
      }
      if (id === 'n' && value !== n) {
        n = value as number;
        restart();
      }
    },
    hideGuesswork(hidden) {
      ghosting.aim(hidden ? 1 : 0, ctx.reducedMotion);
      plinth.visible = finial.visible = rim.visible = flames.visible = !hidden;
      apply();
    },
    readout: () => describeState(view, n),
    update(dt, elapsed) {
      uniforms.uTime.value = elapsed;
      let changed = opening.step(dt);
      changed = rising.step(dt) || changed;
      changed = lighting.step(dt) || changed;
      changed = turning.step(dt) || changed;
      changed = ghosting.step(dt) || changed;
      if (changed) apply();
      if (ctx.reducedMotion) return;
      waited += dt;
      beats += dt;
      strike();
      const spoken = list[order[step]!]!.reduce((sum, s) => sum + mora(s), 0) * BEAT + 1.4;
      if (waited > TURN + (view === 'verse' ? spoken : HOLD - TURN)) {
        step = (step + 1) % order.length;
        present(false);
        strike();
      }
    },
    dispose() {
      glyphs.dispose();
      unseen.dispose();
    },
  };
}

function describeCell(length: number, light: number) {
  if (!length) return 'No syllables, and one way to have none.';
  const what = length === 1 ? 'one syllable' : `${length} syllables`;
  return `Patterns of ${what} with ${light || 'no'} light and ${length - light || 'no'} heavy.`;
}

function describeState(view: View, n: number) {
  if (view === 'verse') {
    const rows = verse.map((line) => rowOf(line.pattern.slice(0, n)));
    const list = `${rows[0]}, ${rows[1]} and ${rows[2]} of ${2 ** n}`;
    if (n === LONGEST)
      return `Three lines of eight to Indra. In Piṅgala’s list they are rows ${list}.`;
    const part = n === 1 ? 'first syllable' : `first ${n} syllables`;
    return `The ${part} of each line. In the list for that length they are rows ${list}.`;
  }
  if (view === 'duration') {
    const total = patterns('duration', n).length;
    if (n < 3)
      return `${n === 1 ? 'One pattern lasts' : 'Two patterns last'} ${n} mātrā${n === 1 ? '' : 's'}. A heavy syllable takes two, a light one takes one.`;
    const [a, b] = [n - 1, n - 2].map((m) => patterns('duration', m).length);
    return `${total} patterns last ${n} mātrās: the ${a} that last ${n - 1} with a light syllable added, and the ${b} that last ${n - 2} with a heavy one.`;
  }
  const row = table[n]!.join(', ');
  return `${n} ${n === 1 ? 'syllable gives' : 'syllables give'} ${2 ** n} patterns. Sorted by how many are light, from none up, they number ${row}.`;
}
