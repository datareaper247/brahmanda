import {
  AdditiveBlending,
  CanvasTexture,
  CircleGeometry,
  Color,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  Object3D,
  PlaneGeometry,
  RingGeometry,
  ShaderMaterial,
  SphereGeometry,
  SRGBColorSpace,
  Vector3,
} from 'three';
import type { Vector3Tuple } from 'three';
import { clamp, Glide } from '../../stage/tween';
import { enamelRing } from '../shared/enamel';
import type { Pattern, Profile } from '../shared/enamel';
import { strand, uniformsOf } from '../shared/strand';
import type { StrandPoint } from '../shared/strand';
import type { Label, Pickable, SceneContext, WorldScene } from '../types';
import { beadsLit, beatAt, reading, spent, storyOf } from './model';
import type { Side, Story } from './model';
import { paint, paintings } from './paint';
import { dialFragment, faceVertex, paintingFragment } from './shaders';

/** Where the clocks hang: here on the left, there on the right. */
const CENTRE = 2.32;
const HEIGHT = 0.35;
const FACE = 1.5;
const BEADS = 1.76;
const DIAL_Y = HEIGHT;
const MOST_BEADS = 60;

const flat = (r0: number, r1: number, h0: number, h1 = h0): Profile => {
  return (t) => [r0 + (r1 - r0) * t, h0 + (h1 - h0) * t];
};

export async function createMoments(ctx: SceneContext): Promise<WorldScene> {
  // The plaques are drawn with the page's own fonts.
  await Promise.all(
    ['64px "Tiro Devanagari Sanskrit"', '40px Mukta'].map((f) =>
      document.fonts.load(f, 'Muhūrta').catch(() => []),
    ),
  );

  const root = new Group();
  const uTime = { value: 0 };
  const uGhost = { value: 0 };
  const uMix = { value: 0 };
  const lamps = {
    sun: { value: new Vector3(3, 4, 5) },
    moon: { value: new Vector3(-5, 1, 4) },
  };
  const ghosting = new Glide(0, 0.9);
  const pixels = ctx.detail < 1 ? 512 : 768;
  const ornaments: Object3D[] = [];
  const hidden = new MeshBasicMaterial({ visible: false });
  const textures = new Map<string, [CanvasTexture, CanvasTexture]>();

  let story: Story = storyOf('revati');
  let wanted = 0.75;
  let at = wanted;
  let begun = false;

  const labels: Label[] = [];
  const pickables: Pickable[] = [];

  function texturesFor(id: string, side: 'here' | 'there') {
    const key = `${id}-${side}`;
    let pair = textures.get(key);
    if (!pair) {
      const [a, b] = paintings[id]![side];
      pair = [a, b].map((painting) => {
        const texture = new CanvasTexture(paint(painting, pixels));
        texture.colorSpace = SRGBColorSpace;
        texture.anisotropy = 4;
        return texture;
      }) as [CanvasTexture, CanvasTexture];
      textures.set(key, pair);
    }
    return pair;
  }

  function createClock(side: 'here' | 'there') {
    const near = side === 'here';
    const group = new Group();
    group.position.set(near ? -CENTRE : CENTRE, DIAL_Y, 0);
    group.rotation.y = near ? 0.09 : -0.09;
    root.add(group);
    const tint = new Color(near ? '#d9734a' : '#5d8fe0');
    const done = { value: 0 };

    const face = new Mesh(
      new CircleGeometry(FACE, 72),
      new ShaderMaterial({
        vertexShader: faceVertex,
        fragmentShader: paintingFragment,
        transparent: true,
        uniforms: {
          uBefore: { value: null },
          uAfter: { value: null },
          uDone: done,
          uGhost,
          uTime,
          uRadius: { value: FACE },
        },
      }),
    );
    group.add(face);

    const counted = { value: 0 };
    const dial = new Mesh(
      new RingGeometry(BEADS - 0.2, BEADS + 0.2, 160),
      new ShaderMaterial({
        vertexShader: faceVertex,
        fragmentShader: dialFragment,
        transparent: true,
        depthWrite: false,
        uniforms: {
          uDone: done,
          uCounted: counted,
          uGhost,
          uTime,
          uRadius: { value: BEADS },
          uTint: { value: tint },
        },
      }),
    );
    dial.position.z = 0.02;
    group.add(dial);

    // Enamel round the painting and round the dial. enamelRing lies flat, so stand it up.
    const ring = (profile: Profile, pattern: Pattern, cells: number, up: number) => {
      const mesh = enamelRing(profile, profile, {
        pattern,
        cells,
        around: cells * 3,
        up,
        mix: uMix,
        ghost: uGhost,
        time: uTime,
        lamps,
        grounds: near
          ? ['#7a1734', '#a2361d', '#8a4a1c', '#6b1f48', '#a2361d', '#7a2a1c']
          : ['#16418c', '#2c2a72', '#0f6f7a', '#1d3470', '#3d2a7a', '#0f5a6a'],
      });
      mesh.rotation.x = Math.PI / 2;
      group.add(mesh);
      ornaments.push(mesh);
      return mesh;
    };
    ring(flat(FACE - 0.01, FACE + 0.09, 0.04), 'moulding', 64, 2);
    ring(flat(BEADS + 0.2, BEADS + 0.36, 0), 'petals', 60, 1);

    const gold = new MeshBasicMaterial({ color: '#ffffff' });
    const beads = new InstancedMesh(new SphereGeometry(1, 16, 12), gold, MOST_BEADS);
    beads.frustumCulled = false;
    group.add(beads);
    const lit = new Color('#ffc45a');
    const dark = new Color(near ? '#4a2430' : '#1c2c5a');
    const matrix = new Matrix4();
    let shown = -1;

    const plaque = createPlaque(near ? '#f0a06a' : '#8fb8ff');
    plaque.mesh.position.set(0, -BEADS - 1.05, 0.1);
    group.add(plaque.mesh);

    const title = new Object3D();
    title.position.set(0, BEADS + 0.64, 0);
    group.add(title);
    const label: Label = { text: '', anchor: title };
    labels.push(label);

    const target = new Mesh(new CircleGeometry(BEADS + 0.36, 40), hidden);
    group.add(target);
    const pickable: Pickable = { object: target, name: '', detail: '' };
    pickables.push(pickable);

    let tally: Side['tally'];

    function setStory() {
      const data = story[side];
      tally = data.tally;
      const [before, after] = texturesFor(story.id, side);
      face.material.uniforms.uBefore!.value = before;
      face.material.uniforms.uAfter!.value = after;
      label.text = data.name;
      pickable.name = data.name;
      counted.value = tally.kind === 'counted' ? 1 : 0;
      const n = tally.kind === 'counted' ? tally.n : 0;
      beads.count = n;
      const size = n === 1 ? 0.19 : Math.min(0.12, (Math.PI * BEADS * 0.8) / Math.max(1, n));
      for (let i = 0; i < n; i++) {
        const a = (n === 1 ? 0 : (i + 0.5) / n) * Math.PI * 2;
        matrix.makeScale(size, size, size * 0.7);
        matrix.setPosition(Math.sin(a) * BEADS, Math.cos(a) * BEADS, 0.08);
        beads.setMatrixAt(i, matrix);
      }
      beads.instanceMatrix.needsUpdate = true;
      shown = -1;
    }

    function update(progress: number) {
      done.value = progress;
      if (tally.kind === 'counted') {
        const count = beadsLit(tally, progress);
        if (count !== shown) {
          shown = count;
          for (let i = 0; i < tally.n; i++) beads.setColorAt(i, i < count ? lit : dark);
          if (beads.instanceColor) beads.instanceColor.needsUpdate = true;
        }
      }
      const { big, small } = reading(tally, progress);
      plaque.write(big, small);
      pickable.detail =
        tally.kind === 'counted'
          ? `${big}: ${small}. One bead for each the text counts.`
          : `${big}: ${small}. The ring is unbroken because the text gives no count.`;
    }

    return { setStory, update };
  }

  /** Two lines of lettering under a clock, repainted only when the words change. */
  function createPlaque(accent: string) {
    const canvas = document.createElement('canvas');
    canvas.width = 800;
    canvas.height = 270;
    const pen = canvas.getContext('2d')!;
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = 8;
    const mesh = new Mesh(
      new PlaneGeometry(4.3, (4.3 * canvas.height) / canvas.width),
      new MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false }),
    );
    let written = '';
    const fit = (text: string, size: number, family: string) => {
      pen.font = `${size}px ${family}`;
      const width = pen.measureText(text).width;
      if (width > 780) pen.font = `${(size * 780) / width}px ${family}`;
    };
    /** Break a long line into two near the middle. */
    const split = (text: string) => {
      if (text.length <= 22) return [text];
      const spaces = [...text.matchAll(/ /g)].map((m) => m.index);
      const cut = spaces.sort(
        (a, b) => Math.abs(a - text.length / 2) - Math.abs(b - text.length / 2),
      )[0]!;
      return [text.slice(0, cut), text.slice(cut + 1)];
    };
    function write(big: string, small: string) {
      if (`${big}|${small}` === written) return;
      written = `${big}|${small}`;
      pen.clearRect(0, 0, canvas.width, canvas.height);
      pen.textAlign = 'center';
      pen.textBaseline = 'alphabetic';
      pen.fillStyle = '#d6cdbd';
      fit(big, 94, '"Tiro Devanagari Sanskrit", Georgia, serif');
      pen.fillText(big, 400, 90);
      pen.fillStyle = accent;
      pen.fillRect(350, 116, 100, 4);
      split(small).forEach((line, i) => {
        fit(line, 60, 'Mukta, system-ui, sans-serif');
        pen.fillText(line, 400, 184 + i * 66);
      });
      texture.needsUpdate = true;
    }
    return { mesh, write };
  }

  const clocks = [createClock('here'), createClock('there')] as const;

  // The one who crosses over: a light travelling along an arc from here to there and back.
  const arc = (t: number): Vector3Tuple => [
    -CENTRE + 2 * CENTRE * t,
    DIAL_Y + BEADS + 1.14 + Math.sin(Math.PI * t) * 0.7,
    0,
  ];
  const path: StrandPoint[] = Array.from({ length: 65 }, (_, i) => ({
    at: arc(i / 64),
    t: i / 64,
    heat: 1 - i / 64,
  }));
  const bridge = strand(path, {
    cool: '#6f9cff',
    warm: '#ff9a5a',
    width: 0.03,
    strength: 0.7,
    ahead: 0.25,
  });
  root.add(bridge);
  const traveller = new Group();
  const core = new Mesh(
    new SphereGeometry(0.1, 20, 14),
    new MeshBasicMaterial({ color: '#fff0c8' }),
  );
  const halo = new Mesh(
    new SphereGeometry(0.24, 20, 14),
    new MeshBasicMaterial({
      color: '#ff9a3a',
      transparent: true,
      opacity: 0.3,
      blending: AdditiveBlending,
      depthWrite: false,
    }),
  );
  traveller.add(core, halo);
  root.add(traveller);
  ornaments.push(bridge, traveller);

  // A thread between the two faces, to read them as one story.
  const tie = strand(
    Array.from({ length: 9 }, (_, i) => ({
      at: [-CENTRE + BEADS + 0.36 + (i / 8) * (2 * (CENTRE - BEADS - 0.36)), DIAL_Y, 0.05],
    })),
    { cool: '#ffcf7a', width: 0.02, strength: 0.8 },
  );
  root.add(tie);
  ornaments.push(tie);

  /** Out in the first fifth, stay, and home again at the end. */
  const journey = (p: number) => clamp(p < 0.5 ? p / 0.2 : (1 - p) / 0.14);

  function draw() {
    const { here, there } = spent(story, at);
    clocks[0].update(here);
    clocks[1].update(there);
    const along = journey(at);
    traveller.position.set(...arc(along));
    uniformsOf(bridge).uUntil.value = along;
  }

  function setStory() {
    for (const clock of clocks) clock.setStory();
    draw();
  }

  function showGuesswork() {
    uGhost.value = ghosting.value;
    for (const piece of ornaments) piece.visible = ghosting.value < 0.5;
  }

  setStory();
  showGuesswork();

  return {
    root,
    labels,
    pickables,
    set(id, value) {
      if (id === 'story') {
        const next = storyOf(String(value));
        if (next === story) return;
        story = next;
        setStory();
      }
      if (id === 'scrub') {
        wanted = clamp(Number(value));
        if (ctx.reducedMotion || !begun) {
          at = wanted;
          draw();
        }
      }
    },
    hideGuesswork(hide) {
      ghosting.aim(hide ? 1 : 0, ctx.reducedMotion);
      showGuesswork();
    },
    readout: () => beatAt(story, wanted).text,
    update(dt, elapsed) {
      begun = true;
      uTime.value = elapsed;
      if (at !== wanted) {
        const gap = wanted - at;
        at = Math.abs(gap) < 0.002 ? wanted : at + gap * Math.min(1, dt * 5);
        draw();
      }
      halo.scale.setScalar(1 + 0.18 * Math.sin(elapsed * 2.4));
      if (ghosting.step(dt)) showGuesswork();
    },
    dispose() {
      for (const pair of textures.values()) for (const texture of pair) texture.dispose();
      // Materials' maps aren't freed with them.
      root.traverse((o) => {
        const mesh = o as Mesh<PlaneGeometry, MeshBasicMaterial>;
        mesh.material?.map?.dispose();
      });
      hidden.dispose();
    },
  };
}
