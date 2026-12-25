import type { Object3D, Vector3Tuple } from 'three';

/**
 * How we know a thing. Everything on screen is one of these three:
 *  - text: a passage says so
 *  - derived: it follows from what a passage says
 *  - choice: we had to pick something to be able to draw it
 */
export type Evidence = 'text' | 'derived' | 'choice';

export interface Source {
  id: string;
  work: string;
  locus: string;
  edition: string;
  url: string;
}

export interface Claim {
  evidence: Evidence;
  text: string;
  /** Source ids. Required for `text`, optional otherwise. */
  sources?: string[];
}

interface ControlBase {
  id: string;
  label: string;
}
export interface ChoiceControl extends ControlBase {
  kind: 'choice';
  options: { value: string; label: string }[];
  initial: string;
}
export interface RangeControl extends ControlBase {
  kind: 'range';
  min: number;
  max: number;
  step: number;
  initial: number;
  format?: (value: number) => string;
}
export interface ToggleControl extends ControlBase {
  kind: 'toggle';
  initial: boolean;
}
export type Control = ChoiceControl | RangeControl | ToggleControl;
export type ControlValue = string | number | boolean;

export interface Shot {
  position: Vector3Tuple;
  target: Vector3Tuple;
}

export interface Label {
  text: string;
  anchor: Object3D;
  /** Hidden labels stay registered, so scenes can switch them on and off. */
  visible?: boolean;
  minor?: boolean;
}

export interface Pickable {
  object: Object3D;
  name: string;
  detail: string;
  /** Tapping it opens this page instead of a note. */
  href?: string;
}

/** What a scene gets from the app. */
export interface SceneContext {
  reducedMotion: boolean;
  /** 1 on desktop, lower on small screens. Scale instance and segment counts by it. */
  detail: number;
  /** Move the camera. Scenes call this when a control changes the scale of things. */
  flyTo(shot: Shot, seconds?: number): void;
}

export interface WorldScene {
  root: Object3D;
  labels: Label[];
  pickables: Pickable[];
  set(id: string, value: ControlValue): void;
  /** Ghost everything that is our choice, and leave what the text states. */
  hideGuesswork(hidden: boolean): void;
  /** One or two plain sentences describing the current state. Also read by screen readers. */
  readout(): string;
  /** Only the net has this: light these entries, the last one brightest. */
  focus?(entries: string[] | null): void;
  update(dt: number, elapsed: number): void;
  dispose(): void;
}

export interface World {
  id: string;
  title: string;
  /** One or two words for the navigation bar. */
  short: string;
  /** Title in Devanagari. */
  native: string;
  question: string;
  intro: string;
  claims: Claim[];
  sources: Source[];
  controls: Control[];
  /** Opening camera, composed for a 1.2:1 frame. The stage adapts it to the space available. */
  shot: Shot;
  minDistance: number;
  maxDistance: number;
  load(ctx: SceneContext): Promise<WorldScene>;
}
