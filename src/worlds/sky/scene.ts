import {
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  PointLight,
  HemisphereLight,
  RingGeometry,
  SphereGeometry,
  Vector3,
} from 'three';
import { pigment } from '../../stage/palette';
import { Glide, lerp } from '../../stage/tween';
import type { Label, Pickable, SceneContext, Shot, WorldScene } from '../types';
import { globe, paintedSun } from '../shared/bodies';
import { daysFromNow, formatMoment } from '../shared/clock';
import { cellTargets, enamelRing, onCircle, ringPoint } from '../shared/enamel';
import type { Profile } from '../shared/enamel';
import {
  ayanamsha,
  division,
  momentAt,
  NAKSHATRA,
  nakshatras,
  RASHI,
  rashis,
  reckon,
  wrap,
} from './model';
import type { Moment, Zero } from './model';
import { strand } from '../shared/strand';

type View = 'above' | 'inside';

const shots: Record<View, Shot> = {
  above: { position: [0, 11.4, 14.1], target: [0, 0.1, 0.35] },
  inside: { position: [0, 3.7, 4.8], target: [0, 1.5, -1] },
};

/** Phones back the camera away to fit the frame. Start closer, so it stays inside the wall. */
const insideOnPhone: Shot = { position: [0, 2.9, 1.6], target: [0, 1.9, -1] };

const RAD = Math.PI / 180;
const SUN_RADIUS = 5.5;

/** Seen from above the wheel is a shallow dish. Seen from inside, its rim folds up into a wall. */
const wall: Record<View, Profile> = {
  above: (v) => [4.86 + 2.02 * v, 0.08 + 0.95 * v * v],
  inside: (v) => [5.0 + 1.05 * v, 0.1 + 3.5 * v],
};
const rim: Record<View, Profile> = {
  above: (v) => [6.88 + 0.19 * v, 1.03 + 0.05 * v],
  inside: (v) => [6.05 + 0.1 * v, 3.6 + 0.16 * v],
};
const flat =
  (inner: number, outer: number, height: number, rise = 0): Profile =>
  (v) => [lerp(inner, outer, v), height + rise * v];

const label = (text: string, minor = false): Label => ({ text, anchor: new Object3D(), minor });

export function createSky(ctx: SceneContext): WorldScene {
  const root = new Group();
  const turntable = new Group();
  const zodiac = new Group();
  const dial = new Group();
  root.add(turntable);
  turntable.add(zodiac, dial);

  const time = { value: 0 };
  const ghost = { value: 0 };
  const fold = { value: 0 };
  const lamps = { sun: { value: new Vector3() }, moon: { value: new Vector3() } };
  const shared = { mix: fold, ghost, time, lamps };
  const around = (n: number) => Math.round((n * (0.4 + 0.6 * ctx.detail)) / 27) * 27;

  const ghosting = new Glide(0, 0.9);
  const folding = new Glide(0, 2.4);
  const days = new Glide(0, 0.7);
  const zeroing = new Glide(1, 1.8);
  let view: View = 'above';
  let zero: Zero = 'sidereal';
  let moment: Moment = momentAt(daysFromNow(0));
  let chosen = 0;
  let settled = moment;
  /** Turn the wheel so that the Moon starts out on the far right. */
  const restYaw = 58 - moment.moon;

  const nakshatraRing = enamelRing(wall.above, wall.inside, {
    ...shared,
    pattern: 'arches',
    cells: 27,
    around: around(270),
    up: 10,
  });
  const rashiRing = enamelRing(flat(3.56, 4.72, 0.02, 0.05), flat(3.56, 4.86, 0.0, 0.09), {
    ...shared,
    pattern: 'lattice',
    cells: 12,
    around: around(216),
    up: 1,
    grounds: ['#0e5a4c', '#1b3f86', '#5c1636', '#0e5a4c', '#1b3f86', '#5c1636'],
  });
  const rimRing = enamelRing(rim.above, rim.inside, {
    ...shared,
    pattern: 'moulding',
    cells: 216,
    around: around(270),
    up: 1,
  });
  const curb = enamelRing(flat(4.72, 4.86, 0.09), flat(4.86, 5.0, 0.12), {
    ...shared,
    pattern: 'moulding',
    cells: 162,
    around: around(216),
    up: 1,
  });
  zodiac.add(nakshatraRing, rashiRing, rimRing, curb);

  const tithiRing = enamelRing(flat(1.98, 3.4, 0.02), flat(1.98, 3.4, 0.02), {
    ...shared,
    pattern: 'tithis',
    cells: 30,
    around: around(216),
    up: 1,
  });
  dial.add(tithiRing);

  const still = { ...shared, up: 1 };
  turntable.add(
    enamelRing(flat(3.42, 3.56, 0.05), flat(3.42, 3.56, 0.05), {
      ...still,
      pattern: 'moulding',
      cells: 120,
      around: around(216),
    }),
    enamelRing(flat(1.84, 1.96, 0.05), flat(1.84, 1.96, 0.05), {
      ...still,
      pattern: 'moulding',
      cells: 66,
      around: around(135),
    }),
    enamelRing(flat(0.02, 1.82, 0.0), flat(0.02, 1.82, 0.0), {
      ...still,
      pattern: 'petals',
      cells: 16,
      around: around(135),
    }),
  );

  // A lotus bud over every fold of the rim.
  const bud = new SphereGeometry(1, 10, 8);
  const buds = new InstancedMesh(
    bud,
    new MeshStandardMaterial({
      color: pigment.orpiment,
      emissive: '#7a3f08',
      emissiveIntensity: 0.6,
      roughness: 0.3,
      metalness: 0.45,
    }),
    108,
  );
  buds.frustumCulled = false;
  zodiac.add(buds);

  const observer = globe(0.34, {
    high: '#5f9a5a',
    low: '#1f4f9e',
    grain: 2.2,
    contrast: 0.05,
    shade: '#2a4a90',
    gain: 1.3,
    ghost,
  });
  observer.mesh.position.y = 0.42;
  turntable.add(observer.mesh);

  const moon = globe(0.66, {
    high: '#8d8b9b',
    low: '#f6edda',
    grain: 1.5,
    contrast: 0.09,
    craters: 0.4,
    shade: '#26345f',
    gain: 0.8,
    ghost,
  });
  const sun = new Group();
  sun.add(paintedSun(3.1, time, ghost));
  const sunTarget = new Mesh(
    new SphereGeometry(0.55, 12, 8),
    new MeshBasicMaterial({ visible: false }),
  );
  sun.add(sunTarget);
  turntable.add(sun, moon.mesh);

  const sunLight = new PointLight('#ffc27a', 30, 16, 1.6);
  const moonLight = new PointLight('#cfdcff', 12, 9, 1.6);
  sun.add(sunLight);
  moon.mesh.add(moonLight);
  root.add(new HemisphereLight('#7c94d0', '#1a1016', 0.9));

  // Unit-length sightlines, stretched to fit.
  const unit = [0, 0.5, 1].map((x) => ({ at: [x, 0, 0] as [number, number, number] }));
  const sunLine = strand(unit, { cool: '#ffab3d', width: 0.05, strength: 0.9 });
  const moonLine = strand(unit, { cool: '#b9ccff', width: 0.05, strength: 0.8 });
  turntable.add(sunLine, moonLine);

  const moonRadius = () => lerp(4.45, 3.95, fold.value);
  const moonLift = () => lerp(0.95, 1.75, fold.value);

  /** One circuit of the Moon at its real latitudes, up to five degrees off the Sun's road. */
  function moonRoad() {
    const points = Array.from({ length: 121 }, (_, i) => {
      const { moon: lon, moonLatitude } = momentAt(daysFromNow((i / 120 - 0.5) * 27.4));
      const at = (r: number, lift: number) =>
        onCircle(lon, r, lift + r * Math.tan(moonLatitude * RAD));
      return { at: at(4.45, 0.95), to: at(3.95, 1.75) };
    });
    return strand(points, { cool: '#8fa6e6', width: 0.028, strength: 0.42, mix: fold });
  }
  const road = moonRoad();
  turntable.add(road);

  const names = {
    sun: label('Sun'),
    moon: label('Moon'),
    tithi: label('Tithi'),
    here: label('Nakṣatra'),
    rashi: label('Rāśi', true),
    near: [-3, -2, -1, 1, 2, 3].map(() => label('', true)),
  };
  sun.add(names.sun.anchor);
  names.sun.anchor.position.y = 0.95;
  moon.mesh.add(names.moon.anchor);
  names.moon.anchor.position.y = -0.95;
  dial.add(names.tithi.anchor);
  zodiac.add(names.here.anchor, names.rashi.anchor, ...names.near.map((n) => n.anchor));

  const targets = new Group();
  zodiac.add(targets);
  const unseen = new MeshBasicMaterial({ visible: false, side: 2 });
  const cells = cellTargets(wall.above, wall.inside, 27);
  targets.add(...cells.meshes);
  const flatTarget = (inner: number, outer: number, height: number, start = 0, sweep = 360) => {
    const mesh = new Mesh(new RingGeometry(inner, outer, 24, 1, start * RAD, sweep * RAD), unseen);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = height;
    return mesh;
  };
  const rashiTargets = rashis.map((_, i) => flatTarget(3.56, 4.72, 0.05, i * RASHI, RASHI));
  targets.add(...rashiTargets);
  const tithiTarget = flatTarget(1.98, 3.4, 0.03);
  dial.add(tithiTarget);

  const matrix = new Matrix4();
  function placeRim() {
    for (let i = 0; i < buds.count; i++) {
      const big = i % 4 === 0;
      const s = big ? 0.085 : 0.045;
      const [x, y, z] = ringPoint(rim.above, rim.inside, fold.value, (i / buds.count) * 360, 0.5);
      matrix.makeScale(s, s * 1.5, s).setPosition(x, y + s * 1.2, z);
      buds.setMatrixAt(i, matrix);
    }
    buds.instanceMatrix.needsUpdate = true;
  }

  const starZero = () => (zero === 'sidereal' ? ayanamsha(daysFromNow(chosen)) : 0);
  const along = new Vector3(1, 0, 0);
  const reach = new Vector3();
  const aim = (line: Object3D, from: Vector3, to: Vector3) => {
    const length = reach.subVectors(to, from).length();
    line.position.copy(from);
    line.quaternion.setFromUnitVectors(along, reach.normalize());
    line.scale.setScalar(length);
  };

  function captions() {
    const nakshatra = division(settled.moon, NAKSHATRA, starZero());
    const rashi = division(settled.moon, RASHI, starZero());
    const { tithi, day, paksha } = reckon(settled.elongation);
    nakshatraRing.material.uniforms.uActive!.value = nakshatra;
    rashiRing.material.uniforms.uActive!.value = rashi;

    const head = (i: number) =>
      ringPoint(wall.above, wall.inside, fold.value, (i + 0.5) * NAKSHATRA, 1.02);
    names.here.text = nakshatras[nakshatra]!;
    names.here.anchor.position.set(...head(nakshatra));
    names.near.forEach((near, k) => {
      const i = (nakshatra + (k < 3 ? k - 3 : k - 2) + 27) % 27;
      near.text = nakshatras[i]!;
      near.anchor.position.set(...head(i));
    });
    names.rashi.text = rashis[rashi]![0];
    names.rashi.anchor.position.set(...onCircle((rashi + 0.5) * RASHI, 4.2, 0.12));
    names.tithi.text = `${paksha === 'śukla' ? 'Bright' : 'Dark'} half, tithi ${day}`;
    names.tithi.anchor.position.set(...onCircle((tithi - 0.5) * 12, 2.7, 0.15));
  }

  const sunward = new Vector3();
  function place() {
    const spun = lerp(restYaw, nearest(90 - moment.moon, restYaw), fold.value);
    turntable.rotation.y = spun * RAD;
    zodiac.rotation.y = ayanamsha(daysFromNow(days.value)) * zeroing.value * RAD;
    dial.rotation.y = moment.sun * RAD;
    tithiRing.material.uniforms.uElongation!.value = moment.elongation;

    // From inside, the Moon's sightline would run straight through the camera.
    moonLine.visible = fold.value < 0.5;
    const height = lerp(1.15, 1.9, fold.value);
    sun.position.set(...onCircle(moment.sun, SUN_RADIUS, height));
    const r = moonRadius();
    moon.mesh.position.set(
      ...onCircle(moment.moon, r, moonLift() + r * Math.tan(moment.moonLatitude * RAD)),
    );
    // The crust of the Moon that faces us never changes.
    moon.mesh.rotation.y = (moment.moon + 180) * RAD;

    turntable.updateMatrixWorld(true);
    sun.getWorldPosition(lamps.sun.value);
    moon.mesh.getWorldPosition(lamps.moon.value);
    sunward.set(...onCircle(moment.sun + spun, 1));
    moon.toSun.copy(sunward);
    observer.toSun.copy(sunward);

    aim(sunLine, observer.mesh.position, sun.position);
    aim(moonLine, observer.mesh.position, moon.mesh.position);
  }

  /** Same direction as `angle`, less than half a turn from `reference`. */
  function nearest(angle: number, reference: number) {
    return reference + wrap(angle - reference + 180) - 180;
  }

  function refresh() {
    place();
    placeRim();
    cells.place(fold.value);
    captions();
  }
  refresh();

  const labels = [names.moon, names.sun, names.here, names.tithi, names.rashi, ...names.near];

  const pickables: Pickable[] = [
    {
      object: moon.mesh,
      name: 'Moon',
      get detail() {
        const { lit } = reckon(settled.elongation);
        return `${Math.round(lit * 100)}% lit. It moves about 13° a day against the stars and the Sun about 1°, so it gains roughly one tithi a day.`;
      },
    },
    {
      object: sunTarget,
      name: 'Sun',
      detail:
        'Tithis are counted from here. The ring of thirty cells starts at the Sun and turns with it.',
    },
    {
      object: tithiTarget,
      name: 'The thirty tithis',
      detail:
        'Each cell is 12° of angle between Sun and Moon. The small moons show how it looks from Earth halfway through each one.',
    },
    ...cells.meshes.map((mesh, i) => ({
      object: mesh,
      name: nakshatras[i]!,
      detail: `Nakṣatra ${i + 1} of 27, from ${arc(i * NAKSHATRA)} to ${arc((i + 1) * NAKSHATRA)}.`,
    })),
    ...rashis.map(([name, gloss], i) => ({
      object: rashiTargets[i]!,
      name,
      detail: `Rāśi ${i + 1} of 12, ${gloss}. From ${i * RASHI}° to ${(i + 1) * RASHI}°.`,
    })),
  ];

  const colored = [sunLine, moonLine, road];
  const strengths = colored.map((line) => line.material.uniforms.uStrength!.value as number);

  return {
    root,
    labels,
    pickables,
    set(id, value) {
      const still = ctx.reducedMotion;
      if (id === 'days') {
        if (value === chosen) return;
        chosen = Number(value);
        settled = momentAt(daysFromNow(chosen));
        days.aim(chosen, still);
      }
      if (id === 'zero') {
        zero = value as Zero;
        zeroing.aim(zero === 'sidereal' ? 1 : 0, still);
      }
      if (id === 'view' && value !== view) {
        view = value as View;
        folding.aim(view === 'inside' ? 1 : 0, still);
        ctx.flyTo(view === 'inside' && ctx.detail < 1 ? insideOnPhone : shots[view], 2.6);
      }
      if (still) {
        moment = settled;
        fold.value = folding.value;
        refresh();
      }
      captions();
    },
    hideGuesswork(hidden) {
      ghosting.aim(hidden ? 1 : 0, ctx.reducedMotion);
      ghost.value = ghosting.value;
      buds.visible = !hidden;
      colored.forEach((line, i) => {
        line.material.uniforms.uStrength!.value = strengths[i]! * (hidden ? 0.7 : 1);
      });
    },
    readout() {
      const { tithi, day, paksha, lit } = reckon(settled.elongation);
      const half = paksha === 'śukla' ? 'bright' : 'dark';
      const name =
        tithi === 15 ? ', the full-moon tithi' : tithi === 30 ? ', the new-moon tithi' : '';
      const where = nakshatras[division(settled.moon, NAKSHATRA, starZero())]!;
      const from = zero === 'sidereal' ? '' : ' if you count from the equinox';
      return `On ${formatMoment(daysFromNow(chosen))} it is tithi ${day} of the ${half} half (${paksha} pakṣa)${name}. The Moon is ${Math.round(lit * 100)}% lit and stands in ${where}${from}.`;
    },
    update(dt, elapsed) {
      time.value = elapsed;
      if (ghosting.step(dt)) ghost.value = ghosting.value;
      const turning = zeroing.step(dt);
      const passing = days.step(dt);
      const bending = folding.step(dt);
      if (passing) moment = momentAt(daysFromNow(days.value));
      if (bending) {
        fold.value = folding.value;
        placeRim();
        captions();
        if (!folding.moving) cells.place(fold.value);
      }
      if (turning || passing || bending) place();
    },
    dispose() {
      buds.dispose();
      unseen.dispose();
    },
  };
}

function arc(degrees: number) {
  const minutes = Math.round(degrees * 60);
  const rest = minutes % 60;
  return `${Math.floor(minutes / 60)}°${rest ? `${String(rest).padStart(2, '0')}′` : ''}`;
}
