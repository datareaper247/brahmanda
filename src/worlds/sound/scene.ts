import {
  BufferGeometry,
  Color,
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
  ShaderMaterial,
  Vector2,
} from 'three';
import { pigment } from '../../stage/palette';
import { seeded } from '../../stage/random';
import { Glide, lerp } from '../../stage/tween';
import { strand } from '../shared/strand';
import type { Label, Pickable, SceneContext, Shot, WorldScene } from '../types';
import { drawGlyphs } from '../shared/glyphs';
import {
  beadAt,
  beads,
  placeNames,
  places,
  pratyaharas,
  run,
  seat,
  shortOf,
  soundOf,
  sounds,
  soundsIn,
  STRING_GAP,
  STRINGS_TOP,
  sutras,
  VAULT_ANGLE,
  VAULT_RADIUS,
} from './model';
import type { Place, Sound } from './model';
import {
  cordFragment,
  cordVertex,
  crownFragment,
  crownVertex,
  flameFragment,
  flameVertex,
  mouldingFragment,
  tileFragment,
  tileVertex,
  vaultVertex,
  wallFragment,
} from './shaders';

type Arrangement = 'mouth' | 'panini';

const paint: Record<Place, string> = {
  throat: '#b3264f',
  palate: '#e08a1e',
  roof: '#1f9a6c',
  teeth: '#3569c8',
  lips: '#dd4527',
};

const LAMP = new Vector2(0, -0.35);
const mouthShot: Shot = { position: [0, 1.4, 17.2], target: [0, 2.05, 0] };
const stringShot: Shot = { position: [0, 0.6, 16.6], target: [0, 0.95, 0] };

/** The vault, as an angle, half its length along the curve, and the height of its crown. */
const arch = { angle: VAULT_ANGLE, half: VAULT_RADIUS * VAULT_ANGLE, top: VAULT_RADIUS };
const lintel = { angle: 0.05, half: 7.35, top: STRINGS_TOP + 0.62 };

/** One lettered tile. A tile with no seat in the mouth only appears on the strings. */
interface Tile {
  sound: Sound | null;
  glyph: string;
  roman: string;
  from: [x: number, y: number, z: number, turn: number];
  to: [x: number, y: number, z: number, turn: number];
  size: [number, number, number, number];
  order: number;
  /** Index into the beads, or that of the short vowel for a long one. */
  bead: number;
  name: string;
  detail: string;
}

const kinds = { stop: 0, glide: 1, fricative: 1, vowel: 2 } as const;
const mouthSize = {
  stop: [0.76, 1.32],
  glide: [0.98, 0.98],
  fricative: [0.92, 0.92],
  vowel: [0.78, 0.78],
};
const depth = { stop: 0, glide: 0.18, fricative: 0.34, vowel: 0.5 };

function inMouth(s: Sound): Tile['from'] {
  const { across, radius } = seat(s);
  const a = across * VAULT_ANGLE;
  return [
    Math.sin(a) * radius,
    Math.cos(a) * radius,
    depth[s.manner],
    s.manner === 'stop' ? -a : 0,
  ];
}

function describe(s: Sound) {
  const where = s.places.map((p) => placeNames[p][0].toLowerCase()).join(' and ');
  if (s.manner === 'vowel') return `A ${s.long ? 'long' : 'short'} vowel, made at the ${where}.`;
  const breath = s.aspirated ? 'with a push of breath' : 'without extra breath';
  const voice = s.voiced ? 'voiced' : 'unvoiced';
  if (s.nasal) return `The nasal of its row. Made at the ${where}, with the voice in the nose.`;
  if (s.manner === 'stop') return `A stop made at the ${where}, ${voice}, ${breath}.`;
  if (s.manner === 'glide') return `A semivowel made at the ${where}, with light contact.`;
  if (s.id === 'ha') return 'A breath from the throat. The Śivasūtras list it twice.';
  return `A sibilant made at the ${where}, unvoiced.`;
}

function layOut(): Tile[] {
  const last = beads.length - 1;
  const tiles: Tile[] = [];
  const seen = new Set<string>();
  beads.forEach((b, i) => {
    const [x, y] = beadAt(b);
    const to: Tile['to'] = [x, y, 0.3, 0];
    const line = `Sūtra ${b.sutra + 1}`;
    if (b.marker) {
      tiles.push({
        sound: null,
        glyph: sutras[b.sutra]!.markerGlyph,
        roman: '',
        from: [x, STRINGS_TOP, 0, 0],
        to,
        size: [0, 0, 0.7, 0.7],
        order: i / last,
        bead: i,
        name: b.id.toUpperCase(),
        detail: `The marker that closes sūtra ${b.sutra + 1}. It isn’t one of the sounds listed.`,
      });
      return;
    }
    const sound = soundOf(b.id);
    const [w, h] = mouthSize[sound.manner];
    const again = seen.has(b.id);
    seen.add(b.id);
    const tile: Tile = {
      sound,
      glyph: sound.glyph,
      roman: sound.id,
      from: inMouth(sound),
      to,
      size: again ? [0, 0, 0.9, 0.9] : [w!, h!, 0.9, 0.9],
      order: i / last,
      bead: i,
      name: `${sound.glyph} ${sound.id}`,
      detail: `${describe(sound)} ${line}.`,
    };
    tiles.push(tile);
    const long = sounds.find((s) => shortOf[s.id] === b.id);
    if (!long) return;
    tiles.push({
      ...tile,
      sound: long,
      glyph: long.glyph,
      roman: long.id,
      from: inMouth(long),
      to: [x + STRING_GAP / 2, y - STRING_GAP / 2, 0.22, 0],
      size: [w!, h!, 0.52, 0.52],
      name: `${long.glyph} ${long.id}`,
      detail: `${describe(long)} In the sūtras its short vowel stands for it.`,
    });
  });
  // The open mouth of the vault is nearest, so what sits there is drawn last.
  return tiles.sort((a, b) => a.from[2] - b.from[2]);
}

function instanced(base: BufferGeometry, count: number, data: Record<string, number[][]>) {
  const geometry = new InstancedBufferGeometry();
  geometry.setAttribute('position', base.getAttribute('position'));
  geometry.setIndex(base.getIndex());
  for (const [name, rows] of Object.entries(data)) {
    const size = rows[0]!.length;
    geometry.setAttribute(name, new InstancedBufferAttribute(new Float32Array(rows.flat()), size));
  }
  geometry.instanceCount = count;
  return geometry;
}

/** A strip in (across, rise), with z running -1 to 1 over the rise for the bulge. */
function strip(from: number, to: number, along: number, up: number) {
  const plane = new PlaneGeometry(2, 2, along, up);
  const position = plane.getAttribute('position');
  for (let i = 0; i < position.count; i++) {
    const v = position.getY(i);
    position.setXYZ(i, position.getX(i), lerp(from, to, (v + 1) / 2), v);
  }
  return plane;
}

export async function createSound(ctx: SceneContext): Promise<WorldScene> {
  const tiles = layOut();
  const glyphs = await drawGlyphs(
    tiles.flatMap((t) => (t.roman ? [t.glyph, t.roman] : [t.glyph])),
    ctx.detail < 1 ? 128 : 224,
  );
  const root = new Group();
  const rearranging = new Glide(0, 3.4);
  const ghosting = new Glide(0, 0.9);
  const lighting = new Glide(1, 0.9);
  const leaning = new Glide(1, 1.3);
  const tipFrom = new Vector2();
  const tipTo = new Vector2();
  let arrangement: Arrangement = 'mouth';
  let place: Place | 'all' = 'all';
  let name = 'none';

  const colors = [...places.map((p) => new Color(paint[p])), new Color(pigment.orpiment)];
  const uniforms = {
    uTime: { value: 0 },
    uMix: { value: 0 },
    uGhost: { value: 0 },
    uAngle: { value: arch.angle },
    uHalf: { value: arch.half },
    uTop: { value: arch.top },
    uLamp: { value: LAMP },
    uTip: { value: new Vector2() },
    uPlaces: { value: colors },
    uChosen: { value: [1, 1, 1, 1, 1] },
    uLitMix: { value: 1 },
    uGlyphs: { value: glyphs.texture },
    uColumns: { value: glyphs.columns },
  };
  const painted = (vertexShader: string, fragmentShader: string, extra = {}) =>
    new ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: { ...uniforms, ...extra },
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
    });

  const around = Math.round(70 + 90 * ctx.detail);
  const wallUniforms = {
    uRoll: { value: 1 },
    uDepth: { value: 0 },
    uPlaces: { value: colors.slice(0, 5) },
  };
  const wall = new Mesh(
    strip(-VAULT_RADIUS + 0.6, 0, around, 1),
    painted(vaultVertex, wallFragment, wallUniforms),
  );
  const moulding = new Mesh(
    strip(0, 0.62, around, 8),
    painted(vaultVertex, mouldingFragment, {
      ...wallUniforms,
      uRoll: { value: 0 },
      uDepth: { value: 0.22 },
    }),
  );

  // O and au need both throat and lips, so a thread joins them to the two ends of the vowels.
  const threads = [-1, 1].map((side) =>
    strand(
      Array.from({ length: 25 }, (_, i) => {
        const a = side * lerp(0.9 * VAULT_ANGLE, Math.PI, i / 24);
        return { at: [Math.sin(a) * 2.36, Math.cos(a) * 2.36, 0.4] };
      }),
      { cool: '#e0a04a', width: 0.022, strength: 0.7 },
    ),
  );

  const random = seeded(14);
  const flames = 47;
  const crown = new Mesh(
    instanced(new PlaneGeometry(1, 1, 1, 10), flames, {
      flame: Array.from({ length: flames }, (_, i) => {
        const across = (i / (flames - 1)) * 2 - 1;
        return [across * 0.99, i % 2 ? 0.62 : 0.86, (i % 2 ? 0 : 0.5) + random() * 0.45];
      }),
    }),
    painted(crownVertex, crownFragment),
  );

  const cords = new Mesh(
    instanced(new PlaneGeometry(1, 1), sutras.length, {
      cord: sutras.map((s, i) => {
        const [x, y] = beadAt({ sutra: i, row: s.sounds.length });
        const first = beads.findIndex((b) => b.sutra === i);
        return [x, STRINGS_TOP + 0.7, y, first / (beads.length - 1)];
      }),
    }),
    painted(cordVertex, cordFragment),
  );

  const lit = new InstancedBufferAttribute(new Float32Array(tiles.length * 2).fill(1), 2);
  lit.setUsage(DynamicDrawUsage);
  const tileGeometry = instanced(new PlaneGeometry(1, 1), tiles.length, {
    seatFrom: tiles.map((t) => t.from),
    seatTo: tiles.map((t) => t.to),
    size: tiles.map((t) => t.size),
    look: tiles.map((t) => [
      glyphs.cell(t.glyph),
      glyphs.cell(t.roman || t.glyph),
      t.sound ? places.indexOf(t.sound.places[0]!) : 5,
      t.sound ? kinds[t.sound.manner] : 3,
    ]),
    traits: tiles.map((t) => [
      Number(t.sound?.voiced ?? false),
      Number(t.sound?.aspirated ?? false),
      Number(t.sound?.nasal ?? false),
      t.order,
    ]),
  });
  tileGeometry.setAttribute('lit', lit);
  const letters = new Mesh(tileGeometry, painted(tileVertex, tileFragment));

  const flame = new Mesh(new PlaneGeometry(1, 1, 8, 28), painted(flameVertex, flameFragment));
  const bowl = new Mesh(
    new LatheGeometry(
      [
        [0, -0.5],
        [0.5, -0.46],
        [0.3, -0.34],
        [0.2, -0.24],
        [0.62, -0.06],
        [0.8, 0.12],
        [0.72, 0.13],
        [0, 0.02],
      ].map(([r, y]) => new Vector2(r, y)),
      36,
    ),
    new ShaderMaterial({
      vertexShader: /* glsl */ `
        varying vec3 vN;
        varying float vY;
        void main() {
          vN = normalize(normalMatrix * normal);
          vY = position.y;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: /* glsl */ `
        varying vec3 vN;
        varying float vY;
        void main() {
          vec3 n = normalize(vN) * (gl_FrontFacing ? 1.0 : -1.0);
          float side = max(0.0, dot(n, normalize(vec3(-0.5, 0.75, 0.6))));
          vec3 col = vec3(0.95, 0.5, 0.14) * (0.1 + 0.6 * side + 0.9 * pow(side, 14.0));
          col += vec3(1.0, 0.5, 0.15) * smoothstep(0.0, 0.14, vY) * 0.5;
          gl_FragColor = vec4(col, 1.0);
        }`,
      side: DoubleSide,
    }),
  );
  bowl.position.set(LAMP.x, LAMP.y - 0.68, 0.05);

  [wall, crown, moulding, bowl, flame, cords, ...threads, letters].forEach((mesh, i) => {
    mesh.frustumCulled = false;
    mesh.renderOrder = i;
    root.add(mesh);
  });
  // The bowl writes depth, and nothing drawn after it should be cut by that.
  bowl.material.depthWrite = false;

  const labels: Label[] = [];
  const pickables: Pickable[] = [];
  const mark = (text: string, x: number, y: number, minor = false) => {
    const anchor = new Object3D();
    anchor.position.set(x, y, 0.4);
    root.add(anchor);
    const label: Label = { text, anchor, minor };
    labels.push(label);
    return label;
  };

  // The two ends hang below the arch, where there is room for a name.
  const placeLabels = places.map((p, i) => {
    const a = (i - 2) * 0.4 * VAULT_ANGLE;
    const r = VAULT_RADIUS + 1.22;
    const end = Math.abs(i - 2) === 2;
    const [x, y] = end ? [Math.sign(a) * 5.6, -1.7] : [Math.sin(a) * r, Math.cos(a) * r];
    return mark(`${placeNames[p][0]} (${placeNames[p][1]})`, x, y);
  });
  const sutraLabels = sutras.map((_, i) =>
    mark(String(i + 1), beadAt({ sutra: i, row: 0 })[0], lintel.top + 0.98, true),
  );

  const unseen = new MeshBasicMaterial({ visible: false, side: DoubleSide });
  const square = new PlaneGeometry(1, 1);
  const targets = tiles.map((t) => {
    const mesh = new Mesh(square, unseen);
    root.add(mesh);
    pickables.push({ object: mesh, name: t.name, detail: t.detail });
    return mesh;
  });

  /** Hit areas and labels go straight to where the letters are heading. */
  function settle() {
    const mouth = arrangement === 'mouth';
    tiles.forEach((t, i) => {
      const [x, y, z, turn] = mouth ? t.from : t.to;
      const [w, h] = mouth ? t.size : t.size.slice(2);
      targets[i]!.position.set(x, y, z);
      targets[i]!.rotation.z = turn;
      targets[i]!.visible = w! > 0;
      if (w! > 0) targets[i]!.scale.set(w!, h!, 1);
    });
    placeLabels.forEach((l) => (l.visible = mouth));
    sutraLabels.forEach((l) => (l.visible = !mouth));
  }

  const chosen = () => pratyaharas.find((p) => p.id === name);

  /** 0 is dim, 1 is plain, 2 is singled out. */
  function lightOf(tile: Tile, span: [number, number] | null) {
    const atPlace = place === 'all' || Boolean(tile.sound?.places.includes(place));
    if (!span) return place === 'all' ? 1 : atPlace ? 2 : 0;
    if (!tile.sound) return tile.bead === span[1] ? 2 : 0;
    return atPlace && tile.bead >= span[0] && tile.bead < span[1] ? 2 : 0;
  }

  /** In the mouth one tile stands for a sound listed twice, so any listing lights it. */
  function relight() {
    const p = chosen();
    const span = p ? run(p.start, p.marker) : null;
    const held = lighting.value;
    tiles.forEach((t, i) => {
      const now = lerp(lit.getX(i), lit.getY(i), held);
      let next = lightOf(t, span);
      if (arrangement === 'mouth' && t.sound?.id === 'ha' && span) {
        next = Math.max(...tiles.filter((o) => o.sound === t.sound).map((o) => lightOf(o, span)));
      }
      lit.setXY(i, now, next);
    });
    lit.needsUpdate = true;
    lighting.aim(0, true);
    lighting.aim(1, ctx.reducedMotion);
  }

  function lean() {
    tipFrom.copy(uniforms.uTip.value);
    if (place === 'all') tipTo.set(0, 1.62);
    else {
      const a = (places.indexOf(place) - 2) * 0.4 * VAULT_ANGLE;
      tipTo.set(Math.sin(a), Math.cos(a)).multiplyScalar(4.75);
    }
    leaning.aim(0, true);
    leaning.aim(1, ctx.reducedMotion);
  }

  function apply() {
    const k = rearranging.value;
    uniforms.uMix.value = k;
    uniforms.uGhost.value = ghosting.value;
    uniforms.uLitMix.value = lighting.value;
    uniforms.uTip.value.lerpVectors(tipFrom, tipTo, leaning.value);
    uniforms.uAngle.value = lerp(arch.angle, lintel.angle, k);
    uniforms.uHalf.value = lerp(arch.half, lintel.half, k);
    uniforms.uTop.value = lerp(arch.top, lintel.top, k);
    places.forEach((p, i) => {
      const aim = place === 'all' ? 1 : p === place ? 1.5 : 0.25;
      const now = uniforms.uChosen.value[i]!;
      uniforms.uChosen.value[i] = leaning.moving ? lerp(now, aim, 0.12) : aim;
    });
    wall.visible = k < 0.95;
    flame.visible = k < 0.5 && ghosting.value < 1;
    for (const t of threads) t.visible = k < 0.05;
    crown.visible = ghosting.value < 1;
    bowl.visible = ghosting.value < 0.5 && k < 0.5;
    bowl.scale.setScalar(Math.max(0.01, 1 - k * 2));
  }
  settle();
  lean();
  leaning.aim(1, true);
  apply();

  return {
    root,
    labels,
    pickables,
    set(id, value) {
      if (id === 'order' && value !== arrangement) {
        arrangement = value as Arrangement;
        rearranging.aim(arrangement === 'panini' ? 1 : 0, ctx.reducedMotion);
        settle();
        relight();
        ctx.flyTo(arrangement === 'panini' ? stringShot : mouthShot, 3.2);
      }
      if (id === 'place' && value !== place) {
        place = value as Place | 'all';
        relight();
        lean();
      }
      if (id === 'run' && value !== name) {
        name = value as string;
        relight();
      }
      apply();
    },
    hideGuesswork(hidden) {
      ghosting.aim(hidden ? 1 : 0, ctx.reducedMotion);
      apply();
    },
    readout: () => describeState(arrangement, place, name),
    update(dt, elapsed) {
      uniforms.uTime.value = elapsed;
      let changed = rearranging.step(dt);
      changed = ghosting.step(dt) || changed;
      changed = lighting.step(dt) || changed;
      changed = leaning.step(dt) || changed;
      if (changed) apply();
    },
    dispose() {
      glyphs.dispose();
      unseen.dispose();
    },
  };
}

function describeState(arrangement: Arrangement, place: Place | 'all', name: string) {
  const p = pratyaharas.find((x) => x.id === name);
  const at = place === 'all' ? null : placeNames[place];
  if (p) {
    const named = soundsIn(run(p.start, p.marker));
    const here = place === 'all' ? named : named.filter((s) => s.places.includes(place));
    const rule = `${p.id} runs from ${p.start} to the marker ${p.marker.toUpperCase()}. It names ${p.meaning}.`;
    if (!at) return rule;
    const list = here.map((s) => s.id).join(', ');
    return `${rule} At the ${at[0].toLowerCase()} that is ${list || 'none of them'}.`;
  }
  if (at) {
    const here = sounds.filter((s) => s.places.includes(place as Place)).map((s) => s.id);
    return `Made at the ${at[0].toLowerCase()} (${at[1]}): ${here.join(', ')}.`;
  }
  if (arrangement === 'panini')
    return 'Fourteen short lines, read down each string. Each ends in a gold marker that belongs to the line and isn’t a sound in the list.';
  return 'From the throat on the left to the lips on the right. Letters nearest the vault close the mouth, and the vowels in the middle leave it open.';
}
