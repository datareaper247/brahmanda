import { Group, Mesh, MeshBasicMaterial, Object3D, SphereGeometry, Vector3 } from 'three';
import type { Vector3Tuple } from 'three';
import { Glide, lerp } from '../../stage/tween';
import type { Label, Pickable, SceneContext, Shot, WorldScene } from '../types';
import { globe, paintedSun } from '../shared/bodies';
import { formatDay } from '../shared/clock';
import { cellTargets, enamelRing, ringPoint } from '../shared/enamel';
import type { Profile } from '../shared/enamel';
import { division, NAKSHATRA, nakshatras } from '../sky/model';
import { hairlines, reshape, strand, uniformsOf } from '../shared/strand';
import type { StrandPoint } from '../shared/strand';
import { dateOf, FIRST_DAY, formatDate, LAST_DAY } from './dates';
import {
  drift,
  earthAt,
  marsAt,
  oppositionAfter,
  siderealLongitude,
  sight,
  STAR_ZERO,
  stations,
} from './model';
import type { Vec } from './model';

type Frame = 'sun' | 'earth';

const shots: Record<Frame, Shot> = {
  sun: { position: [0, 7.2, 9.4], target: [0, 0.6, -2.3] },
  earth: { position: [0, 17.4, 10.4], target: [0, 0, 0.1] },
};

const RAD = Math.PI / 180;
/** Scene units to one astronomical unit. */
const AU = 2.35;
const YEAR = 365.25;
/** Seven overtakings, near enough. After this the rosette starts to repeat itself. */
const SPAN = 15 * YEAR;

/** The band stands up as a wall around the Sun, and lies flat around the Earth. */
const wall: Record<Frame, Profile> = {
  sun: (v) => [6.75 + 0.15 * v, -0.45 + 2.75 * v],
  earth: (v) => [6.6 + 1.5 * v, 0.02 + 0.12 * v],
};
const rim: Record<Frame, Profile> = {
  sun: (v) => [6.9 + 0.14 * v, 2.3 + 0.06 * v],
  earth: (v) => [8.1 + 0.16 * v, 0.14 + 0.04 * v],
};
const sill: Record<Frame, Profile> = {
  sun: (v) => [6.55 + 0.2 * v, -0.47 + 0.02 * v],
  earth: (v) => [6.44 + 0.16 * v, 0.0 + 0.02 * v],
};

const toScene = ([x, y, z]: Vec): Vector3Tuple => [x * AU, z * AU, -y * AU];
const minus = (a: Vec, b: Vec): Vec => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];

/** North on the sky is up the band. Stretched, or the loop would close to a sliver. */
const acrossBand = (latitude: number) => 0.12 + 0.16 * latitude;

/** A place on the band, just clear of its surface. */
function onBand(longitude: number, latitude: number, mix: 0 | 1): Vector3Tuple {
  const [x, y, z] = ringPoint(wall.sun, wall.earth, mix, longitude, acrossBand(latitude));
  const inward = mix ? 1 : 0.988;
  return [x * inward, y + (mix ? 0.05 : 0), z * inward];
}

/** Where the line from `a` through `b` would strike the wall if it never bent. */
function meetBand(a: Vector3Tuple, b: Vector3Tuple): Vector3Tuple {
  const [dx, dy, dz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const [radius] = wall.sun(0.5);
  const p = dx * dx + dz * dz;
  const q = a[0] * dx + a[2] * dz;
  const s = (Math.sqrt(q * q - p * (a[0] ** 2 + a[2] ** 2 - radius ** 2)) - q) / p;
  return [a[0] + dx * s, a[1] + dy * s, a[2] + dz * s];
}

const BENDS = 10;

/**
 * Earth to Mars, then on to the band. Around the Sun the last stretch bends, because the
 * band is drawn close and the true direction belongs to stars that are not.
 */
function sightline(day: number): StrandPoint[] {
  const date = dateOf(day);
  const earth = earthAt(date);
  const mars = marsAt(date);
  const { longitude, latitude } = sight(date);
  const a = toScene(earth);
  const b = toScene(mars);
  const c = onBand(longitude, latitude, 0);
  const near = toScene(minus(mars, earth));
  const far = onBand(longitude, latitude, 1);

  const straight = meetBand(a, b);
  const heat = drift(date) < 0 ? 1 : 0;
  const points: StrandPoint[] = [{ at: a, to: [0, 0, 0], t: day, heat }];
  for (let i = 0; i <= BENDS; i++) {
    const s = i / BENDS;
    const at = b.map((x, k) => x + (straight[k]! - x) * s + (c[k]! - straight[k]!) * s * s);
    const to = near.map((x, k) => lerp(x, far[k]!, s));
    points.push({ at: at as Vector3Tuple, to: to as Vector3Tuple, t: day, heat });
  }
  return points;
}

/** The same line, clocked so that `until` 0 stops it at Mars and 1 lets it reach the band. */
const stretches = (day: number) =>
  sightline(day).map((point, i) => ({ ...point, t: i < 2 ? 0 : 1 }));

const segments = (points: StrandPoint[]) =>
  points.slice(1).flatMap((point, i) => [points[i]!, point]);

const range = (from: number, to: number, count: number) =>
  Array.from({ length: count + 1 }, (_, i) => from + ((to - from) * i) / count);

export function createMars(ctx: SceneContext): WorldScene {
  const root = new Group();
  const turntable = new Group();
  const zodiac = new Group();
  root.add(turntable);
  turntable.add(zodiac);

  const opposition = oppositionAfter(dateOf(-30));
  // Put the place where Mars stands at opposition straight ahead.
  const yaw = 90 - sight(opposition).longitude;
  turntable.rotation.y = yaw * RAD;
  zodiac.rotation.y = STAR_ZERO * RAD;

  const time = { value: 0 };
  const ghost = { value: 0 };
  const held = { value: 0 };
  const today = { value: 0 };
  const lamps = { sun: { value: new Vector3() }, moon: { value: new Vector3() } };

  const ghosting = new Glide(0, 0.9);
  const holding = new Glide(0, 4.2);
  const passing = new Glide(0, 0.6);
  let frame: Frame = 'sun';
  let chosen = 0;

  const ring = { mix: held, ghost, time, lamps, up: 1 };
  const around = Math.round(8 + 6 * ctx.detail) * 27;
  const band = enamelRing(wall.sun, wall.earth, {
    ...ring,
    pattern: 'arches',
    cells: 27,
    around,
    gain: 0.3,
    grounds: ['#142a6b', '#4c1230', '#0d3d4a', '#231c5c', '#5c1c1a', '#123f38'],
    blooms: ['#c9b7a8', '#c98f3a', '#b9756f', '#c2b9a8', '#b7654c', '#c9a970'],
  });
  const beads = { ...ring, pattern: 'moulding' as const, around };
  zodiac.add(
    band,
    enamelRing(rim.sun, rim.earth, { ...beads, cells: 216 }),
    enamelRing(sill.sun, sill.earth, { ...beads, cells: 162 }),
  );

  // Fifteen years of both planets. Subtracting the Earth turns ellipses into the rosette.
  const count = Math.round(1500 * (0.5 + 0.5 * ctx.detail));
  const years = range(-SPAN / 2, SPAN / 2, count).map((day) => {
    const date = dateOf(day);
    const earth = earthAt(date);
    const mars = marsAt(date);
    const seen = minus(mars, earth);
    return { day, earth, mars, seen, bearing: Math.atan2(seen[1], seen[0]) };
  });
  const isRetrograde = (i: number) => {
    const a = years[Math.max(0, i - 1)]!.bearing;
    const b = years[Math.min(count, i + 1)]!.bearing;
    return Math.sin(b - a) < 0;
  };
  const trail = years.map(({ mars, seen, day }, i) => ({
    at: toScene(mars),
    to: toScene(seen),
    t: day,
    heat: isRetrograde(i) ? 1 : 0,
  }));
  const rosette = strand(trail, { cool: '#c9843c', warm: '#ff2a0a', width: 0.05, mix: held });
  uniformsOf(rosette).uWarm.value.multiplyScalar(2.6);
  const silk = hairlines(
    years.flatMap(({ earth }, i) => [
      { ...trail[i]!, at: toScene(earth), to: [0, 0, 0] as Vector3Tuple },
      trail[i]!,
    ]),
    { cool: '#3c62c9', warm: '#ff5a2a', mix: held },
  );

  const year = range(0, YEAR, 180).map((day) => earthAt(dateOf(day)));
  const earthRoad = strand(
    year.map((earth) => ({ at: toScene(earth), to: [0, 0, 0] })),
    { cool: '#5b9dff', width: 0.035, mix: held },
  );
  const sunRoad = strand(
    year.map((earth) => ({ at: [0, 0, 0], to: toScene(minus([0, 0, 0], earth)) })),
    { cool: '#ffb23d', width: 0.035, mix: held },
  );

  const path = range(FIRST_DAY, LAST_DAY, 200).map((day) => {
    const date = dateOf(day);
    const { longitude, latitude } = sight(date);
    return {
      at: onBand(longitude, latitude, 0),
      to: onBand(longitude, latitude, 1),
      t: day,
      heat: drift(date) < 0 ? 1 : 0,
    };
  });
  const loop = strand(path, {
    cool: '#ffc258',
    warm: '#ff3a12',
    width: 0.085,
    strength: 1.25,
    ahead: 0.25,
    mix: held,
    until: today,
  });
  uniformsOf(loop).uWarm.value.multiplyScalar(2.2);
  const fan = hairlines(
    range(FIRST_DAY, LAST_DAY, 60).flatMap((day) => segments(sightline(day))),
    { cool: '#d9a35a', warm: '#ff5a2a', strength: 0.2, mix: held, until: today },
  );
  const line = strand(stretches(0), {
    cool: '#ffe3ad',
    warm: '#ff8a5c',
    width: 0.04,
    strength: 1.1,
    mix: held,
    until: { value: 1 },
  });
  turntable.add(silk, rosette, earthRoad, sunRoad, fan, loop, line);

  const sun = paintedSun(2.1, time, ghost);
  const earth = globe(0.21, {
    high: '#5f9a5a',
    low: '#1f4f9e',
    grain: 2.2,
    contrast: 0.05,
    shade: '#2a4a90',
    gain: 1.5,
    ghost,
  });
  const planet = globe(0.18, {
    high: '#e2703a',
    low: '#8c2f1a',
    grain: 1.9,
    contrast: 0.14,
    craters: 0.2,
    shade: '#5a2418',
    gain: 1.7,
    ghost,
  });
  const mark = new Mesh(
    new SphereGeometry(0.07, 16, 12),
    new MeshBasicMaterial({ color: '#ffe9c4' }),
  );
  mark.material.color.multiplyScalar(1.4);
  turntable.add(sun, earth.mesh, planet.mesh, mark);

  const makeLabel = (text: string, minor = false): Label => ({
    text,
    anchor: new Object3D(),
    minor,
  });
  const names = {
    sun: makeLabel('Sun'),
    earth: makeLabel('Earth'),
    mars: makeLabel('Mars'),
  };
  sun.add(names.sun.anchor);
  names.sun.anchor.position.y = -0.72;
  earth.mesh.add(names.earth.anchor);
  names.earth.anchor.position.y = -0.42;
  planet.mesh.add(names.mars.anchor);
  names.mars.anchor.position.y = -0.4;

  const marker = new SphereGeometry(0.055, 12, 8);
  const turning = stations(dateOf(FIRST_DAY), dateOf(LAST_DAY)).map(({ date, begins }) => {
    const { longitude, latitude } = sight(date);
    const gem = new Mesh(marker, new MeshBasicMaterial({ color: '#ff8a5c' }));
    const caption = makeLabel(`Stops, ${formatDay(date).replace(/ \d+$/, '')}`, true);
    caption.anchor.position.y = -0.34;
    gem.add(caption.anchor);
    turntable.add(gem);
    const name = begins === 'retrograde' ? 'First stop' : 'Second stop';
    const next = begins === 'retrograde' ? 'turns west' : 'turns east again';
    const detail = `On ${formatDay(date)} Mars stands still against the stars, then ${next}.`;
    return { gem, caption, name, detail, longitude, latitude, on: formatDay(date) };
  });

  // Name the stretch of the band that the loop crosses.
  const cells = cellTargets(wall.sun, wall.earth, 27);
  zodiac.add(...cells.meshes);
  const crossed = [...new Set(path.map((_, i) => cellAt(FIRST_DAY + i * 1.5)))].map((i) => {
    const caption = makeLabel(nakshatras[i]!, true);
    zodiac.add(caption.anchor);
    return { i, caption };
  });

  function cellAt(day: number) {
    return division(siderealLongitude(sight(dateOf(day)).longitude), NAKSHATRA);
  }

  const labels = [
    names.mars,
    names.earth,
    names.sun,
    ...turning.map((s) => s.caption),
    ...crossed.map((c) => c.caption),
  ];

  const blend = (object: Object3D, from: Vector3Tuple, to: Vector3Tuple) =>
    object.position.fromArray(from).lerp(scratch.fromArray(to), held.value);
  const scratch = new Vector3();
  const sunAt = new Vector3();

  /** Everything that depends on the date. */
  function placeBodies() {
    const day = passing.value;
    const date = dateOf(day);
    const e = earthAt(date);
    const m = marsAt(date);
    const { longitude, latitude } = sight(date);
    blend(sun, [0, 0, 0], toScene(minus([0, 0, 0], e)));
    blend(earth.mesh, toScene(e), [0, 0, 0]);
    blend(planet.mesh, toScene(m), toScene(minus(m, e)));
    blend(mark, onBand(longitude, latitude, 0), onBand(longitude, latitude, 1));

    turntable.updateMatrixWorld(true);
    sun.getWorldPosition(sunAt);
    lamps.sun.value.copy(sunAt).setY(0.9);
    mark.getWorldPosition(lamps.moon.value).multiplyScalar(0.5);
    for (const body of [earth, planet]) {
      body.mesh.getWorldPosition(scratch);
      body.toSun.subVectors(sunAt, scratch).normalize();
    }
    reshape(line, stretches(day));
    today.value = day;
    band.material.uniforms.uActive!.value = cellAt(day);
  }

  /** Everything that depends on which body is held still. */
  function placeFrame() {
    const k = held.value;
    for (const { gem, longitude, latitude } of turning)
      blend(gem, onBand(longitude, latitude, 0), onBand(longitude, latitude, 1));
    for (const { i, caption } of crossed)
      caption.anchor.position.set(
        ...ringPoint(wall.sun, wall.earth, k, (i + 0.5) * NAKSHATRA, 1.06),
      );
    dim(ghosting.value);
  }

  /** Eight circuits lie on top of each other until the frame changes, so start them faint. */
  function dim(bare: number) {
    const k = held.value;
    uniformsOf(rosette).uStrength.value = lerp(0.11, 1.0, k);
    uniformsOf(silk).uStrength.value = lerp(0, 0.05, k) * (1 - bare);
    uniformsOf(earthRoad).uStrength.value = lerp(0.8, 0, k);
    uniformsOf(sunRoad).uStrength.value = lerp(0, 0.8, k);
    uniformsOf(fan).uStrength.value = lerp(0.2, 0.1, k) * (1 - bare);
    // Seen from the Earth the line is straight. Around the Sun its last stretch is our invention.
    uniformsOf(line).uUntil.value = bare > 0.5 && k < 0.5 ? 0 : 1;
  }

  function refresh() {
    placeBodies();
    placeFrame();
  }
  refresh();
  cells.place(0);

  const hit = new MeshBasicMaterial({ visible: false });
  const easier = (object: Object3D, radius: number) => {
    const target = new Mesh(new SphereGeometry(radius, 10, 8), hit);
    object.add(target);
    return target;
  };

  const pickables: Pickable[] = [
    {
      object: easier(planet.mesh, 0.34),
      name: 'Mars',
      get detail() {
        const { distance } = sight(dateOf(chosen));
        return `${distance.toFixed(2)} times the Earth–Sun distance away on this date. It takes 687 days to go round.`;
      },
    },
    {
      object: easier(earth.mesh, 0.36),
      name: 'Earth',
      detail: 'It goes round in 365 days, so it overtakes Mars about every 780.',
    },
    {
      object: easier(sun, 0.4),
      name: 'Sun',
      detail: 'Mars runs backwards in the weeks around the date it stands opposite the Sun.',
    },
    ...turning.map(({ gem, name, detail }) => ({ object: easier(gem, 0.2), name, detail })),
    ...cells.meshes.map((object, i) => ({
      object,
      name: nakshatras[i]!,
      detail: `Nakṣatra ${i + 1} of 27 on the band of sky the planets keep to.`,
    })),
  ];

  return {
    root,
    labels,
    pickables,
    set(id, value) {
      const still = ctx.reducedMotion;
      if (id === 'day' && value !== chosen) {
        chosen = Number(value);
        passing.aim(chosen, still);
      }
      if (id === 'view' && value !== frame) {
        frame = value as Frame;
        holding.aim(frame === 'earth' ? 1 : 0, still);
        ctx.flyTo(shots[frame], 4);
      }
      if (still) {
        held.value = holding.value;
        refresh();
        cells.place(held.value);
      }
    },
    hideGuesswork(hidden) {
      ghosting.aim(hidden ? 1 : 0, ctx.reducedMotion);
      ghost.value = ghosting.value;
      dim(ghosting.value);
    },
    readout() {
      const rate = drift(dateOf(chosen));
      const where = nakshatras[cellAt(chosen)]!;
      const speed = `${Math.abs(rate).toFixed(2)}° a day`;
      const motion =
        Math.abs(rate) < 0.03
          ? 'is almost standing still'
          : rate < 0
            ? `is running backwards, ${speed} to the west,`
            : `is moving forwards, ${speed} to the east,`;
      const now = `On ${formatDate(chosen)} Mars ${motion} in ${where}.`;
      return frame === 'sun'
        ? `${now} It is retrograde from ${turning[0]!.on} to ${turning[1]!.on}.`
        : `${now} With the Earth held still, fifteen years of its path make seven loops.`;
    },
    update(dt, elapsed) {
      time.value = elapsed;
      if (ghosting.step(dt)) {
        ghost.value = ghosting.value;
        dim(ghosting.value);
      }
      const moving = passing.step(dt);
      const turningFrame = holding.step(dt);
      if (turningFrame) {
        held.value = holding.value;
        placeFrame();
        if (!holding.moving) cells.place(held.value);
      }
      if (moving || turningFrame) placeBodies();
    },
    dispose() {
      hit.dispose();
    },
  };
}
