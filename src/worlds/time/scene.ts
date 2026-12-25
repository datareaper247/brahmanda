import {
  CircleGeometry,
  Color,
  DoubleSide,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  Object3D,
  Quaternion,
  RingGeometry,
  ShaderMaterial,
  SphereGeometry,
  Vector3,
} from 'three';
import type { BufferGeometry, IUniform } from 'three';
import { clamp, Glide } from '../../stage/tween';
import { globe, paintedSun } from '../shared/bodies';
import { enamelRing, onCircle } from '../shared/enamel';
import type { Pattern, Profile } from '../shared/enamel';
import type { Label, Pickable, SceneContext, WorldScene } from '../types';
import * as shapes from './geometry';
import {
  BLINKS_IN_DAY,
  LAST,
  length,
  levelOf,
  logLength,
  MANUS,
  place,
  units,
  yugas,
  yugaSpans,
} from './model';
import type { Nest } from './model';
import * as shaders from './shaders';
import { looks, medals } from './wheels';

/** Radii of the painted centre, the enamel band and the rim, in scene units. */
const MEDAL = 2.5;
const BAND: [number, number] = [3.32, 4.5];
const RIM = 5;
const TILE: [number, number] = [2.72, 3.14];

const nest: Nest = {
  ratio: 0.37,
  turn: -0.36,
  offset: polar(RIM * 1.4, 230),
  drop: 1.15,
};

/** Seconds for one turn of the wheel being looked at, and the fastest a small one may spin. */
const TURN = 70;
const FASTEST = 1.1;
/** Seconds already on the clock, so that the worlds are found just as they begin to burn. */
const BEGIN = 19.5;
/** Wheels outside these sizes are too small to see, or have sunk out of the way. */
const SMALLEST = 0.012;
const LARGEST = 9;

/** Where a wheel starts its turn, chosen so its main parts face the front. */
const START: Record<string, number> = { yugas: -0.4, life: Math.PI, day: 0.25 };

function polar(r: number, degrees: number): [number, number] {
  const a = (degrees * Math.PI) / 180;
  return [Math.cos(a) * r, Math.sin(a) * r];
}

const flat = (r0: number, r1: number, h0: number, h1 = h0): Profile => {
  return (t) => [r0 + (r1 - r0) * t, h0 + (h1 - h0) * t];
};
/** A raised round moulding. */
const bead = (r0: number, r1: number, h: number): Profile => {
  return (t) => [r0 + (r1 - r0) * t, h + Math.sin(t * Math.PI) * (r1 - r0) * 0.5];
};

interface Wheel {
  group: Group;
  /** Everything that turns. */
  disc: Group;
  gain: IUniform<number>[];
  angle: number;
}

function describe(level: number) {
  const { holds, parts, phrase, id } = units[level]!;
  const size = length(level);
  if (id === 'nimesha')
    return `A nimeṣa is one blink of a human eye. Counted back from a day of 24 hours, it lasts ${size}.`;
  if (id === 'night')
    return `Brahmā’s night is as long as his day. Together they are ${size}. In the night the three worlds are gone.`;
  if (id === 'day')
    return `${holds} ${parts} make ${phrase}. That is ${BLINKS_IN_DAY.toLocaleString('en')} blinks in ${size}.`;
  if (id === 'month') return `${holds} ${parts} make ${phrase}, in two fortnights of fifteen.`;
  return `${holds.toLocaleString('en')} ${parts} make ${phrase}. That is ${size}.`;
}

export function createTime(ctx: SceneContext): WorldScene {
  const root = new Group();
  const uTime = { value: 0 };
  const uGhost = { value: 0 };
  const uMix = { value: 0 };
  const uSun = { value: new Vector3(1.6, 4.8, 2.2) };
  const uMoon = { value: new Vector3(-3.4, 3.4, 3.8) };
  const uPhase = { value: 0 };
  const uElongation = { value: 0 };
  const ghosting = new Glide(0, 0.9);
  const around = (cells: number) =>
    Math.max(cells * 2, Math.round((180 * ctx.detail) / cells) * cells, 60);
  let wanted = 4;
  let at = 4;
  let begun = false;

  const material = (
    vertexShader: string,
    fragmentShader: string,
    uniforms: Record<string, IUniform>,
    defines: Record<string, number> = {},
  ) =>
    new ShaderMaterial({
      vertexShader,
      fragmentShader,
      defines,
      uniforms: { uTime, uGhost, uSun, uMoon, uPhase, uGain: { value: 1 }, ...uniforms },
    });
  const metal = (tint: string, glow = 0) =>
    material(shaders.metalVertex, shaders.metalFragment, {
      uTint: { value: new Color(tint) },
      uGlow: { value: glow },
    });

  /** Pieces the text says nothing about. They go when the guesswork does. */
  const ornaments: Object3D[] = [];
  const labels: Label[] = [];
  const parts: { label: Label; level: number }[] = [];
  const pickables: Pickable[] = [];
  const sinking: Object3D[] = [];
  const hidden = new MeshBasicMaterial({ visible: false });

  const wheels = units.map((unit, level) => {
    const wheel = build(unit.id);
    root.add(wheel.group);
    const target = new Mesh(new CircleGeometry(RIM, 40).rotateX(-Math.PI / 2), hidden);
    target.position.y = 0.2;
    wheel.group.add(target);
    pickables.push({ object: target, name: unit.name, detail: describe(level) });
    return wheel;
  });

  function build(id: string): Wheel {
    const look = looks[id]!;
    const group = new Group();
    const disc = new Group();
    group.add(disc);
    const gain: IUniform<number>[] = [];
    const add = (mesh: Mesh<BufferGeometry, ShaderMaterial>, ornament = false) => {
      disc.add(mesh);
      gain.push(mesh.material.uniforms.uGain as IUniform<number>);
      if (ornament) ornaments.push(mesh);
      return mesh;
    };
    const ring = (profile: Profile, pattern: Pattern, cells: number, up: number) =>
      add(
        enamelRing(profile, profile, {
          pattern,
          cells,
          around: around(cells),
          up,
          mix: uMix,
          ghost: uGhost,
          time: uTime,
          lamps: { sun: uSun, moon: uMoon },
          ...(look.grounds && { grounds: look.grounds }),
        }),
      );

    const radius = id === 'night' ? BAND[1] : MEDAL;
    const medal = add(
      new Mesh(
        shapes.dome(radius, 0.1),
        material(
          shaders.discVertex,
          shaders.discFragment,
          {
            uRadius: { value: radius },
            uCount: { value: look.petals ?? 12 },
            uInk: { value: look.ink.map((c) => new Color(c)) },
          },
          { MEDAL: medals.indexOf(look.medal) },
        ),
      ),
    );
    medal.position.y = id === 'night' ? 0.29 : 0.16;

    if (id !== 'night') {
      ring(bead(MEDAL - 0.02, TILE[0], 0.17), 'moulding', 72, 5);
      ring(flat(TILE[0], TILE[1], 0.16), 'petals', 48, 1);
      ring(bead(TILE[1], BAND[0], 0.16), 'moulding', 90, 5);
    }
    const strip = look.ruler ? 0.3 : 0;
    if (look.band) {
      const band = ring(
        flat(BAND[0], BAND[1] - strip, 0.18, 0.3),
        look.band.pattern,
        look.band.cells,
        3,
      );
      if (look.band.pattern === 'tithis') band.material.uniforms.uElongation = uElongation;
    } else if (id === 'nimesha') {
      ring(flat(BAND[0], BAND[1], 0.18, 0.3), 'petals', 32, 1);
    }
    if (look.ruler) {
      const [uCount, uGroup] = look.ruler.map((value) => ({ value }));
      const [inner, outer] = [BAND[1] - strip, BAND[1]];
      const ruler = add(
        new Mesh(
          new RingGeometry(inner, outer, 160, 1).rotateX(-Math.PI / 2),
          material(shaders.discVertex, shaders.rulerFragment, {
            uInner: { value: inner },
            uOuter: { value: outer },
            uCount: uCount!,
            uGroup: uGroup!,
          }),
        ),
      );
      ruler.position.y = 0.3;
    }
    ring(bead(BAND[1], RIM - 0.18, 0.28), 'moulding', 100, 6);
    add(new Mesh(shapes.rim(RIM, around(60)), metal('#c98a35')));

    if (look.teeth) disc.add(...teeth(look.teeth, gain));
    if (id === 'yugas') yugaWalls(add, disc);
    centrepiece(id, disc, gain, add);
    return { group, disc, gain, angle: START[id] ?? 0 };
  }

  /** One bud to each part, and a longer one that nudges the next wheel on. */
  function teeth(count: number, gain: IUniform<number>[]) {
    const shape = shapes.bud();
    const gold = metal('#f0b04a');
    gain.push(gold.uniforms.uGain as IUniform<number>);
    const size = clamp((RIM * Math.PI * 2) / count / 0.42, 0.42, 1.25);
    const mesh = new InstancedMesh(shape, gold, count);
    mesh.frustumCulled = false;
    const turn = new Quaternion();
    const out = new Vector3();
    const up = new Vector3(0, 1, 0);
    const matrix = new Matrix4();
    for (let i = 0; i < count; i++) {
      const degrees = (i / count) * 360;
      const long = i === 0 ? 1.7 : 1;
      turn.setFromUnitVectors(up, out.set(...onCircle(degrees, 1)));
      mesh.setMatrixAt(
        i,
        matrix.compose(
          new Vector3(...onCircle(degrees, RIM - 0.12, 0.12)),
          turn,
          new Vector3(size, size * long, size),
        ),
      );
    }
    ornaments.push(mesh);
    const ruby = metal('#c8203a', 0.6);
    gain.push(ruby.uniforms.uGain as IUniform<number>);
    const stone = new Mesh(new SphereGeometry(0.13, 20, 14), ruby);
    stone.position.set(...onCircle(0, RIM - 0.16, 0.3));
    ornaments.push(stone);
    return [mesh, stone];
  }

  function part(level: number, text: string, anchor: Object3D, minor = false) {
    const label: Label = { text, anchor, visible: false, minor };
    labels.push(label);
    parts.push({ label, level });
  }

  function marker(parent: Object3D, at: [number, number, number]) {
    const anchor = new Object3D();
    anchor.position.set(...at);
    parent.add(anchor);
    return anchor;
  }

  function yugaWalls(add: (mesh: Mesh<BufferGeometry, ShaderMaterial>) => Mesh, disc: Object3D) {
    const uInks = { value: ['#dccfb4', '#b8432a', '#1f5f9a', '#4a2a58'].map((c) => new Color(c)) };
    const paint = material(shaders.wallVertex, shaders.wallFragment, { uInks });
    paint.side = DoubleSide;
    add(new Mesh(shapes.yugaWalls(BAND[0], 4.16, 0.16, Math.round(150 * ctx.detail) + 40), paint));
    yugaSpans().forEach(({ from, to }, i) => {
      const { name, thousands, divine } = yugas[i]!;
      const middle = ((from + to) / 2) * 360;
      part(
        levelOf('yugas'),
        `${name}, ${divine.toLocaleString('en')}`,
        marker(disc, onCircle(middle, 3.8, thousands * shapes.STOREY + 0.62)),
      );
    });
  }

  function centrepiece(
    id: string,
    disc: Object3D,
    gain: IUniform<number>[],
    add: (mesh: Mesh<BufferGeometry, ShaderMaterial>, ornament?: boolean) => Mesh,
  ) {
    const level = levelOf(id);
    if (id === 'muhurta') {
      const copper = metal('#d07a3c');
      copper.side = DoubleSide;
      const bowl = add(new Mesh(shapes.bowl(), copper), true);
      sinking.push(bowl);
      part(level, 'Water clock', marker(disc, [0, 1.35, 0]));
    }
    if (id === 'day') {
      const sun = paintedSun(3.1, uTime, uGhost);
      sun.position.set(...onCircle(90, 1.6, 1));
      const moon = globe(0.52, {
        high: '#f2ecdc',
        low: '#8f8a86',
        grain: 2.6,
        contrast: 0.2,
        craters: 0.5,
        gain: 1.1,
        shade: '#2c3a6a',
        ghost: uGhost,
      });
      moon.mesh.position.set(...onCircle(270, 1.6, 0.8));
      moon.toSun.set(-0.5, 0.35, 0.79);
      disc.add(sun, moon.mesh);
      ornaments.push(sun, moon.mesh);
      part(level, 'Day', marker(disc, onCircle(90, 1.6, 2.1)));
      part(level, 'Night', marker(disc, onCircle(270, 1.6, 1.7)));
    }
    if (id === 'month') {
      part(level, 'Bright fortnight', marker(disc, onCircle(90, 3.9, 0.7)));
      part(level, 'Dark fortnight', marker(disc, onCircle(270, 3.9, 0.7)));
    }
    if (id === 'year') {
      part(level, 'Six months north', marker(disc, onCircle(90, 3.9, 0.8)));
      part(level, 'Six months south', marker(disc, onCircle(270, 3.9, 0.8)));
    }
    if (id === 'divine') {
      add(new Mesh(shapes.peak(), metal('#f0a838', 0.12)), true);
      part(level, 'Day of the gods', marker(disc, onCircle(90, 1.9, 0.5)));
      part(level, 'Night of the gods', marker(disc, onCircle(270, 1.9, 0.5)));
    }
    if (id === 'kalpa') {
      present(disc, gain, level, (6.5 / MANUS) * 360, 'The seventh Manu, now');
    }
    if (id === 'life') {
      present(disc, gain, level, 180 + 1.8, 'The fifty-first year, now');
      part(level, 'First half, past', marker(disc, onCircle(90, 3.9, 0.8)));
      part(level, 'Second half', marker(disc, onCircle(270, 3.9, 0.8)));
    }
  }

  /** A lamp standing on the part of the wheel we are living in. */
  function present(
    disc: Object3D,
    gain: IUniform<number>[],
    level: number,
    degrees: number,
    text: string,
  ) {
    const flame = metal('#ffb84a', 0.55);
    gain.push(flame.uniforms.uGain as IUniform<number>);
    const mesh = new Mesh(shapes.lamp(), flame);
    mesh.position.set(...onCircle(degrees, 3.9, 0.24));
    disc.add(mesh);
    ornaments.push(mesh);
    part(level, text, marker(disc, onCircle(degrees, 3.9, 1.35)));
  }

  // Names for the wheel in the middle and for its neighbours on either side.
  const names = [0, 1, -1].map((step) => {
    const anchor = new Object3D();
    root.add(anchor);
    const label: Label = { text: '', anchor, minor: step !== 0 };
    labels.push(label);
    return { step, label };
  });

  /** Point on a wheel's rim, `degrees` round from the right as seen from above. */
  function onRim(level: number, degrees: number, anchor: Object3D) {
    const p = place(nest, level, at);
    const [x, y, z] = onCircle(degrees, (RIM + 0.75) * p.scale);
    anchor.position.set(p.x + x, p.y + y, p.z + z);
  }

  function arrange() {
    wheels.forEach(({ group, gain }, i) => {
      const p = place(nest, i, at);
      group.visible = p.scale > SMALLEST && p.scale < LARGEST;
      if (!group.visible) return;
      group.position.set(p.x, p.y, p.z);
      group.scale.setScalar(p.scale);
      group.rotation.y = p.turn;
      // Larger wheels lie further down, so let them darken with depth.
      const depth = clamp(1 - Math.max(0, at === i ? 0 : i - at) * 0.24, 0.12, 1);
      for (const g of gain) g.value = depth;
    });
    const near = Math.round(at);
    for (const { step, label } of names) {
      const level = near + step;
      const unit = units[level];
      label.visible = Boolean(unit);
      if (!unit) continue;
      label.text = unit.name;
      onRim(level, step === 0 ? -64 : step === 1 ? 200 : 250, label.anchor);
    }
    for (const { label, level } of parts) label.visible = Math.abs(level - at) < 0.3;
  }

  function turnWheels(dt: number) {
    const here = logLength(at);
    wheels.forEach((wheel, i) => {
      if (!wheel.group.visible) return;
      // Each larger wheel turns slower by exactly its count. Smaller ones would blur, so they are capped.
      const speed = Math.min(FASTEST, ((Math.PI * 2) / TURN) * Math.exp(here - logLength(i)));
      wheel.angle += speed * dt;
      wheel.disc.rotation.y = wheel.angle;
    });
  }

  function showGuesswork() {
    uGhost.value = ghosting.value;
    for (const piece of ornaments) piece.visible = ghosting.value < 0.5;
  }

  for (const wheel of wheels) wheel.disc.rotation.y = wheel.angle;
  arrange();
  showGuesswork();
  setClock(BEGIN);

  /** Things inside a wheel that run on their own: the sinking bowl, the filling moon, the burning worlds. */
  function setClock(elapsed: number) {
    uPhase.value = elapsed / 40;
    uElongation.value = (elapsed * 7) % 360;
    const fill = (elapsed / 16) % 1;
    for (const bowl of sinking) {
      const down = fill < 0.86 ? fill * 0.62 : 0.533 * (1 - (fill - 0.86) / 0.14);
      bowl.position.y = 0.36 - down;
      bowl.rotation.set(Math.sin(elapsed * 0.9) * 0.05, 0, Math.cos(elapsed * 0.7) * 0.05);
    }
  }

  return {
    root,
    labels,
    pickables,
    set(id, value) {
      if (id !== 'glide') return;
      wanted = clamp(Number(value), 0, LAST);
      if (ctx.reducedMotion || !begun) {
        at = wanted;
        arrange();
      }
    },
    hideGuesswork(hide) {
      ghosting.aim(hide ? 1 : 0, ctx.reducedMotion);
      showGuesswork();
    },
    readout: () => describe(Math.round(wanted)),
    update(dt, elapsed) {
      begun = true;
      uTime.value = elapsed;
      if (at !== wanted) {
        // Long falls run at a steady pace and ease into the last wheel.
        const gap = wanted - at;
        const step = Math.min(
          Math.abs(gap),
          Math.max(0.0015, Math.min(1.5 * dt, Math.abs(gap) * 2.6 * dt)),
        );
        at = Math.abs(gap) < 0.002 ? wanted : at + Math.sign(gap) * step;
        arrange();
      }
      if (!ctx.reducedMotion) {
        turnWheels(dt);
        setClock(elapsed + BEGIN);
      }
      if (ghosting.step(dt)) showGuesswork();
    },
    dispose() {},
  };
}
