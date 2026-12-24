/**
 * The four quarters of the Māṇḍūkya Upaniṣad, and the shape the field takes in each.
 */
export type StateId = 'waking' | 'dreaming' | 'sleep' | 'fourth';

export interface Quarter {
  id: StateId;
  /** The part of Om it is matched with. The fourth is matched with none. */
  letter: 'A' | 'U' | 'M' | null;
  /** What the text calls the self in this state. The fourth gets no such title. */
  self: string | null;
  /** Verse on the state, and verse on its part of Om. */
  verses: [state: number, sound: number];
  knows: 'outward' | 'inward' | 'undivided' | null;
}

export const quarters: Quarter[] = [
  { id: 'waking', letter: 'A', self: 'Vaiśvānara', verses: [3, 9], knows: 'outward' },
  { id: 'dreaming', letter: 'U', self: 'Taijasa', verses: [4, 10], knows: 'inward' },
  { id: 'sleep', letter: 'M', self: 'Prājña', verses: [5, 11], knows: 'undivided' },
  { id: 'fourth', letter: null, self: null, verses: [7, 12], knows: null },
];

/** Verses 3 and 4 give the waking and the dreaming self the same two numbers. */
export const LIMBS = 7;
export const MOUTHS = 19;

/**
 * The field is one sheet, bent like a flower. `length` runs along the sheet from centre
 * to edge and `bend` is the angle it turns through on the way: 0 is flat, π is closed.
 */
export interface Form {
  length: number;
  bend: number;
  lift: number;
  /** Rows of petals per second. Positive runs outward from the centre. */
  flow: number;
}

export const forms: Record<StateId, Form> = {
  waking: { length: 5.75, bend: -0.42, lift: 0.35, flow: 0.16 },
  dreaming: { length: 7, bend: 1.42, lift: -1.5, flow: -0.1 },
  sleep: { length: 2.55 * Math.PI, bend: Math.PI, lift: -2.2, flow: 0 },
  fourth: { length: 9, bend: 0, lift: -0.9, flow: 0 },
};

const order: StateId[] = ['waking', 'dreaming', 'sleep', 'fourth'];

export type Weights = [number, number, number, number];

export const weightsFor = (id: StateId): Weights =>
  order.map((other) => (other === id ? 1 : 0)) as Weights;

export function blendForms(weights: Weights, out: Form): Form {
  out.length = out.bend = out.lift = out.flow = 0;
  for (let i = 0; i < order.length; i++) {
    const form = forms[order[i]!];
    const w = weights[i]!;
    out.length += form.length * w;
    out.bend += form.bend * w;
    out.lift += form.lift * w;
    out.flow += form.flow * w;
  }
  return out;
}

/** Radius and height of a point `along` the sheet, 0 at the centre and 1 at the edge. */
export function profile({ length, bend, lift }: Form, along: number): [radius: number, y: number] {
  const arc = length * along;
  if (Math.abs(bend) < 1e-4) return [arc, lift];
  const angle = bend * along;
  return [(length * Math.sin(angle)) / bend, lift + (length * (1 - Math.cos(angle))) / bend];
}
