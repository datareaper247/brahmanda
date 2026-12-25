export type ReasonId = 'smoke' | 'mist' | 'knowable' | 'fire';
export type PlaceId = 'hill' | 'kitchen' | 'lake' | 'iron';

/** What is so in each place, on the hill as it really is. */
interface Facts {
  fire: boolean;
  smoke: boolean;
  mist: boolean;
}

/** Everything can be known, so that is true of every place alike. */
const knowable = true;

export const places: Record<PlaceId, Facts> = {
  hill: { fire: true, smoke: true, mist: false },
  kitchen: { fire: true, smoke: true, mist: false },
  lake: { fire: false, smoke: false, mist: true },
  iron: { fire: true, smoke: false, mist: false },
};

/** The same hill, when what trails from it is only mist. */
const mistyHill: Facts = { fire: false, smoke: false, mist: true };

/** The five members in the order of Nyāyasūtra 1.1.32. */
export const members = [
  { name: 'Pratijñā', gloss: 'the claim' },
  { name: 'Hetu', gloss: 'the reason' },
  { name: 'Udāharaṇa', gloss: 'the example' },
  { name: 'Upanaya', gloss: 'the application' },
  { name: 'Nigamana', gloss: 'the conclusion' },
] as const;
export const STEPS = members.length;
export const EXAMPLE = 3;
export const APPLICATION = 4;

export interface Reason {
  id: ReasonId;
  /** What is offered as the sign, and what it is meant to show. */
  sign: (place: PlaceId) => boolean;
  shown: (place: PlaceId) => boolean;
  /** Whether the sign really is on the hill. */
  onHill: boolean;
}

export const reasons: Record<ReasonId, Reason> = {
  smoke: {
    id: 'smoke',
    sign: (p) => places[p].smoke,
    shown: (p) => places[p].fire,
    onHill: places.hill.smoke,
  },
  mist: {
    id: 'mist',
    // It is offered as smoke, so the rule it leans on is still the rule about smoke.
    sign: (p) => places[p].smoke,
    shown: (p) => places[p].fire,
    onHill: mistyHill.smoke,
  },
  knowable: {
    id: 'knowable',
    sign: () => knowable,
    shown: (p) => places[p].fire,
    onHill: knowable,
  },
  fire: {
    id: 'fire',
    sign: (p) => places[p].fire,
    shown: (p) => places[p].smoke,
    onHill: places.hill.fire,
  },
};

const familiar: PlaceId[] = ['kitchen', 'lake', 'iron'];

/** Familiar places that have the sign without the thing it is meant to show. */
export const counterexamples = ({ sign, shown }: Reason) =>
  familiar.filter((place) => sign(place) && !shown(place));

/** The member at which an argument gives way, or null if all five stand. */
export function breaksAt(id: ReasonId): number | null {
  const reason = reasons[id];
  if (counterexamples(reason).length) return EXAMPLE;
  return reason.onHill ? null : APPLICATION;
}

export type Standing = 'waiting' | 'holds' | 'broken' | 'idle';

/** How one member stands when `step` of them have been spoken. */
export function standing(id: ReasonId, member: number, step: number): Standing {
  if (member > step) return 'waiting';
  const broken = breaksAt(id);
  if (broken === null || member < broken) return 'holds';
  return member === broken ? 'broken' : 'idle';
}

export const proves = (id: ReasonId, step: number) => step >= STEPS && breaksAt(id) === null;

const spoken: Record<ReasonId, [string, string, string, string, string]> = {
  smoke: [
    'There is fire on the hill. So far this is only a claim.',
    'Because there is smoke.',
    'Wherever there is smoke there is fire, as in a kitchen. On the lake there is no fire, and no smoke either.',
    'And this hill has smoke, as the kitchen has.',
    'Therefore there is fire on the hill. Every thread holds, and what was hidden is known.',
  ],
  mist: [
    'There is fire on the hill. So far this is only a claim.',
    'Because there is smoke. That is what it looks like from here.',
    'Wherever there is smoke there is fire, as in a kitchen. The rule is sound.',
    'But this hill has only mist. The rule about smoke doesn’t reach it, and the thread gives way.',
    'Nothing follows. There may still be a fire, but this argument hasn’t shown one.',
  ],
  knowable: [
    'There is fire on the hill. So far this is only a claim.',
    'Because the hill is a thing that can be known.',
    'The kitchen can be known, and it has fire. The lake can be known too, and it has none. The reason points both ways.',
    'The argument has already broken at the example.',
    'Nothing follows about the hill. The reason is true of everything, so it is a sign of nothing.',
  ],
  fire: [
    'Now turn it round. There is smoke on the hill.',
    'Because there is fire.',
    'A kitchen has fire and smoke. A red-hot ball of iron has fire and no smoke. So fire is no sure sign of smoke.',
    'The argument has already broken at the example.',
    'Nothing follows. The hill does smoke, but only because its fuel is damp.',
  ],
};

export const speech = (id: ReasonId, step: number) => spoken[id][step - 1]!;
