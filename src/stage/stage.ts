import {
  ACESFilmicToneMapping,
  Group,
  HalfFloatType,
  InstancedMesh,
  PerspectiveCamera,
  Raycaster,
  Scene,
  Vector2,
  Vector3,
  WebGLRenderer,
  WebGLRenderTarget,
} from 'three';
import type { Material, Mesh, Object3D, Vector3Tuple } from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import type { Label, Pickable, Shot, WorldScene } from '../worlds/types';
import { createBackdrop } from './backdrop';
import { createFall } from './fall';
import { clamp, ease, Glide } from './tween';

interface Flight {
  fromPosition: Vector3;
  fromTarget: Vector3;
  toPosition: Vector3;
  toTarget: Vector3;
  t: number;
  seconds: number;
}

/** Owns the renderer, the camera and the frame loop. Knows nothing about any one world. */
export class Stage {
  readonly detail: number;
  onPick: (hit: Pickable | null) => void = () => {};

  private readonly renderer: WebGLRenderer;
  private readonly composer: EffectComposer;
  private readonly bloom: UnrealBloomPass;
  private readonly scene = new Scene();
  private readonly mount = new Group();
  private readonly camera = new PerspectiveCamera(42, 1, 0.05, 2000);
  private readonly orbit: OrbitControls;
  private readonly backdrop: ReturnType<typeof createBackdrop>;
  private readonly exposure = new Glide(0, 0.7);
  private readonly pointer = new Vector2();
  private readonly pressed = new Vector2();
  private readonly raycaster = new Raycaster();
  private readonly projected = new Vector3();
  private labelNodes = new Map<Label, HTMLElement>();
  private world: WorldScene | null = null;
  private flight: Flight | null = null;
  private last = 0;
  private elapsed = 0;
  private ratio: number;
  private slowFrames = 0;
  private hoverPending = false;
  /** Goes up with every call to `show`, so the latest one wins. */
  /** The shot a world will open on, while the last one fades out. */
  private opening: Shot | null = null;
  private turn = 0;
  private inset = { left: 0, bottom: 0, top: 0, words: 0 };
  /** Scene seconds left to draw while resting. Topped up by anything that changes the picture. */
  private awake = 0;
  /** How fast the camera creeps in while nothing else moves it, per second. */
  drift = 0;
  /**
   * Set while a page of words hides the scene. Movements are finished at a lower rate, then
   * nothing is drawn until something changes.
   */
  resting = false;
  private readonly fall = createFall();

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly labelLayer: HTMLElement,
    private readonly reducedMotion: boolean,
  ) {
    const small = Math.min(innerWidth, innerHeight) < 600;
    this.detail = small ? 0.55 : 1;
    this.ratio = Math.min(devicePixelRatio, small ? 1.75 : 2);

    this.renderer = new WebGLRenderer({ canvas, powerPreference: 'high-performance' });
    this.renderer.toneMapping = ACESFilmicToneMapping;
    this.renderer.setPixelRatio(this.ratio);

    this.backdrop = createBackdrop(this.detail);
    this.scene.add(this.backdrop.group, this.mount);

    const target = new WebGLRenderTarget(1, 1, { type: HalfFloatType, samples: small ? 2 : 4 });
    this.composer = new EffectComposer(this.renderer, target);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloom = new UnrealBloomPass(new Vector2(1, 1), 0.55, 0.75, 0.72);
    this.composer.addPass(this.bloom);
    this.composer.addPass(new OutputPass());

    this.orbit = new OrbitControls(this.camera, canvas);
    this.orbit.enableDamping = !reducedMotion;
    this.orbit.dampingFactor = 0.06;
    this.orbit.enablePan = false;
    this.orbit.rotateSpeed = 0.6;
    this.orbit.addEventListener('start', () => (this.flight = null));

    addEventListener('resize', this.resize);
    canvas.addEventListener('pointermove', this.onMove);
    canvas.addEventListener('pointerdown', (e) => this.pressed.set(e.clientX, e.clientY));
    canvas.addEventListener('click', this.onClick);
    canvas.addEventListener('keydown', this.onKey);
    this.resize();
    this.renderer.setAnimationLoop(this.frame);
  }

  /**
   * Screen space covered by text, in pixels. The scene is centred in what's left. Labels keep
   * above `words`, for text that reaches higher than the scene makes room for.
   */
  setInset(left: number, bottom: number, top = 0, words = bottom) {
    this.inset = { left, bottom, top, words };
    this.resize();
  }

  /**
   * Shots are composed for a 1.2:1 frame. Back away far enough that the same
   * picture fits whatever space is actually free.
   */
  private fit(shot: Shot): { position: Vector3; target: Vector3 } {
    const { clientWidth: w, clientHeight: h } = this.canvas.parentElement!;
    const scale = Math.max(
      h / (h - this.inset.bottom - this.inset.top),
      (1.2 * h) / (w - this.inset.left),
      1,
    );
    const target = new Vector3(...shot.target);
    const position = new Vector3(...shot.position).sub(target).multiplyScalar(scale).add(target);
    return { position, target };
  }

  /**
   * Fall through a point of the world on stage and come out in the next one. The old
   * picture grows around that point while the new one opens inside it.
   */
  dive(
    world: WorldScene,
    shot: Shot,
    limits: { min: number; max: number },
    through: Vector3Tuple,
    seconds = 3.6,
  ) {
    if (!this.world || this.reducedMotion) return void this.show(world, shot, limits);
    this.turn++;
    this.opening = null;
    const at = this.projected.set(...through).project(this.camera);
    const from = new Vector2(clamp((at.x + 1) / 2, 0.08, 0.92), clamp((at.y + 1) / 2, 0.08, 0.92));
    this.composer.render();
    this.mountWorld(world, limits);
    const { position: end, target } = this.fit(shot);
    this.camera.position.copy(end).sub(target).multiplyScalar(2.6).add(target);
    this.orbit.target.copy(target);
    // The snapshot is what is on the canvas now, so it must be taken before the next frame.
    const { clientWidth: w, clientHeight: h } = this.canvas.parentElement!;
    const centre = new Vector2(
      0.5 + this.inset.left / 2 / w,
      0.5 + (this.inset.bottom - this.inset.top) / 2 / h,
    );
    this.fall.start(this.renderer, from, centre, seconds);
    this.flyTo(shot, seconds * 1.25);
    this.exposure.aim(1, true);
  }

  private mountWorld(world: WorldScene, limits: { min: number; max: number }) {
    this.clear();
    this.stir();
    this.world = world;
    this.mount.add(world.root);
    this.orbit.minDistance = limits.min;
    this.orbit.maxDistance = limits.max;
    for (const label of world.labels) {
      const node = document.createElement('span');
      node.className = label.minor ? 'label label-minor is-hidden' : 'label is-hidden';
      node.textContent = label.text;
      this.labelLayer.append(node);
      this.labelNodes.set(label, node);
    }
  }

  /** Throw away a world that was loaded ahead of time and never shown. */
  discard(world: WorldScene) {
    if (world === this.world) return;
    world.dispose();
    disposeTree(world.root);
  }

  /** Fade out, swap worlds, fade in from a little further away. */
  async show(world: WorldScene, shot: Shot, limits: { min: number; max: number }) {
    const turn = ++this.turn;
    this.stir();
    this.opening = shot;
    if (this.world) {
      this.exposure.aim(0, this.reducedMotion);
      await this.settled(this.exposure);
      if (turn !== this.turn) {
        // Someone moved on while the lights were down.
        world.dispose();
        disposeTree(world.root);
        return;
      }
    }
    // It may have been changed by flyTo during the fade.
    shot = this.opening;
    this.opening = null;
    this.fall.stop();
    this.mountWorld(world, limits);

    const { position: end, target } = this.fit(shot);
    this.camera.position.copy(end).sub(target).multiplyScalar(1.5).add(target);
    this.orbit.target.copy(target);
    this.flyTo(shot, 3.2);
    this.exposure.aim(1, this.reducedMotion);
  }

  flyTo = (shot: Shot, seconds = 2.4) => {
    this.stir(seconds);
    if (this.opening) {
      this.opening = shot;
      return;
    }
    const { position: toPosition, target: toTarget } = this.fit(shot);
    if (this.reducedMotion) {
      this.camera.position.copy(toPosition);
      this.orbit.target.copy(toTarget);
      this.orbit.update();
      return;
    }
    this.flight = {
      fromPosition: this.camera.position.clone(),
      fromTarget: this.orbit.target.clone(),
      toPosition,
      toTarget,
      t: 0,
      seconds,
    };
  };

  private stir(seconds = 0) {
    this.awake = Math.max(this.awake, seconds + 1.5);
  }

  private clear() {
    if (!this.world) return;
    this.mount.clear();
    this.world.dispose();
    disposeTree(this.world.root);
    this.labelLayer.replaceChildren();
    this.labelNodes.clear();
    this.world = null;
  }

  private settled(glide: Glide) {
    return new Promise<void>((resolve) => {
      const started = performance.now();
      const check = () => {
        // The timeout covers hidden tabs, where frames stop arriving.
        if (!glide.moving || performance.now() - started > 1500) resolve();
        else setTimeout(check, 30);
      };
      check();
    });
  }

  private readonly resize = () => {
    // Resizing wipes the canvas.
    this.stir();
    const { clientWidth: w, clientHeight: h } = this.canvas.parentElement!;
    this.camera.aspect = w / h;
    this.camera.setViewOffset(
      w,
      h,
      -this.inset.left / 2,
      (this.inset.bottom - this.inset.top) / 2,
      w,
      h,
    );
    this.renderer.setPixelRatio(this.ratio);
    this.renderer.setSize(w, h, false);
    this.composer.setPixelRatio(this.ratio);
    this.composer.setSize(w, h);
  };

  private readonly frame = (now: number) => {
    if (this.resting) {
      if (this.awake <= 0) return void (this.last = now);
      if (now - this.last < 45) return;
    }
    const raw = (now - this.last) / 1000;
    const dt = Math.min(0.05, raw);
    this.last = now;
    this.awake -= dt;
    if (!this.resting) this.watchSpeed(raw);
    if (!this.reducedMotion) this.elapsed += dt;

    this.exposure.step(dt);
    this.renderer.toneMappingExposure = this.exposure.value * 1.05;
    this.labelLayer.style.opacity = String(this.exposure.value * this.fall.clear);

    if (this.flight) {
      const f = this.flight;
      f.t = Math.min(1, f.t + dt / f.seconds);
      const k = ease(f.t);
      this.camera.position.lerpVectors(f.fromPosition, f.toPosition, k);
      this.orbit.target.lerpVectors(f.fromTarget, f.toTarget, k);
      if (f.t === 1) this.flight = null;
    } else if (this.drift && !this.reducedMotion) {
      const offset = this.camera.position.sub(this.orbit.target);
      offset.multiplyScalar(1 - this.drift * dt).add(this.orbit.target);
    }
    this.orbit.update();
    this.backdrop.group.position.copy(this.camera.position);
    this.backdrop.update(this.elapsed);
    this.world?.update(dt, this.elapsed);
    if (this.hoverPending) {
      this.hoverPending = false;
      this.canvas.style.cursor = this.pick() ? 'pointer' : 'grab';
    }
    this.composer.render();
    this.fall.render(this.renderer, dt);
    this.placeLabels();
  };

  /** Drop resolution, then bloom, if the device can't keep up. */
  private watchSpeed(seconds: number) {
    if (document.hidden || seconds > 0.5) return;
    this.slowFrames = seconds > 1 / 34 ? this.slowFrames + 1 : Math.max(0, this.slowFrames - 2);
    if (this.slowFrames < 50) return;
    this.slowFrames = 0;
    if (this.ratio > 1) {
      this.ratio = Math.max(1, this.ratio - 0.5);
      this.resize();
    } else {
      this.bloom.enabled = false;
    }
  }

  private placeLabels() {
    const { clientWidth: w, clientHeight: h } = this.canvas;
    const taken: { x: number; y: number; half: number }[] = [];
    // Labels stay clear of the text panel and of the screen's edges.
    const left = this.inset.left;
    const bottom = h - Math.max(56, this.inset.words);
    for (const [label, node] of this.labelNodes) {
      if (node.textContent !== label.text) node.textContent = label.text;
      label.anchor.getWorldPosition(this.projected).project(this.camera);
      const { x, y, z } = this.projected;
      const half = node.offsetWidth / 2 + 6;
      const at = ((x + 1) / 2) * w;
      const px = clamp(at, half, w - half);
      const py = ((1 - y) / 2) * h;
      const inView = z < 1 && Math.abs(x) < 1 && at > left && py > 76 && py < bottom;
      const clash = taken.some(
        (t) => Math.abs(t.y - py) < 20 && Math.abs(t.x - px) < t.half + half,
      );
      const show = label.visible !== false && inView && !clash;
      node.classList.toggle('is-hidden', !show);
      if (!show) continue;
      taken.push({ x: px, y: py, half });
      node.style.transform = `translate(${px.toFixed(1)}px, ${py.toFixed(1)}px) translate(-50%, -50%)`;
    }
  }

  private pick(): Pickable | null {
    if (!this.world) return null;
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const pickables = this.world.pickables.filter((p) => isShown(p.object));
    const hits = this.raycaster.intersectObjects(
      pickables.map((p) => p.object),
      true,
    );
    for (const hit of hits) {
      const found = pickables.find((p) => isWithin(hit.object, p.object));
      if (found) return found;
    }
    return null;
  }

  private readonly onMove = (e: PointerEvent) => {
    this.aimPointer(e);
    this.hoverPending = e.pointerType === 'mouse' && e.buttons === 0;
  };

  private readonly onClick = (e: MouseEvent) => {
    if (this.pressed.distanceTo(new Vector2(e.clientX, e.clientY)) > 6) return;
    this.aimPointer(e);
    this.onPick(this.pick());
  };

  private aimPointer(e: MouseEvent) {
    const box = this.canvas.getBoundingClientRect();
    this.pointer.set(
      ((e.clientX - box.left) / box.width) * 2 - 1,
      1 - ((e.clientY - box.top) / box.height) * 2,
    );
  }

  /** Arrow keys orbit, plus and minus zoom. */
  private readonly onKey = (e: KeyboardEvent) => {
    const turn: Record<string, [number, number, number]> = {
      ArrowLeft: [-0.12, 0, 1],
      ArrowRight: [0.12, 0, 1],
      ArrowUp: [0, -0.08, 1],
      ArrowDown: [0, 0.08, 1],
      '+': [0, 0, 0.88],
      '=': [0, 0, 0.88],
      '-': [0, 0, 1.14],
    };
    const move = turn[e.key];
    if (!move || e.ctrlKey || e.metaKey || e.altKey) return;
    e.preventDefault();
    this.flight = null;
    const offset = this.camera.position.clone().sub(this.orbit.target);
    const radius = Math.min(
      this.orbit.maxDistance,
      Math.max(this.orbit.minDistance, offset.length() * move[2]),
    );
    const theta = Math.atan2(offset.x, offset.z) + move[0];
    const phi = Math.min(3.0, Math.max(0.1, Math.acos(offset.y / offset.length()) + move[1]));
    offset.setFromSphericalCoords(radius, phi, theta);
    this.camera.position.copy(this.orbit.target).add(offset);
  };
}

/** Raycasts hit hidden objects too, so check the whole chain. */
export function isShown(object: Object3D) {
  for (let o: Object3D | null = object; o; o = o.parent) if (!o.visible) return false;
  return true;
}

function isWithin(object: Object3D, ancestor: Object3D) {
  for (let o: Object3D | null = object; o; o = o.parent) if (o === ancestor) return true;
  return false;
}

function disposeTree(root: Object3D) {
  root.traverse((object) => {
    if (object instanceof InstancedMesh) object.dispose();
    const mesh = object as Partial<Mesh>;
    mesh.geometry?.dispose();
    const materials = mesh.material ? [mesh.material].flat() : [];
    for (const material of materials as Material[]) material.dispose();
  });
}
