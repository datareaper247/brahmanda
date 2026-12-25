import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  DoubleSide,
  Group,
  IcosahedronGeometry,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  Object3D,
  OctahedronGeometry,
  Quaternion,
  ShaderMaterial,
  SphereGeometry,
  Vector3,
} from 'three';
import type { BufferGeometry as Geometry } from 'three';
import { entries, linksOf, realms, relations } from '../../atlas';
import type { Entry, Kind } from '../../atlas/types';
import { Glide } from '../../stage/tween';
import type { Label, Pickable, SceneContext, Shot, WorldScene } from '../types';
import { arrange, heightAt, petalAngle } from './model';
import {
  clothFragment,
  clothVertex,
  jewelFragment,
  jewelVertex,
  threadFragment,
  threadVertex,
} from './shaders';

const overview: Shot = { position: [0, 11.2, 11.4], target: [0, 0, 0.5] };
const CURVE = 18;

type Cut = 'text' | 'idea' | 'person';
const cutOf: Record<Kind, Cut> = {
  text: 'text',
  idea: 'idea',
  practice: 'idea',
  school: 'idea',
  person: 'person',
  place: 'person',
};

export function createNet(ctx: SceneContext): WorldScene {
  const root = new Group();
  const time = { value: 0 };
  const ghost = { value: 0 };
  const ghosting = new Glide(0, 0.9);
  const colors = realms.map((r) => new Color(r.color));
  const defines = { REALMS: realms.length };
  const index = new Map(entries.map((e, i) => [e.id, i]));
  const realmOf = (e: Entry) => realms.findIndex((r) => r.id === e.realm);
  const ties = relations.map((r) => ({ from: index.get(r.from)!, to: index.get(r.to)! }));
  const degree = entries.map((e) => linksOf(e.id).length);

  const spots = arrange(
    entries.map((e) => ({ id: e.id, realm: realmOf(e) })),
    ties,
    realms.length,
  );
  const at = spots.map(([x, z]) => new Vector3(x, heightAt(x, z) + 0.2, z));

  let realm = -1;
  let path: string[] | null = null;

  const cloth = createCloth(colors, defines, time, ghost);
  root.add(cloth);

  const lights = new Float32Array(entries.length).fill(1);
  const aims = new Float32Array(entries.length).fill(1);
  const jewels = createJewels();
  const threads = createThreads();

  function createJewels() {
    const cuts: Record<Cut, Geometry> = {
      text: new OctahedronGeometry(1, 0),
      idea: new IcosahedronGeometry(1, 0),
      person: new SphereGeometry(0.82, 14, 10),
    };
    const material = new ShaderMaterial({
      vertexShader: jewelVertex,
      fragmentShader: jewelFragment,
      defines,
      uniforms: { uColors: { value: colors }, uTime: time, uGhost: ghost },
    });
    return (Object.keys(cuts) as Cut[]).map((cut) => {
      const members = entries.flatMap((e, i) => (cutOf[e.kind] === cut ? [i] : []));
      const mesh = new InstancedMesh(cuts[cut], material, members.length);
      const light = new InstancedBufferAttribute(new Float32Array(members.length).fill(1), 1);
      mesh.geometry.setAttribute('aLight', light);
      mesh.frustumCulled = false;
      members.forEach((i, k) => {
        const size = sizeOf(i);
        mesh.setMatrixAt(
          k,
          new Matrix4().compose(
            at[i]!,
            new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), i * 1.7),
            new Vector3(size, size * (cut === 'text' ? 1.35 : 1), size),
          ),
        );
        mesh.setColorAt(k, colors[realmOf(entries[i]!)]!);
      });
      root.add(mesh);
      return { mesh, members, light };
    });
  }

  function sizeOf(i: number) {
    return 0.075 + 0.02 * Math.min(8, degree[i]!);
  }

  function createThreads() {
    const points = ties.length * (CURVE + 1) * 2;
    const position = new Float32Array(points * 3);
    const next = new Float32Array(points * 3);
    const data = new Float32Array(points * 3);
    const tint = new Float32Array(points * 3);
    const lit = new Float32Array(points);
    const order: number[] = [];
    const here = new Vector3();
    const ahead = new Vector3();
    ties.forEach(({ from, to }, t) => {
      const a = at[from]!;
      const b = at[to]!;
      const rise = 0.12 + a.distanceTo(b) * 0.2;
      const along = (s: number, out: Vector3) =>
        out.lerpVectors(a, b, s).setY(a.y + (b.y - a.y) * s + Math.sin(Math.PI * s) * rise);
      const color = colors[realmOf(entries[to]!)]!;
      for (let i = 0; i <= CURVE; i++) {
        const s = i / CURVE;
        along(s, here);
        along(s + 0.01, ahead).sub(here);
        for (let side = 0; side < 2; side++) {
          const k = (t * (CURVE + 1) + i) * 2 + side;
          here.toArray(position, k * 3);
          ahead.toArray(next, k * 3);
          data.set([side * 2 - 1, s, (t * 0.618) % 1], k * 3);
          color.toArray(tint, k * 3);
          if (side === 0 && i < CURVE) order.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
        }
      }
    });
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(position, 3));
    geometry.setAttribute('aNext', new BufferAttribute(next, 3));
    geometry.setAttribute('aData', new BufferAttribute(data, 3));
    geometry.setAttribute('aTint', new BufferAttribute(tint, 3));
    const litAttribute = new BufferAttribute(lit, 1);
    geometry.setAttribute('aLit', litAttribute);
    geometry.setIndex(order);
    const mesh = new Mesh(
      geometry,
      new ShaderMaterial({
        vertexShader: threadVertex,
        fragmentShader: threadFragment,
        uniforms: { uTime: time, uGhost: ghost },
        transparent: true,
        depthWrite: false,
        side: DoubleSide,
        blending: AdditiveBlending,
      }),
    );
    mesh.frustumCulled = false;
    root.add(mesh);
    const show = (level: (tie: number) => number) => {
      const each = (CURVE + 1) * 2;
      for (let t = 0; t < ties.length; t++) lit.fill(level(t), t * each, (t + 1) * each);
      litAttribute.needsUpdate = true;
    };
    return { show };
  }

  const petalLabels: Label[] = realms.map((r, i) => {
    const anchor = new Object3D();
    const a = petalAngle(i, realms.length);
    anchor.position.set(Math.cos(a) * 7.1, heightAt(7.1, 0) - 0.1, Math.sin(a) * 7.1);
    root.add(anchor);
    return { text: r.name, anchor };
  });
  const jewelLabels: Label[] = entries.map((e, i) => {
    const anchor = new Object3D();
    anchor.position.copy(at[i]!).y += 0.2 + sizeOf(i);
    root.add(anchor);
    return { text: e.name, anchor, minor: true, visible: false };
  });
  // Labels give way in list order, so the best connected names go first.
  const byDegree = entries.map((_, i) => i).sort((a, b) => degree[b]! - degree[a]!);
  const labels = [...petalLabels, ...byDegree.map((i) => jewelLabels[i]!)];

  const ball = new SphereGeometry(1, 8, 6);
  const unseen = new MeshBasicMaterial({ visible: false });
  const pickables: Pickable[] = entries.map((e, i) => {
    const target = new Mesh(ball, unseen);
    target.position.copy(at[i]!);
    target.scale.setScalar(Math.max(0.2, sizeOf(i) * 1.3));
    root.add(target);
    return { object: target, name: e.name, detail: e.sutra, href: `#/e/${e.id}` };
  });

  function relight() {
    const chosen = path?.map((id) => index.get(id)!).filter((i) => i !== undefined) ?? null;
    const near = new Set(chosen);
    if (chosen?.length === 1)
      for (const { other } of linksOf(entries[chosen[0]!]!.id)) near.add(index.get(other.id)!);
    const current = chosen?.at(-1);
    entries.forEach((e, i) => {
      const inRealm = realm < 0 || realmOf(e) === realm;
      aims[i] = chosen ? (i === current ? 1.7 : near.has(i) ? 1.1 : 0.12) : inRealm ? 1 : 0.15;
      jewelLabels[i]!.visible = chosen
        ? near.has(i)
        : realm >= 0
          ? inRealm
          : byDegree.indexOf(i) < 22;
      jewelLabels[i]!.minor = i !== current;
    });
    petalLabels.forEach((l, i) => (l.visible = chosen ? false : realm < 0 || realm === i));
    const touches = ({ from, to }: (typeof ties)[number]) =>
      realmOf(entries[from]!) === realm || realmOf(entries[to]!) === realm;
    // A crowded petal shares its light out, or its threads burn to white.
    const share = Math.min(0.6, 12 / ties.filter(touches).length);
    threads.show((t) => {
      const { from, to } = ties[t]!;
      if (chosen && chosen.length > 1) return near.has(from) && near.has(to) ? 1 : -1;
      if (chosen) return from === current || to === current ? 1 : -1;
      if (realm < 0) return 0;
      return touches(ties[t]!) ? share : -1;
    });
    const u = cloth.material.uniforms;
    u.uRealm!.value = chosen ? realmOf(entries[current!]!) : realm;
    u.uDim!.value = chosen ? 0.72 : 0.6;
    if (ctx.reducedMotion) settle(1);
  }

  /** Ease every jewel towards the brightness it should have. */
  function settle(rate: number) {
    let moving = false;
    for (let i = 0; i < lights.length; i++) {
      const gap = aims[i]! - lights[i]!;
      if (Math.abs(gap) < 0.002) continue;
      lights[i]! += gap * rate;
      moving = true;
    }
    if (!moving) return;
    for (const { members, light } of jewels) {
      members.forEach((i, k) => light.setX(k, lights[i]!));
      light.needsUpdate = true;
    }
  }

  /** Stand outside the rim and look in, so the net rises behind the one that's lit. */
  function shotOf(i: number): Shot {
    const p = at[i]!;
    const out = new Vector3(p.x, 0, p.z).normalize();
    return {
      position: [p.x + out.x * 5.2, p.y + 5, p.z + out.z * 5.2],
      target: [p.x * 0.8, p.y, p.z * 0.8],
    };
  }

  function shotOfRealm(i: number): Shot {
    const a = petalAngle(i, realms.length);
    const [x, z] = [Math.cos(a), Math.sin(a)];
    return { position: [x * 9.6, 6.2, z * 9.6], target: [x * 3.9, 0, z * 3.9] };
  }

  relight();

  return {
    root,
    labels,
    pickables,
    focus(ids) {
      path = ids;
      relight();
      if (ids) ctx.flyTo(shotOf(index.get(ids.at(-1)!)!), 2.2);
      else ctx.flyTo(realm < 0 ? overview : shotOfRealm(realm));
    },
    set(id, value) {
      if (id !== 'realm') return;
      const next = realms.findIndex((r) => r.id === value);
      if (next === realm) return;
      realm = next;
      relight();
      ctx.flyTo(realm < 0 ? overview : shotOfRealm(realm), 2.4);
    },
    hideGuesswork(hidden) {
      ghosting.aim(hidden ? 1 : 0, ctx.reducedMotion);
      ghost.value = ghosting.value;
    },
    readout() {
      if (realm >= 0) {
        const here = entries.filter((e) => realmOf(e) === realm).length;
        return `${realms[realm]!.about} ${here} jewels hang here.`;
      }
      return `${entries.length} jewels and ${relations.length} threads. Tap a jewel to read about it.`;
    },
    update(dt, elapsed) {
      time.value = elapsed;
      if (ghosting.step(dt)) ghost.value = ghosting.value;
      settle(Math.min(1, dt * 3.5));
    },
    dispose() {},
  };
}

function createCloth(
  colors: Color[],
  defines: { REALMS: number },
  time: { value: number },
  ghost: { value: number },
) {
  const rings = new BufferGeometry();
  const around = 144;
  const steps = 24;
  const position = new Float32Array((around + 1) * (steps + 1) * 3);
  const order: number[] = [];
  for (let j = 0; j <= steps; j++) {
    for (let i = 0; i <= around; i++) {
      const a = (i / around) * Math.PI * 2;
      const r = (j / steps) * 6.75;
      const [x, z] = [Math.cos(a) * r, Math.sin(a) * r];
      const k = j * (around + 1) + i;
      position.set([x, heightAt(x, z), z], k * 3);
      if (j < steps && i < around) {
        const up = k + around + 1;
        order.push(k, up, k + 1, k + 1, up, up + 1);
      }
    }
  }
  rings.setAttribute('position', new BufferAttribute(position, 3));
  rings.setIndex(order);
  return new Mesh(
    rings,
    new ShaderMaterial({
      vertexShader: clothVertex,
      fragmentShader: clothFragment,
      defines,
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
      uniforms: {
        uColors: { value: colors },
        uRealm: { value: -1 },
        uDim: { value: 0.6 },
        uTime: time,
        uGhost: ghost,
      },
    }),
  );
}
