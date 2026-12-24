/**
 * The twenty-five tattvas of the Sāṃkhyakārikā, in the order kārikā 22 unfolds them,
 * and where each one sits in the drawing.
 */
export type Guna = 'sattva' | 'rajas' | 'tamas';
export type Group = 'root' | 'inner' | 'sense' | 'mind' | 'action' | 'subtle' | 'gross' | 'witness';

export interface Tattva {
  /** 1 to 24 for the unfolding. Puruṣa is counted last and unfolds from nothing. */
  order: number;
  id: string;
  name: string;
  /** Short form for a label in the scene. */
  label: string;
  gloss: string;
  group: Group;
  /** What it comes out of. Null for prakṛti and puruṣa, which come out of nothing. */
  parent: string | null;
}

type Row = [id: string, name: string, label: string, gloss: string];

const senses: Row[] = [
  ['ear', 'Ear (śrotra)', 'Ear', 'The capacity to hear. One of the five senses.'],
  ['skin', 'Skin (tvac)', 'Skin', 'The capacity to feel by touch. One of the five senses.'],
  ['eye', 'Eye (cakṣus)', 'Eye', 'The capacity to see. One of the five senses.'],
  ['tongue', 'Tongue (rasana)', 'Tongue', 'The capacity to taste. One of the five senses.'],
  ['nose', 'Nose (ghrāṇa)', 'Nose', 'The capacity to smell. One of the five senses.'],
];

const actions: Row[] = [
  ['voice', 'Voice (vāc)', 'Voice', 'The capacity to speak. One of the five capacities of action.'],
  ['hand', 'Hands (pāṇi)', 'Hands', 'The capacity to grasp. One of the five capacities of action.'],
  ['foot', 'Feet (pāda)', 'Feet', 'The capacity to walk. One of the five capacities of action.'],
  [
    'excretion',
    'Excretion (pāyu)',
    'Excretion',
    'The capacity to expel. One of the five capacities of action.',
  ],
  [
    'generation',
    'Generation (upastha)',
    'Generation',
    'The capacity to procreate. One of the five capacities of action.',
  ],
];

/** Each subtle element, and the gross element Gauḍapāda's commentary derives from it. */
const elements: [subtle: Row, gross: Row][] = [
  [
    ['sound', 'Sound (śabda)', 'Sound', 'Bare sound, before it is any particular noise.'],
    ['ether', 'Ether (ākāśa)', 'Ether', 'The gross element that comes from sound.'],
  ],
  [
    ['touch', 'Touch (sparśa)', 'Touch', 'Bare touch, before it is any particular texture.'],
    ['air', 'Air (vāyu)', 'Air', 'The gross element that comes from touch.'],
  ],
  [
    ['form', 'Form (rūpa)', 'Form', 'Bare visibility, before it is any particular colour.'],
    ['fire', 'Fire (tejas)', 'Fire', 'The gross element that comes from form.'],
  ],
  [
    ['flavour', 'Flavour (rasa)', 'Flavour', 'Bare taste, before it is any particular flavour.'],
    ['water', 'Water (ap)', 'Water', 'The gross element that comes from flavour.'],
  ],
  [
    ['odour', 'Odour (gandha)', 'Odour', 'Bare smell, before it is any particular scent.'],
    ['earth', 'Earth (pṛthivī)', 'Earth', 'The gross element that comes from odour.'],
  ],
];

const mind: Row = [
  'manas',
  'Mind (manas)',
  'Mind',
  'It sorts and deliberates. Kārikā 27 counts it with both the senses and the capacities of action.',
];

const under =
  (group: Group, parent: string) =>
  ([id, name, label, gloss]: Row): Omit<Tattva, 'order'> => ({
    id,
    name,
    label,
    gloss,
    group,
    parent,
  });

const unfolding: Omit<Tattva, 'order'>[] = [
  {
    id: 'prakriti',
    name: 'Prakṛti',
    label: 'Prakṛti',
    gloss: 'Unmanifest nature. The source of everything else here except puruṣa.',
    group: 'root',
    parent: null,
  },
  {
    id: 'buddhi',
    name: 'Buddhi',
    label: 'Buddhi',
    gloss: 'Intellect, the power to decide. Also called mahat, “the great one”.',
    group: 'inner',
    parent: 'prakriti',
  },
  {
    id: 'ahamkara',
    name: 'Ahaṃkāra',
    label: 'Ahaṃkāra',
    gloss: 'The “I”-maker, the sense that this is me and mine.',
    group: 'inner',
    parent: 'buddhi',
  },
  ...senses.map(under('sense', 'ahamkara')),
  under('mind', 'ahamkara')(mind),
  ...actions.map(under('action', 'ahamkara')),
  ...elements.map(([subtle]) => under('subtle', 'ahamkara')(subtle)),
  ...elements.map(([subtle, gross]) => under('gross', subtle[0])(gross)),
];

export const tattvas: Tattva[] = [
  ...unfolding.map((t, i) => ({ ...t, order: i + 1 })),
  {
    order: 25,
    id: 'purusha',
    name: 'Puruṣa',
    label: 'Puruṣa',
    gloss: 'The witness. It produces nothing, comes from nothing, and does nothing.',
    group: 'witness',
    parent: null,
  },
];

export const LAST_STAGE = 24;

export const byId = (id: string) => {
  const found = tattvas.find((t) => t.id === id);
  if (!found) throw new Error(`No tattva called ${id}`);
  return found;
};

/** Kārikā 3 sorts all twenty-five by whether they are produced and whether they produce. */
export function role(t: Tattva): 'source' | 'both' | 'product' | 'neither' {
  const produces = tattvas.some((other) => other.parent === t.id);
  if (t.parent === null) return produces ? 'source' : 'neither';
  return produces ? 'both' : 'product';
}

export interface Petal {
  tattva: Tattva;
  /** Radians from straight up, clockwise. */
  angle: number;
  /** Distance of the petal's base and tip from the centre of the flower. */
  from: number;
  to: number;
  halfWidth: number;
  depth: number;
}

const DEG = Math.PI / 180;
const SUBTLE_TIP = 2.35;

/**
 * The flower. Mind stands upright between the senses and the capacities of action,
 * because it belongs to both. Each gross element starts at the tip of its subtle one.
 */
export function petals(): Petal[] {
  const eleven = tattvas.filter((t) => ['sense', 'mind', 'action'].includes(t.group));
  const subtle = tattvas.filter((t) => t.group === 'subtle');
  const gross = tattvas.filter((t) => t.group === 'gross');
  return [
    ...eleven.map((tattva, i) => ({
      tattva,
      angle: (i - 5) * 20.5 * DEG,
      from: 0,
      to: tattva.group === 'mind' ? 5.75 : 5.35,
      halfWidth: 0.74,
      depth: i % 2 ? -0.62 : -0.5,
    })),
    ...gross.map((tattva, i) => ({
      tattva,
      angle: (i - 2) * 41 * DEG,
      from: SUBTLE_TIP - 0.22,
      to: 4.05,
      halfWidth: 0.6,
      depth: 0.1,
    })),
    ...subtle.map((tattva, i) => ({
      tattva,
      angle: (i - 2) * 41 * DEG,
      from: 0,
      to: SUBTLE_TIP,
      halfWidth: 0.58,
      depth: 0.24,
    })),
  ];
}

/** Heights of the stem's landmarks. */
export const FLOWER_Y = -0.95;
export const BUDDHI_Y = -2.25;
const NECK_Y = -3.25;
const RIM_Y = -4.55;
export const CLOTH_RADIUS = 7;

const smooth = (t: number) => t * t * (3 - 2 * t);

/**
 * Radius and height along the stem. `s` runs 0 to 1 across the cloth of prakṛti,
 * 1 to 2 up to buddhi, and 2 to 3 up to the knot of ahaṃkāra.
 */
export function stem(s: number): [radius: number, y: number] {
  if (s <= 1) {
    const inward = 1 - s;
    return [0.2 + (CLOTH_RADIUS - 0.2) * inward ** 1.7, NECK_Y + (RIM_Y - NECK_Y) * (1 - s ** 2.6)];
  }
  if (s <= 2) return [0.2 + 0.5 * smooth(s - 1), NECK_Y + (BUDDHI_Y - NECK_Y) * (s - 1)];
  return [0.7 - 0.62 * smooth(s - 2), BUDDHI_Y + (FLOWER_Y - BUDDHI_Y) * (s - 2)];
}

/** How many times each strand winds round the stem, and which way. */
export const winding: Record<Guna, number> = { sattva: 0.42, rajas: -0.1, tamas: -0.5 };
