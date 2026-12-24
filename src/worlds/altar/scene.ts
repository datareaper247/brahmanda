import {
  AdditiveBlending,
  BackSide,
  BufferAttribute,
  BufferGeometry,
  CircleGeometry,
  Color,
  CylinderGeometry,
  DoubleSide,
  ExtrudeGeometry,
  Group,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  MeshBasicMaterial,
  Object3D,
  PlaneGeometry,
  Points,
  Quaternion,
  ShaderMaterial,
  Shape,
  Vector3,
} from 'three';
import type { BufferGeometry as Geometry, IUniform } from 'three';
import { seeded } from '../../stage/random';
import { clamp, ease, Glide, lerp } from '../../stage/tween';
import type { Label, Pickable, SceneContext, WorldScene } from '../types';
import {
  area,
  core,
  EAST,
  ground,
  LENGTH,
  markAt,
  piece,
  PIVOT,
  slack,
  TRAVEL,
  WEST,
} from './model';
import type { Point } from './model';
import * as shaders from './shaders';

/** Scene units to one pada. */
const UNIT = 0.3;
const THICK = 0.13;
const TOP = THICK + 0.02;
const FIRE = new Vector3((LENGTH / 2 + 5.6) * UNIT, 1.15, 0);

const X_AXIS = new Vector3(1, 0, 0);
const Y_AXIS = new Vector3(0, 1, 0);

type Uniforms = Record<string, IUniform>;

const at = ([x, z]: Point, y = 0) => new Vector3(x * UNIT, y, z * UNIT);

/** A flat slab with the given outline, its painted face up, centred on `origin`. */
function slab(outline: Point[], origin: Point = [0, 0]) {
  const shape = new Shape();
  outline.forEach(([x, z], i) => {
    const [u, v] = [(x - origin[0]) * UNIT, -(z - origin[1]) * UNIT];
    if (i === 0) shape.moveTo(u, v);
    else shape.lineTo(u, v);
  });
  return new ExtrudeGeometry(shape, { depth: THICK, bevelEnabled: false })
    .translate(0, 0, -THICK / 2)
    .rotateX(-Math.PI / 2);
}

/** A cord between two points that sags sideways by `bow` when there is slack in it. */
class Cord {
  readonly mesh: Mesh;
  private readonly along: number;
  private readonly around = 7;

  constructor(
    material: ShaderMaterial,
    private readonly radius: number,
    along = 1,
  ) {
    this.along = along;
    const count = (along + 1) * (this.around + 1);
    const geometry = new BufferGeometry();
    for (const name of ['position', 'normal'])
      geometry.setAttribute(name, new BufferAttribute(new Float32Array(count * 3), 3));
    geometry.setAttribute('uv', new BufferAttribute(new Float32Array(count * 2), 2));
    const index: number[] = [];
    for (let i = 0; i < along; i++)
      for (let j = 0; j < this.around; j++) {
        const k = i * (this.around + 1) + j;
        index.push(k, k + 1, k + this.around + 1, k + 1, k + this.around + 2, k + this.around + 1);
      }
    geometry.setIndex(index);
    this.mesh = new Mesh(geometry, material);
    this.mesh.frustumCulled = false;
  }

  stretch(a: Vector3, b: Vector3, bow = 0) {
    const { position, normal, uv } = this.mesh.geometry.attributes as Record<
      string,
      BufferAttribute
    >;
    const [dx, dy, dz] = [b.x - a.x, b.y - a.y, b.z - a.z];
    const length = Math.hypot(dx, dy, dz) || 1;
    const flat = Math.hypot(dx, dz) || 1;
    // Two directions across the cord: one level, one mostly upright.
    const [sx, sz] = [-dz / flat, dx / flat];
    const [ux, uy, uz] = [
      (-dy * dx) / (flat * length),
      flat / length,
      (-dy * dz) / (flat * length),
    ];
    for (let i = 0; i <= this.along; i++) {
      const t = i / this.along;
      const side = bow * Math.sin(t * Math.PI) * (1 + 0.35 * Math.sin(t * 9));
      for (let j = 0; j <= this.around; j++) {
        const turn = (j / this.around) * Math.PI * 2;
        const c = Math.cos(turn);
        const s = Math.sin(turn);
        const nx = sx * c + ux * s;
        const ny = uy * s;
        const nz = sz * c + uz * s;
        const k = i * (this.around + 1) + j;
        normal!.setXYZ(k, nx, ny, nz);
        position!.setXYZ(
          k,
          a.x + dx * t + sx * side + nx * this.radius,
          a.y + dy * t + ny * this.radius,
          a.z + dz * t + sz * side + nz * this.radius,
        );
        uv!.setXY(k, (t * length) / 10, j / this.around);
      }
    }
    for (const attribute of [position!, normal!, uv!]) attribute.needsUpdate = true;
  }
}

/** Height, crossing and rotation of the piece at `t`, from its cut place to its new one. */
function flight(t: number) {
  const rise = ease(clamp(t / 0.3));
  const fall = ease(clamp((t - 0.72) / 0.28));
  const cross = ease(clamp((t - 0.14) / 0.72));
  return { lift: (rise - fall) * 2.1, cross };
}

export function createAltar(ctx: SceneContext): WorldScene {
  const root = new Group();
  const random = seeded(972);
  const n = (count: number) => Math.round(count * ctx.detail);

  const uTime = { value: 0 };
  const uGhost = { value: 0 };
  const uShow = { value: 1 };
  const uFlicker = { value: 1 };
  const uFire = { value: FIRE };
  const ghosting = new Glide(0, 0.9);
  const stretching = new Glide(0, 2.4);
  let wanted = 0;
  let turn = 0;
  let cordShown = false;

  const add = <T extends Object3D>(object: T, parent: Object3D = root) => {
    parent.add(object);
    return object;
  };
  const shader = (
    vertexShader: string,
    fragmentShader: string,
    uniforms: Uniforms = {},
    extra: Partial<ShaderMaterial> = {},
  ) =>
    Object.assign(
      new ShaderMaterial({
        vertexShader,
        fragmentShader,
        uniforms: { uTime, uGhost, uShow, uFlicker, uFire, ...uniforms },
      }),
      extra,
    );
  const glowing = { transparent: true, depthWrite: false, blending: AdditiveBlending };

  // The ground itself: what stays, and the piece that moves.
  const reach = 15;
  const earth = add(
    new Mesh(
      new CircleGeometry(reach, 72).rotateX(-Math.PI / 2),
      shader(
        shaders.earthVertex,
        shaders.earthFragment,
        { uReach: { value: reach } },
        {
          transparent: true,
        },
      ),
    ),
  );
  earth.renderOrder = -1;

  const dusk = add(
    new Mesh(
      new CylinderGeometry(60, 60, 40, 128, 1, true).translate(0, 18, 0),
      shader(
        shaders.duskVertex,
        shaders.duskFragment,
        {},
        {
          transparent: true,
          depthWrite: false,
          side: BackSide,
        },
      ),
    ),
  );
  dusk.renderOrder = -3;
  const plain = add(
    new Mesh(
      new CircleGeometry(60, 64).rotateX(-Math.PI / 2).translate(0, -0.05, 0),
      shader(shaders.duskVertex, shaders.plainFragment, {}, { transparent: true }),
    ),
  );

  plain.renderOrder = -2;

  const uLift = { value: 0 };
  const paint = (tint: string, under: string, lift: IUniform) =>
    shader(shaders.slabVertex, shaders.slabFragment, {
      uTint: { value: new Color(tint) },
      uUnder: { value: new Color(under) },
      uUnitSize: { value: UNIT },
      uLift: lift,
    });
  const field = add(new Mesh(slab(core), paint('#b57a42', '#b57a42', { value: 0 })));
  field.position.y = THICK / 2 + 0.02;
  const shard = add(new Mesh(slab(piece, PIVOT), paint('#c4472c', '#3f9c80', uLift)));

  // Cords and pegs.
  const rope = (tint: string, power = 1) =>
    shader(shaders.cordVertex, shaders.cordFragment, {
      uTint: { value: new Color(tint) },
      uPower: { value: power },
    });
  const boundary = rope('#ffc873', 1.15);
  const cutLine = rope('#ff8a50', 1.25);
  const faint = rope('#b98a5a', 0.45);
  const outline = (
    points: Point[],
    material: ShaderMaterial,
    parent: Object3D,
    y: number,
    origin: Point = [0, 0],
  ) =>
    points.forEach((p, i) => {
      const cord = new Cord(material, 0.036);
      const q = points[(i + 1) % points.length]!;
      const local = ([x, z]: Point): Point => [x - origin[0], z - origin[1]];
      cord.stretch(at(local(p), y), at(local(q), y));
      add(cord.mesh, parent);
    });
  outline(core, boundary, root, TOP + 0.02);
  outline(piece, cutLine, shard, 0, PIVOT);
  outline(ground, faint, root, 0.03);

  const pegShape = new CylinderGeometry(0.05, 0.035, 0.52, 10).translate(0, 0.26, 0);
  const pegs = add(new Group());
  const peg = (p: Point, material = boundary) => {
    const mesh = add(new Mesh(pegShape, material), pegs);
    mesh.position.copy(at(p));
    return mesh;
  };
  ground.forEach((p) => peg(p));

  const blue = rope('#7fd0ff', 1.2);
  const triangle = add(new Group());
  const spine = new Cord(blue, 0.024);
  const short = new Cord(blue, 0.03, 40);
  const long = new Cord(blue, 0.03, 90);
  triangle.add(spine.mesh, short.mesh, long.mesh);
  const [westPeg, eastPeg]: [Point, Point] = [
    [-LENGTH / 2, 0],
    [LENGTH / 2, 0],
  ];
  const cordHeight = TOP + 0.1;
  spine.stretch(at(westPeg, cordHeight), at(eastPeg, cordHeight));
  const spinePegs = [westPeg, eastPeg].map((p) => peg(p, blue));

  // Fire, embers, smoke, lamps and grass.
  const atmosphere = add(new Group());
  const hearth = add(
    new Mesh(
      new CylinderGeometry(0.98, 1.1, 0.34, 4, 1).rotateY(Math.PI / 4),
      paint('#8a4526', '#8a4526', { value: 0 }),
    ),
    atmosphere,
  );
  hearth.position.set(FIRE.x, 0.17, 0);
  const flames = add(
    new Mesh(
      flameGeometry(n(16), random),
      shader(
        shaders.flameVertex,
        shaders.flameFragment,
        {},
        { transparent: true, depthWrite: false, side: DoubleSide },
      ),
    ),
    atmosphere,
  );
  flames.renderOrder = 4;
  const embers = add(
    new Points(
      emberGeometry(n(260), random),
      shader(
        shaders.emberVertex,
        shaders.emberFragment,
        { uRatio: { value: Math.min(2, devicePixelRatio) } },
        glowing,
      ),
    ),
    atmosphere,
  );
  embers.renderOrder = 5;
  const smoke = add(
    new Mesh(
      billows(n(26), random),
      shader(
        shaders.smokeVertex,
        shaders.smokeFragment,
        {},
        {
          transparent: true,
          depthWrite: false,
        },
      ),
    ),
    atmosphere,
  );
  smoke.renderOrder = 3;
  const grass = add(
    new Mesh(
      grassGeometry(n(7000), random),
      shader(shaders.grassVertex, shaders.grassFragment, {}, { side: DoubleSide }),
    ),
    atmosphere,
  );
  for (const mesh of [flames, embers, smoke, grass]) mesh.frustumCulled = false;

  // Labels.
  const labels: Label[] = [];
  const label = (text: string, p: Point, y = 0.5, minor = false, parent: Object3D = root) => {
    const anchor = add(new Object3D(), parent);
    anchor.position.copy(at(p, y));
    const entry: Label = { text, anchor, minor };
    labels.push(entry);
    return entry;
  };
  const total = label('Area 972', [1, -6], 0.4);
  const west = label('West side, 30', [-LENGTH / 2 + 4, -2], 0.3);
  const east = label('East side, 24', [LENGTH / 2 - 3.4, -5], 0.3);
  const south = label('36 long', [2, WEST / 2 + 2.6], 0.1);
  const shardLabel = label('Cut piece, 54', [0, 0], 0.55, false, shard);
  const cordLabels = [
    label('15', [-LENGTH / 2 - 1.6, WEST / 4]),
    label('36', [-6, 1.6]),
    label('39', [1, 5.4]),
  ];

  const hidden = new MeshBasicMaterial({ visible: false });
  const fireTarget = add(new Mesh(new CylinderGeometry(0.9, 1, 3, 8), hidden));
  fireTarget.position.set(FIRE.x, 1.5, 0);
  const pickables: Pickable[] = [
    {
      object: shard,
      name: 'The cut piece',
      detail: 'A triangle 36 long and 3 wide. Its area is 54 wherever it goes.',
    },
    {
      object: field,
      name: 'The altar ground',
      detail: `Each small square is one square unit. This part holds ${area(core)} of them.`,
    },
    {
      object: fireTarget,
      name: 'Fire',
      detail: 'Our choice, for light. The passages used here give the ground, not the fires.',
    },
  ];

  const spin = new Quaternion();
  const roll = new Quaternion();
  function placePiece() {
    const { lift, cross } = flight(turn);
    // Turning over and swinging round together equal one flip about the short axis.
    shard.quaternion
      .copy(spin.setFromAxisAngle(Y_AXIS, Math.PI * cross))
      .multiply(roll.setFromAxisAngle(X_AXIS, Math.PI * cross));
    shard.position.set(
      PIVOT[0] * UNIT,
      THICK / 2 + 0.02 + lift,
      (PIVOT[1] - TRAVEL * cross) * UNIT,
    );
    uLift.value = clamp(lift / 1.2);
    shardLabel.anchor.position.y = cross > 0.5 ? -0.55 : 0.55;
    shardLabel.visible = turn > 0.02;
    west.text = turn >= 1 ? '27' : 'West side, 30';
    east.text = turn >= 1 ? '27' : 'East side, 24';
    south.text = turn >= 1 ? '36' : '36 long';
    total.text = turn >= 1 ? '36 × 27 = 972' : turn > 0.02 ? 'Remainder, 918' : 'Area 972';
    south.anchor.position.z = lerp(WEST / 2 + 2.6, EAST / 2 + 2, turn) * UNIT;
  }

  function showCord() {
    const t = stretching.value;
    const visible = t > 0.001;
    triangle.visible = visible;
    for (const p of spinePegs) p.visible = visible;
    for (const l of cordLabels) l.visible = t > 0.92;
    if (!visible) return;
    const mark = at(markAt(t), cordHeight);
    const [a, b] = slack(t);
    short.stretch(at(westPeg, cordHeight), mark, Math.sqrt(Math.max(0, a)) * -0.16);
    long.stretch(mark, at(eastPeg, cordHeight), Math.sqrt(Math.max(0, b)) * 0.34);
  }

  function showGuesswork() {
    uGhost.value = ghosting.value;
    uShow.value = 1 - ghosting.value;
    atmosphere.visible = earth.visible = dusk.visible = plain.visible = ghosting.value < 0.999;
    grass.visible = hearth.visible = fireTarget.visible = ghosting.value < 0.5;
  }

  placePiece();
  showCord();
  showGuesswork();

  return {
    root,
    labels,
    pickables,
    set(id, value) {
      if (id === 'turn') {
        wanted = clamp(Number(value));
        if (ctx.reducedMotion) {
          turn = wanted;
          placePiece();
        }
      }
      if (id === 'cord' && value !== cordShown) {
        cordShown = Boolean(value);
        stretching.aim(cordShown ? 1 : 0, ctx.reducedMotion);
        showCord();
      }
    },
    hideGuesswork(hidden) {
      ghosting.aim(hidden ? 1 : 0, ctx.reducedMotion);
      showGuesswork();
    },
    readout() {
      const kept = area(core);
      const cut = area(piece);
      const sum =
        wanted === 0
          ? `West 30, east 24, length 36. The area is ${area(ground)} square units.`
          : wanted === 1
            ? `The two parts now make a rectangle, 36 by 27. Its area is ${kept + cut}, the same as before.`
            : `The piece in the air is ${cut}. What is left on the ground is ${kept}. Together they are still ${kept + cut}.`;
      return cordShown
        ? `${sum} The blue cord, pulled tight at its 15 mark, finds the south-west corner. The right angle is at the west peg.`
        : sum;
    },
    update(dt, elapsed) {
      uTime.value = elapsed;
      uFlicker.value =
        1 +
        0.07 * Math.sin(elapsed * 7.3) +
        0.05 * Math.sin(elapsed * 12.7 + 1) +
        0.05 * Math.sin(elapsed * 3.1);
      if (turn !== wanted) {
        const step = dt / 3.6;
        turn += clamp(wanted - turn, -step, step);
        placePiece();
      }
      if (stretching.step(dt)) showCord();
      if (ghosting.step(dt)) showGuesswork();
    },
    dispose() {},
  };
}

function instanced(shape: Geometry, attributes: Record<string, [Float32Array, number]>) {
  const geometry = new InstancedBufferGeometry();
  geometry.index = shape.index;
  for (const name of ['position', 'uv']) geometry.setAttribute(name, shape.getAttribute(name)!);
  for (const [name, [data, size]] of Object.entries(attributes))
    geometry.setAttribute(name, new InstancedBufferAttribute(data, size));
  return geometry;
}

/** A cluster of tongues on the hearth, then a ring of lamps out in the grass. */
function flameGeometry(tongues: number, random: () => number) {
  const lamps = 26;
  const place = new Float32Array((tongues + lamps) * 4);
  const seed = new Float32Array(tongues + lamps);
  for (let i = 0; i < tongues; i++) {
    const r = 0.42 * Math.sqrt(random());
    const a = random() * Math.PI * 2;
    const size = lerp(3.3, 1.3, r / 0.42) * (0.8 + 0.4 * random());
    place.set([FIRE.x + Math.cos(a) * r, 0.24, Math.sin(a) * r, size], i * 4);
    seed[i] = random();
  }
  for (let i = 0; i < lamps; i++) {
    const a = ((i + 0.5 * random()) / lamps) * Math.PI * 2;
    const r = 1 + 0.07 * (random() - 0.5);
    const k = tongues + i;
    place.set([Math.cos(a) * 9.6 * r, 0.05, Math.sin(a) * 7.4 * r, 0.34 + 0.08 * random()], k * 4);
    seed[k] = random();
  }
  return instanced(new PlaneGeometry(1.5, 1), { place: [place, 4], seed: [seed, 1] });
}

function fates(count: number, make: () => number[]) {
  const data = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) data.set(make(), i * 4);
  return data;
}

function emberGeometry(count: number, random: () => number) {
  const fate = fates(count, () => [random(), 0.6 + random(), random() * 6.28, random() ** 2.5]);
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(count * 3), 3));
  geometry.setAttribute('fate', new BufferAttribute(fate, 4));
  return geometry;
}

function billows(count: number, random: () => number) {
  const fate = fates(count, () => [
    random(),
    0.8 + 0.4 * random(),
    random() * 6.28,
    0.7 + 0.5 * random(),
  ]);
  return instanced(new PlaneGeometry(2, 2), { fate: [fate, 4] });
}

/** Rough grass around the swept ground. */
function grassGeometry(count: number, random: () => number) {
  const blades = fates(count, () => {
    for (;;) {
      const [x, z] = [(random() * 2 - 1) * 13, (random() * 2 - 1) * 12];
      const edge = Math.hypot(x / 8.9, z / 6.7);
      if (edge < 1 || Math.hypot(x, z) > 13 || random() > 1.5 / edge ** 2) continue;
      return [x, z, 0.2 + 0.45 * random() ** 2, random()];
    }
  });
  const blade = new PlaneGeometry(1, 1, 1, 3).translate(0, 0.5, 0);
  return instanced(blade, { blade: [blades, 4] });
}
