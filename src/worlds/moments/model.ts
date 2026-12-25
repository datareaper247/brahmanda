/** Stories in which time runs at two rates. The numbers, with no Three.js. */
import { blinks, CATURYUGA, DAYS, inWords, KALPA, levelOf, YEAR } from '../time/model';

export { CATURYUGA };

/** Muhūrtas in a year, from the units of Viṣṇu Purāṇa 1.3. */
export const MUHURTAS_IN_YEAR = Number(YEAR / blinks[levelOf('muhurta')]!);

/** Bhāgavata 9.3.32: thrice nine rounds of the four yugas. */
export const REVATI_ROUNDS = 27;
export const REVATI_YEARS = REVATI_ROUNDS * CATURYUGA;
/** Share of one day of Brahmā that went by. */
export const REVATI_SHARE = REVATI_YEARS / KALPA;
/** That share, if his daytime is read as twelve hours of ours. A reading, not a verse. */
export const REVATI_MINUTES = REVATI_SHARE * 12 * 60;

/** Yoga Vāsiṣṭha 3.107.47 and 3.113.28: sixty years inside one muhūrta. */
export const LAVANA_YEARS = 60;
export const LAVANA_MUHURTAS = LAVANA_YEARS * MUHURTAS_IN_YEAR;

/** Yoga Vāsiṣṭha 3.19.28 and 3.20.27. */
export const LILA_DAYS = 8;
/** Yoga Vāsiṣṭha 5.46.4. */
export const GADHI_YEARS = 8;

export type Tally =
  /** The text gives a number, so it can be drawn as that many beads. */
  | { kind: 'counted'; n: number; big: (done: number) => string; small: string }
  /** Time passes and the text gives no number for it. */
  | { kind: 'uncounted'; big: [before: string, after: string]; small: string };

export interface Side {
  name: string;
  tally: Tally;
}

export interface Beat {
  /** Where on the scrubber this begins, 0 to 1. */
  at: number;
  text: string;
  /** How much of each side's span has gone by, 0 to 1. */
  here: number;
  there: number;
}

export interface Story {
  id: string;
  label: string;
  here: Side;
  there: Side;
  beats: Beat[];
}

const n = (x: number) => x.toLocaleString('en');
const plural = (count: number, one: string, many = `${one}s`) =>
  `${n(count)} ${count === 1 ? one : many}`;

export const stories: Story[] = [
  {
    id: 'revati',
    label: 'Revatī waits for a song to end',
    here: {
      name: 'On earth',
      tally: {
        kind: 'counted',
        n: REVATI_ROUNDS,
        big: (done) => (done ? `${inWords(done * CATURYUGA)} years` : 'No time yet'),
        small: 'twenty-seven rounds of four yugas',
      },
    },
    there: {
      name: 'With Brahmā',
      tally: {
        kind: 'uncounted',
        big: ['A song begins', 'One song'],
        small: 'no length is given',
      },
    },
    beats: [
      {
        at: 0,
        here: 0,
        there: 0,
        text: 'King Kakudmī takes his daughter Revatī up to Brahmā, to ask whom she should marry.',
      },
      {
        at: 0.16,
        here: 0.04,
        there: 0.12,
        text: 'Gandharvas are singing before Brahmā. The king finds no moment to speak, so he waits.',
      },
      {
        at: 0.55,
        here: 0.7,
        there: 0.85,
        text: 'The song ends. He bows and asks. Brahmā laughs: the men he had in mind are gone, and their sons and grandsons with them.',
      },
      {
        at: 0.72,
        here: 1,
        there: 1,
        text: 'Twenty-seven rounds of the four yugas have passed on earth. Not even the families’ names are heard.',
      },
      {
        at: 0.88,
        here: 1,
        there: 1,
        text: 'He comes down to find people grown smaller, and gives Revatī to Balarāma, who draws her down to his height with his plough.',
      },
    ],
  },
  {
    id: 'calves',
    label: 'Brahmā hides the calves',
    here: {
      name: 'In Vṛndāvana',
      tally: {
        kind: 'counted',
        n: 12,
        big: (done) => (done === 12 ? 'One year' : done ? plural(done, 'month') : 'That noon'),
        small: 'by human reckoning',
      },
    },
    there: {
      name: 'For Brahmā',
      tally: {
        kind: 'counted',
        n: 1,
        big: () => 'A truṭi',
        small: 'one instant of his own',
      },
    },
    beats: [
      {
        at: 0,
        here: 0,
        there: 0,
        text: 'To test the child who is feeding with his friends, Brahmā carries off the calves and the boys.',
      },
      {
        at: 0.18,
        here: 0.1,
        there: 0.3,
        text: 'Kṛṣṇa becomes every one of them, each calf and boy with his own stick, horn and voice, and goes home as usual.',
      },
      {
        at: 0.62,
        here: 1,
        there: 1,
        text: 'Brahmā returns after what is a truṭi by his measure. A year has gone by, and Kṛṣṇa is playing as before.',
      },
      {
        at: 0.84,
        here: 1,
        there: 1,
        text: 'The boys who had been hidden come back thinking half a moment has passed. So there are three clocks in this one story.',
      },
    ],
  },
  {
    id: 'mucukunda',
    label: 'Mucukunda’s long sleep',
    here: {
      name: 'The world he left',
      tally: {
        kind: 'uncounted',
        big: ['His own age', 'Kali yuga'],
        small: 'many generations, not numbered',
      },
    },
    there: {
      name: 'Guard, then sleeper',
      tally: {
        kind: 'uncounted',
        big: ['On watch', 'One sleep'],
        small: '“a long time”, never counted',
      },
    },
    beats: [
      {
        at: 0,
        here: 0,
        there: 0,
        text: 'King Mucukunda leaves his kingdom to guard the gods against the demons, and stays a long time.',
      },
      {
        at: 0.28,
        here: 0.35,
        there: 0.3,
        text: 'The gods release him. His sons, queens, ministers and subjects have all been carried away by time.',
      },
      {
        at: 0.46,
        here: 0.55,
        there: 0.45,
        text: 'They offer a boon. He takes sleep, goes into a cave and lies down.',
      },
      {
        at: 0.8,
        here: 1,
        there: 1,
        text: 'A kick wakes him, and his glance burns the one who gave it. He steps out and sees that people, beasts and trees have grown small.',
      },
    ],
  },
  {
    id: 'markandeya',
    label: 'Mārkaṇḍeya on the flood',
    here: {
      name: 'At the hermitage',
      tally: {
        kind: 'uncounted',
        big: ['Evening worship', 'As before'],
        small: 'at his own hermitage',
      },
    },
    there: {
      name: 'On the flood',
      tally: {
        kind: 'uncounted',
        big: ['The waters rise', 'Ages upon ages'],
        small: 'hundreds and thousands of ayutas of ayutas',
      },
    },
    beats: [
      {
        at: 0,
        here: 0,
        there: 0,
        text: 'The sage Mārkaṇḍeya is at his evening worship when the wind rises and the sea covers everything.',
      },
      {
        at: 0.2,
        here: 0,
        there: 0.4,
        text: 'Alone, he drifts for years the verse heaps up past counting: myriads of myriads, by hundreds and thousands.',
      },
      {
        at: 0.5,
        here: 0,
        there: 0.7,
        text: 'On a banyan leaf lies an infant. The child breathes in, and the sage is drawn inside like a mosquito and sees the whole world there.',
      },
      {
        at: 0.72,
        here: 0,
        there: 0.9,
        text: 'In the Mahābhārata he wanders inside the child for many centuries and never finds an edge, until he is breathed out again.',
      },
      {
        at: 0.88,
        here: 1,
        there: 1,
        text: 'The child is gone, and the flood with him. In an instant the sage is in his hermitage, just as before.',
      },
    ],
  },
  {
    id: 'lila',
    label: 'Queen Līlā’s eight days',
    here: {
      name: 'The Brahmin’s house',
      tally: {
        kind: 'counted',
        n: LILA_DAYS,
        big: (done) => (done ? plural(done, 'day') : 'A death'),
        small: 'since the old couple died',
      },
    },
    there: {
      name: 'The palace',
      tally: {
        kind: 'uncounted',
        big: ['A new birth', 'Many years'],
        small: 'of a king’s reign',
      },
    },
    beats: [
      {
        at: 0,
        here: 0,
        there: 0,
        text: 'A Brahmin and his wife die in their hill house. He had longed to be a king.',
      },
      {
        at: 0.2,
        here: 0.3,
        there: 0.25,
        text: 'He is King Padma and she is Queen Līlā. They reign, and the years go by.',
      },
      {
        at: 0.62,
        here: 1,
        there: 1,
        text: 'The goddess of wisdom tells Līlā that she was that wife, and that the pair died only eight days ago, under their own roof.',
      },
      {
        at: 0.82,
        here: 1,
        there: 1,
        text: 'How can that be, Līlā asks, when they have reigned for so many years? There is no fixed length of space or time, the goddess answers.',
      },
    ],
  },
  {
    id: 'lavana',
    label: 'King Lavaṇa and the magician',
    here: {
      name: 'In the court',
      tally: {
        kind: 'counted',
        n: 1,
        big: () => 'A muhūrta',
        small: 'about 48 minutes on the throne',
      },
    },
    there: {
      name: 'In the other life',
      tally: {
        kind: 'counted',
        n: LAVANA_YEARS,
        big: (done) => (done ? plural(done, 'year') : 'He mounts'),
        small: 'as an outcaste, with a family',
      },
    },
    beats: [
      {
        at: 0,
        here: 0,
        there: 0,
        text: 'A magician comes to King Lavaṇa’s court and twirls a staff set with peacock feathers. A horse is led in.',
      },
      {
        at: 0.16,
        here: 0.15,
        there: 0.05,
        text: 'The king sits without moving. To himself he has ridden off into a waste, hungry, and married into a Caṇḍāla family for food.',
      },
      {
        at: 0.55,
        here: 0.6,
        there: 0.6,
        text: 'Sons and daughters are born. Drought comes, and famine.',
      },
      {
        at: 0.82,
        here: 1,
        there: 1,
        text: 'He wakes on his throne. Sixty years, he says, long as ages. A muhūrta, the text says, was made into a row of years.',
      },
    ],
  },
  {
    id: 'gadhi',
    label: 'Gādhi in the pool',
    here: {
      name: 'In the pool',
      tally: {
        kind: 'uncounted',
        big: ['He steps in', 'Still bathing'],
        small: 'no length is given',
      },
    },
    there: {
      name: 'Among the Kīras',
      tally: {
        kind: 'counted',
        n: GADHI_YEARS,
        big: (done) => (done ? plural(done, 'year') : 'A birth'),
        small: 'on the throne, after a youth and more',
      },
    },
    beats: [
      {
        at: 0,
        here: 0,
        there: 0,
        text: 'Viṣṇu promises Gādhi a sight of māyā. Later, reciting as he bathes, the Brahmin forgets his own words.',
      },
      {
        at: 0.22,
        here: 0.3,
        there: 0,
        text: 'He dies, is born among the Caṇḍālas, grows up, marries, and loses his family.',
      },
      {
        at: 0.45,
        here: 0.5,
        there: 0.1,
        text: 'A city of the Kīras makes him king. He rules eight years, until the people learn he was born a Caṇḍāla.',
      },
      {
        at: 0.7,
        here: 1,
        there: 1,
        text: 'He comes to himself standing in the water, at the same bath.',
      },
      {
        at: 0.86,
        here: 1,
        there: 1,
        text: 'Later he travels to that country, and people tell him an outcaste did reign there for eight years.',
      },
    ],
  },
  {
    id: 'mountain',
    label: 'The Buddha’s mountain',
    here: {
      name: 'One stroke a century',
      tally: {
        kind: 'uncounted',
        big: ['The first stroke', 'Still stroking'],
        small: 'a fine cloth from Kāsi',
      },
    },
    there: {
      name: 'A single eon',
      tally: {
        kind: 'uncounted',
        big: ['An eon opens', 'Not yet over'],
        small: 'longer than the mountain lasts',
      },
    },
    beats: [
      {
        at: 0,
        here: 0,
        there: 0,
        text: 'A monk asks how long an eon is. Picture a mountain of solid stone, a league long, wide and high.',
      },
      {
        at: 0.25,
        here: 0.25,
        there: 0.25,
        text: 'Once every hundred years someone strokes it with a fine cloth from Kāsi.',
      },
      {
        at: 0.8,
        here: 0.95,
        there: 0.9,
        text: 'The mountain would be worn away before the eon came to an end.',
      },
      {
        at: 0.92,
        here: 1,
        there: 0.95,
        text: 'And we have wandered through many such eons, the Buddha says.',
      },
    ],
  },
];

export const storyOf = (id: string) => stories.find((s) => s.id === id) ?? stories[0]!;

export function beatAt(story: Story, at: number) {
  let beat = story.beats[0]!;
  for (const b of story.beats) if (at >= b.at - 1e-9) beat = b;
  return beat;
}

/** How far each side has run when the scrubber is at `at`, easing between beats. */
export function spent(story: Story, at: number) {
  const t = Math.min(1, Math.max(0, at));
  const { beats } = story;
  let i = 0;
  while (i < beats.length - 1 && beats[i + 1]!.at <= t) i++;
  const a = beats[i]!;
  const b = beats[i + 1];
  if (!b) return { here: a.here, there: a.there };
  const k = (t - a.at) / (b.at - a.at);
  return { here: a.here + (b.here - a.here) * k, there: a.there + (b.there - a.there) * k };
}

/** Whole beads lit on a counted side. */
export const beadsLit = (tally: Tally & { kind: 'counted' }, done: number) =>
  Math.floor(done * tally.n + 1e-9);

/** The large and small line shown under a clock. */
export function reading(tally: Tally, done: number): { big: string; small: string } {
  if (tally.kind === 'counted')
    return { big: tally.big(beadsLit(tally, done)), small: tally.small };
  return { big: tally.big[done > 0.5 ? 1 : 0], small: tally.small };
}

export const DAYS_IN_GADHI_REIGN = GADHI_YEARS * DAYS;
