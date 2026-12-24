import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  CatmullRomCurve3,
  CircleGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DirectionalLight,
  DoubleSide,
  Group,
  HemisphereLight,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  InstancedMesh,
  LatheGeometry,
  LineBasicMaterial,
  LineSegments,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  PlaneGeometry,
  Points,
  Quaternion,
  RingGeometry,
  ShaderMaterial,
  TubeGeometry,
  Vector2,
  Vector3,
} from 'three';
import type { IUniform } from 'three';
import { seeded } from '../../stage/random';
import { Glide } from '../../stage/tween';
import type { Label, Pickable, SceneContext, Shot, WorldScene } from '../types';
import {
  ABOVE,
  BELOW,
  BUTTRESS_HEIGHT,
  CITY_WIDTH,
  CONTINENT,
  coneWidth,
  GROUND_WIDTH,
  ORDINARY_SLOPE,
  quarters,
  ranges,
  RANGE_SIZE,
  SCALE,
  TREE_HEIGHT,
  widthAt,
} from './model';
import * as shaders from './shaders';
import {
  hillGeometry,
  meruGeometry,
  noise,
  rangeGeometry,
  reliefAt,
  surfacePoint,
} from './terrain';

const TOP = ABOVE * SCALE;
const ROOT = -BELOW * SCALE;
const SHORE = (CONTINENT / 2) * SCALE;
const SEA = SHORE + CONTINENT * SCALE;
/** Half-angle of the opened wedge, in radians. The east and west mountains stay clear of it. */
const WEDGE = 1.28;
const BUTTRESS_AT = 1.47;

type Uniforms = Record<string, IUniform>;

/**
 * A narrow screen moves the camera further out along the same line, so each camera
 * sits close to the height of its target. Any lower and it would end up underground.
 */
const shots: Record<'plain' | 'open' | 'ordinary', Shot> = {
  plain: { position: [3, 3.3, 14.8], target: [0, 4.75, 0] },
  open: { position: [1.8, 2.1, 13], target: [0, 2.7, 0] },
  ordinary: { position: [9, 7.5, 32], target: [0, 3.4, 0] },
};

const rangeColor: Record<string, [string, string]> = {
  Niṣadha: ['#8a4a26', '#e39a4a'],
  Hemakūṭa: ['#7a5418', '#f0c04a'],
  Himavat: ['#4a5a78', '#eef2f8'],
  Nīla: ['#1e3a7a', '#4f86d8'],
  Śveta: ['#7c7f8c', '#f4f0e6'],
  Śṛṅgin: ['#2d6a5c', '#8fd0b4'],
};

const buttressColor: [string, string][] = [
  ['#6b4a3a', '#d8a878'],
  ['#7a3524', '#e58a4a'],
  ['#5a4a6a', '#c49ad0'],
  ['#3f5f4a', '#a8cf90'],
];

function spire() {
  const profile = [
    [0.3, 0],
    [0.3, 0.2],
    [0.36, 0.22],
    [0.34, 0.3],
    [0.3, 0.5],
    [0.2, 0.72],
    [0.1, 0.86],
    [0.13, 0.9],
    [0.03, 0.95],
    [0, 1.2],
  ].map(([r, y]) => new Vector2(r, y));
  return new LatheGeometry(profile, 8);
}

function tree() {
  const profile = [
    [0.07, 0],
    [0.05, 0.4],
    [0.34, 0.42],
    [0.46, 0.6],
    [0.36, 0.86],
    [0, 1],
  ].map(([r, y]) => new Vector2(r, y));
  return new LatheGeometry(profile, 7);
}

/** Towers of Brahmā's city, then of the eight guardians' cities around it: (x, z, height). */
function cityPlan(random: () => number, detail: number) {
  const radius = (CITY_WIDTH / 2) * SCALE;
  const towers: [number, number, number][] = [[0, 0, 2.1]];
  const count = Math.round(110 * detail) + 30;
  for (let i = 1; i < count; i++) {
    const r = radius * 0.95 * Math.sqrt(i / count);
    const a = i * 2.39996;
    towers.push([
      Math.cos(a) * r,
      Math.sin(a) * r,
      1.45 * (1 - r / radius) ** 1.25 * (0.65 + 0.5 * random()) + 0.2,
    ]);
  }
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2;
    for (let i = 0; i < 7; i++) {
      const [r, b] = i === 0 ? [0, 0] : [0.095, (i / 6) * Math.PI * 2];
      towers.push([
        Math.cos(a) * 1.17 + Math.cos(b) * r,
        Math.sin(a) * 1.17 + Math.sin(b) * r,
        i === 0 ? 0.72 : 0.34,
      ]);
    }
  }
  return towers;
}

/** Vertical rule from root to summit with a tick every 10,000 yojanas. */
function heightRule() {
  const points: number[] = [0, ROOT, 0, 0, TOP, 0];
  for (let h = -10_000; h <= 80_000; h += 10_000) {
    const reach = h === 0 ? 0.42 : 0.16;
    points.push(0, h * SCALE, 0, reach, h * SCALE, 0);
  }
  for (const y of [ROOT, TOP]) points.push(-0.2, y, 0, 0.42, y, 0);
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(points), 3));
  return geometry;
}

export function createMeru(ctx: SceneContext): WorldScene {
  const root = new Group();
  const random = seeded(84);
  const n = (count: number) => Math.round(count * ctx.detail);

  const uTime = { value: 0 };
  const uGhost = { value: 0 };
  const uShow = { value: 1 };
  const uOpen = { value: 0 };
  const uOrdinary = { value: 0 };
  const ghosting = new Glide(0, 0.9);
  const opening = new Glide(0, 2.8);
  const comparing = new Glide(0, 2.4);
  let open = false;
  let ordinary = false;

  const add = <T extends Object3D>(object: T, parent: Object3D = root) => {
    parent.add(object);
    return object;
  };
  const shader = (
    vertexShader: string,
    fragmentShader: string,
    uniforms: Uniforms = {},
    extra: Partial<ShaderMaterial> = {},
  ) => {
    const material = new ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: { uTime, uGhost, uShow, uOpen, ...uniforms },
    });
    return Object.assign(material, extra);
  };
  const glowing = { transparent: true, depthWrite: false, blending: AdditiveBlending };

  // The mountain.
  add(
    new Mesh(
      meruGeometry(n(250) + 70, n(340) + 80),
      shader(shaders.meruVertex, shaders.meruFragment),
    ),
  );
  const summit = add(
    new Mesh(
      new CircleGeometry(widthAt(ABOVE) * 0.5 * SCALE, 96).rotateX(-Math.PI / 2),
      shader(shaders.summitVertex, shaders.summitFragment),
    ),
  );
  summit.position.y = TOP;

  // The land and the salt water.
  const ground = add(
    new Mesh(
      new CircleGeometry(SEA, 160).rotateX(-Math.PI / 2),
      shader(
        shaders.groundVertex,
        shaders.groundFragment,
        {},
        {
          transparent: true,
          side: DoubleSide,
        },
      ),
    ),
  );
  ground.renderOrder = -2;
  const wallShape = new PlaneGeometry(SEA, 2.4).translate(SEA / 2, -1.2, 0);
  const walls = [-1, 1].map((side) => {
    const wall = add(
      new Mesh(
        wallShape,
        shader(
          shaders.wallVertex,
          shaders.wallFragment,
          { uSide: { value: side } },
          {
            transparent: true,
            side: DoubleSide,
          },
        ),
      ),
    );
    wall.frustumCulled = false;
    wall.renderOrder = -3;
    return wall;
  });

  // Ranges, propping mountains, and trees.
  const relief = ([low, high]: [string, string], tall: number) =>
    shader(
      shaders.reliefVertex,
      shaders.reliefFragment,
      {
        uTint: { value: new Color(low) },
        uTop: { value: new Color(high) },
        uTall: { value: tall },
      },
      { side: DoubleSide },
    );
  const scenery = add(new Group());
  const rangeMeshes = ranges.map((range, i) => {
    const middle = ((range.near + range.far) / 2) * SCALE;
    const length = 2 * Math.sqrt((SHORE - 0.06) ** 2 - middle ** 2);
    const size = RANGE_SIZE * SCALE;
    const mesh = add(
      new Mesh(
        rangeGeometry(length, size, i * 7 + 3, ctx.detail),
        relief(rangeColor[range.name]!, size),
      ),
      scenery,
    );
    mesh.position.z = range.side === 'south' ? middle : -middle;
    return mesh;
  });
  const hills = quarters.map(({ direction: [x, z] }, i) => {
    const height = BUTTRESS_HEIGHT * SCALE;
    const mesh = add(
      new Mesh(hillGeometry(height, 0.36, i * 11 + 5), relief(buttressColor[i]!, height)),
      scenery,
    );
    mesh.position.set(x * BUTTRESS_AT, 0, z * BUTTRESS_AT);
    const banner = add(new Mesh(tree(), relief(['#3c6a34', '#9ccf6a'], 1.1)), mesh);
    banner.scale.setScalar(TREE_HEIGHT * SCALE);
    banner.position.y = height - 0.02;
    return mesh;
  });
  const grove = add(
    new InstancedMesh(tree(), relief(['#2c5230', '#6f9a4a'], 0.09), n(1500)),
    scenery,
  );
  grove.frustumCulled = false;
  scatter(grove, random);

  // Brahmā's city, and the river that falls on it.
  const gold = new MeshStandardMaterial({
    color: '#ffcf70',
    emissive: '#ff9a2e',
    emissiveIntensity: 0.6,
    roughness: 0.4,
    metalness: 0.45,
    flatShading: true,
  });
  const towers = cityPlan(random, ctx.detail);
  const city = add(new InstancedMesh(spire(), gold, towers.length));
  const matrix = new Matrix4();
  towers.forEach(([x, z, h], i) =>
    city.setMatrixAt(
      i,
      matrix.makeScale(0.07 + h * 0.13, h, 0.07 + h * 0.13).setPosition(x, TOP, z),
    ),
  );
  add(new HemisphereLight('#ffd9a0', '#5a2a18', 1.1));
  const key = add(new DirectionalLight('#ffdcae', 2.2));
  key.position.set(8.6, 4, 4.2);

  const pour = (points: Vector3[], width: number, sky: number) => {
    const mesh = add(
      new Mesh(
        new TubeGeometry(new CatmullRomCurve3(points), 60, width, 10),
        shader(
          shaders.fallVertex,
          shaders.fallFragment,
          { uSky: { value: sky } },
          { ...glowing, side: DoubleSide },
        ),
      ),
    );
    mesh.renderOrder = 3;
    return mesh;
  };
  pour([new Vector3(0, TOP + 5.6, 0), new Vector3(0, TOP + 0.55, 0)], 0.085, 1);
  for (const { direction } of quarters) {
    const at = (r: number, y: number) => new Vector3(direction[0] * r, y, direction[1] * r);
    pour(
      [at(0.74, TOP + 0.04), at(1.5, TOP + 0.04), at(1.68, TOP - 0.25), at(1.74, 4), at(1.76, 0)],
      0.042,
      0,
    );
  }

  // Weather and lamps.
  const atmosphere = add(new Group());
  const clouds = add(
    new Mesh(
      cloudGeometry(n(84), random),
      shader(
        shaders.cloudVertex,
        shaders.cloudFragment,
        {},
        { transparent: true, depthWrite: false },
      ),
    ),
    atmosphere,
  );
  clouds.frustumCulled = false;
  clouds.renderOrder = 4;
  const lamps = add(
    new Points(
      lampGeometry(n(420), random),
      shader(
        shaders.lightsVertex,
        shaders.lightsFragment,
        { uRatio: { value: Math.min(2, devicePixelRatio) } },
        glowing,
      ),
    ),
    atmosphere,
  );
  lamps.renderOrder = 2;
  const nimbus = add(
    new Mesh(
      new PlaneGeometry(2, 2),
      shader(shaders.nimbusVertex, shaders.nimbusFragment, { uSize: { value: 5.4 } }, glowing),
    ),
    atmosphere,
  );
  nimbus.position.y = TOP + 0.25;
  nimbus.frustumCulled = false;
  nimbus.renderOrder = -5;

  // The same height with everyday slopes.
  const coneRadius = (coneWidth(ORDINARY_SLOPE) / 2) * SCALE;
  const cone = add(
    new Mesh(
      ordinaryGeometry(coneRadius),
      shader(
        shaders.ordinaryVertex,
        shaders.ordinaryFragment,
        { uShow: uOrdinary },
        { ...glowing, side: DoubleSide },
      ),
    ),
  );
  cone.renderOrder = 5;

  const ruleMaterial = new LineBasicMaterial({ color: '#ffd68a', transparent: true, opacity: 0.5 });
  const rule = add(new LineSegments(heightRule(), ruleMaterial));
  rule.position.x = -2.5;

  const bare = add(new LineSegments(quarterLines(), ruleMaterial.clone()));

  const labels: Label[] = [];
  const label = (text: string, x: number, y: number, z: number, minor = false, visible = true) => {
    const anchor = add(new Object3D());
    anchor.position.set(x, y, z);
    const entry: Label = { text, anchor, minor, visible };
    labels.push(entry);
    return entry;
  };
  label('Summit, 32,000 wide', 3.4, TOP - 0.1, 0);
  label('84,000 above ground', -4.3, TOP * 0.62, 0);
  const below = label('16,000 below', -3.8, ROOT / 2, 0, false, false);
  const rootLabel = label('Root, 16,000 across', 0, ROOT - 0.3, 0.8, false, false);
  const coneLabel = label(
    'Ordinary slopes, about 291,000 across',
    coneRadius * 0.62,
    TOP * 0.42,
    0,
    false,
    false,
  );
  const hillLabels = quarters.map(({ mountain, direction: [x, z] }) =>
    label(mountain, x * (BUTTRESS_AT + 0.75), 1.22, z * BUTTRESS_AT, true),
  );
  const sea = label('Salt ocean', 4.9, 0.05, 5.2, true);

  // Things to point at.
  const hidden = new MeshBasicMaterial({ visible: false });
  const body = add(
    new Mesh(
      new CylinderGeometry(
        (widthAt(ABOVE) / 2) * SCALE,
        (widthAt(-BELOW) / 2) * SCALE,
        TOP - ROOT,
        24,
      ),
      hidden,
    ),
  );
  body.position.y = (TOP + ROOT) / 2;
  const cityTarget = add(new Mesh(new ConeGeometry(0.75, 0.6, 16), hidden));
  cityTarget.position.y = TOP + 0.3;
  const water = add(new Mesh(new RingGeometry(SHORE, SEA * 0.8, 48).rotateX(-Math.PI / 2), hidden));
  const pickables: Pickable[] = [
    {
      object: body,
      name: 'Meru',
      detail: `100,000 yojanas from root to summit. ${GROUND_WIDTH.toLocaleString('en')} wide where it leaves the ground, if its sides are straight.`,
    },
    {
      object: cityTarget,
      name: 'Brahmā’s city',
      detail:
        '14,000 yojanas in extent, with the cities of eight guardians around it. The towers are our choice.',
    },
    ...hills.map((object, i) => {
      const { mountain, side, tree: name } = quarters[i]!;
      return {
        object,
        name: mountain,
        detail: `Props up Meru from the ${side}. 10,000 yojanas high, with a ${name} tree on it, 1,100 yojanas in extent.`,
      };
    }),
    ...rangeMeshes.map((object, i) => ({
      object,
      name: ranges[i]!.name,
      detail: `A range ${ranges[i]!.side} of Meru, 2,000 yojanas high and 2,000 wide.`,
    })),
    {
      object: water,
      name: 'Salt ocean',
      detail: '100,000 yojanas wide, the same as the continent it surrounds.',
    },
  ];

  function showOpening() {
    uOpen.value = opening.value * WEDGE;
    for (const wall of walls) wall.visible = opening.value > 0.003;
    hillLabels[1]!.visible = opening.value < 0.05;
    below.visible = rootLabel.visible = opening.value > 0.6;
    sea.visible = opening.value < 0.05;
  }

  function showComparison() {
    uOrdinary.value = comparing.value;
    cone.visible = comparing.value > 0.001;
    coneLabel.visible = comparing.value > 0.5;
  }

  function showGuesswork() {
    uGhost.value = ghosting.value;
    uShow.value = 1 - ghosting.value;
    atmosphere.visible = city.visible = ghosting.value < 0.999;
    scenery.visible = ghosting.value < 0.5;
    bare.visible = !scenery.visible;
    ruleMaterial.opacity = 0.5 + 0.5 * ghosting.value;
    gold.wireframe = ghosting.value > 0.5;
  }

  const frameUp = () => ctx.flyTo(shots[ordinary ? 'ordinary' : open ? 'open' : 'plain'], 3);

  showOpening();
  showComparison();
  showGuesswork();

  return {
    root,
    labels,
    pickables,
    set(id, value) {
      if (id === 'ground' && value !== open) {
        open = Boolean(value);
        opening.aim(open ? 1 : 0, ctx.reducedMotion);
        showOpening();
        frameUp();
      }
      if (id === 'ordinary' && value !== ordinary) {
        ordinary = Boolean(value);
        comparing.aim(ordinary ? 1 : 0, ctx.reducedMotion);
        showComparison();
        frameUp();
      }
    },
    hideGuesswork(hidden) {
      ghosting.aim(hidden ? 1 : 0, ctx.reducedMotion);
      showGuesswork();
    },
    readout() {
      const size = open
        ? 'The ground is cut away to show the buried root, 16,000 yojanas deep and 16,000 wide at its end.'
        : 'Meru rises 84,000 yojanas and widens to 32,000 at the summit. Another 16,000 are under the ground.';
      return ordinary
        ? `${size} The blue contours are a mountain just as tall with 30-degree slopes. It would cover the whole continent.`
        : size;
    },
    update(dt, elapsed) {
      uTime.value = elapsed;
      if (opening.step(dt)) showOpening();
      if (comparing.step(dt)) showComparison();
      if (ghosting.step(dt)) showGuesswork();
    },
    dispose() {
      city.dispose();
      grove.dispose();
    },
  };
}

/** All the text says of the four mountains is a height and a side, so the bare view is a line each. */
function quarterLines() {
  const tall = BUTTRESS_HEIGHT * SCALE;
  const points = quarters.flatMap(({ direction: [x, z] }) => {
    const [px, pz] = [x * BUTTRESS_AT, z * BUTTRESS_AT];
    return [px, 0, pz, px, tall, pz, px - 0.12, tall, pz, px + 0.12, tall, pz];
  });
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(points), 3));
  return geometry;
}

/** Trees over the land, clear of the ranges and of Meru's foot. */
function scatter(mesh: InstancedMesh, random: () => number) {
  const matrix = new Matrix4();
  const turn = new Quaternion();
  const up = new Vector3(0, 1, 0);
  const place = new Vector3();
  const size = new Vector3();
  let placed = 0;
  while (placed < mesh.count) {
    const r = 1.15 + (SHORE - 1.3) * Math.sqrt(random());
    const a = random() * Math.PI * 2;
    const [x, z] = [Math.cos(a) * r, Math.sin(a) * r];
    const across = Math.abs(z);
    if (ranges.some(({ near, far }) => across > near * SCALE - 0.03 && across < far * SCALE + 0.03))
      continue;
    if (Math.min(Math.abs(x), across) < 0.22) continue;
    if (noise(x * 1.7, z * 1.7, 2) < 0.42) continue;
    turn.setFromAxisAngle(up, random() * 6.28);
    size.setScalar(0.045 + 0.05 * random());
    mesh.setMatrixAt(placed++, matrix.compose(place.set(x, 0, z), turn, size));
  }
}

/** Two belts of cloud, one round the foot and a thinner one halfway up. */
function cloudGeometry(count: number, random: () => number) {
  const geometry = new InstancedBufferGeometry();
  const quad = new PlaneGeometry(2, 2);
  geometry.index = quad.index;
  geometry.setAttribute('position', quad.getAttribute('position'));
  const puffs = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) {
    const high = i % 5 === 0;
    const height = high ? 4.3 + random() * 0.7 : 1.35 + random() * random() * 1.3;
    const wall = (widthAt(height / SCALE) / 2) * SCALE;
    puffs.set(
      [
        random() * Math.PI * 2,
        wall + (high ? 0.12 : 0.22) + random() * (high ? 0.7 : 1.7),
        height,
        (high ? 0.26 : 0.36) + 0.3 * random(),
      ],
      i * 4,
    );
  }
  geometry.setAttribute('puff', new InstancedBufferAttribute(puffs, 4));
  return geometry;
}

/** Lamps on the ledges, thicker towards the summit. */
function lampGeometry(count: number, random: () => number) {
  const position = new Float32Array(count * 3);
  const phase = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const angle = random() * Math.PI * 2;
    const height = ABOVE * (0.03 + 0.95 * Math.sqrt(random()));
    const [x, y, z] = surfacePoint(angle, height, reliefAt(angle, height).depth);
    position.set([x * 1.012, y, z * 1.012], i * 3);
    phase[i] = random() ** 3;
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(position, 3));
  geometry.setAttribute('phase', new BufferAttribute(phase, 1));
  return geometry;
}

function ordinaryGeometry(radius: number) {
  const geometry = new CylinderGeometry(0.02, radius, TOP, 160, 48, true).translate(0, TOP / 2, 0);
  const position = geometry.getAttribute('position');
  for (let i = 0; i < position.count; i++) {
    const [x, y, z] = [position.getX(i), position.getY(i), position.getZ(i)];
    const a = Math.atan2(z, x);
    const ridge = noise(Math.cos(a) * 3 + 5, y * 0.35, Math.sin(a) * 3 + 5) - 0.5;
    const spur = noise(Math.cos(a) * 9 + 5, y * 0.6, Math.sin(a) * 9 + 5) - 0.5;
    const k = 1 + (ridge * 0.3 + spur * 0.12) * Math.min(1, (TOP - y) / 2) * Math.min(1, y / 0.8);
    position.setXYZ(i, x * k, y, z * k);
  }
  return geometry;
}
