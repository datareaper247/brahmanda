import type { ControlValue, Shot } from '../worlds/types';
import type { Vector3Tuple } from 'three';

export interface Step {
  world: string;
  set?: Record<string, ControlValue>;
  shot: Shot;
  /** On a tall screen, come this much closer: what matters here is narrow. */
  tall?: number;
  /** The point of this scene that we fall into when the next step is another world. */
  through?: Vector3Tuple;
  title: string;
  line: string;
  /** The measure, in the text's own units. */
  measure?: string;
  /** Said when the account changes from the step before. */
  turn?: string;
  passage?: { locus: string; url: string };
}

const ocean: Shot = { position: [0, 3.1, 12], target: [0, 1.75, 0] };
const vedabase = 'https://vedabase.io/en/library';
const vishnu = 'https://sacred-texts.com/hin/vp';
const chandogya = 'https://www.wisdomlib.org/hinduism/book/chandogya-upanishad-english/d';
const svetasvatara = 'https://sacred-texts.com/hin/sbe15/sbe15101.htm';
const apastamba =
  'https://gretil.sub.uni-goettingen.de/gretil/corpustei/transformations/html/sa_ApastambazulbasUtra.htm';

export const steps: Step[] = [
  {
    world: 'ocean',
    set: { out: 3, breath: 1, coverings: '1.2' },
    shot: ocean,
    tall: 0.82,
    title: 'On one breath',
    line: 'Universes come from the pores of Mahā-Viṣṇu, and their Brahmās live only as long as one of his out-breaths.',
    measure: 'One out-breath',
    turn: 'This is the telling of the Gauḍīya Vaiṣṇavas.',
    passage: { locus: 'Brahma Saṃhitā 5.48', url: `${vedabase}/bs/5/48/` },
  },
  {
    world: 'ocean',
    set: { out: 2.62, breath: 1 },
    shot: ocean,
    tall: 0.82,
    title: 'Dust in a window',
    line: 'A Brahmā, seven spans tall inside his own egg, asks what he is beside one through whose pores such eggs drift like motes of dust through a lattice window.',
    measure: 'Seven spans, by his own hand',
    turn: 'Now the Bhāgavata, where Brahmā says it to Kṛṣṇa.',
    passage: { locus: 'Bhāgavata Purāṇa 10.14.11', url: `${vedabase}/sb/10/14/11/` },
  },
  {
    world: 'ocean',
    set: { out: 2 },
    shot: ocean,
    tall: 0.9,
    title: 'One egg',
    line: 'Water lies round the egg, then air, fire, ether, the sense of I, intelligence and the unmanifest, as husk and rind lie round a coconut.',
    measure: 'Each covering tenfold the one it holds',
    turn: 'The account changes: the Viṣṇu Purāṇa, in a chapter that speaks of neither breath nor pores.',
    passage: { locus: 'Viṣṇu Purāṇa 1.2', url: `${vishnu}/vp036.htm` },
  },
  {
    world: 'ocean',
    set: { out: 1 },
    shot: ocean,
    through: [1.5, 3.3, 0],
    tall: 0.82,
    title: 'The lotus',
    line: 'On the flood one sleeper lies on the serpent Ananta. From him a lotus bud rises, shining like the sun over the water.',
    turn: 'The Bhāgavata’s telling of how a world begins.',
    passage: { locus: 'Bhāgavata Purāṇa 3.8.10–14', url: `${vedabase}/sb/3/8/14/` },
  },
  {
    world: 'rings',
    set: { text: 'bhagavata', scale: 'doubling' },
    shot: { position: [0, 14.6, 11], target: [0, 0, 0.5] },
    tall: 0.9,
    title: 'Lands in rings',
    line: 'Our continent is round. A salt sea as broad as the continent circles it, and beyond the sea lies another land, twice as broad.',
    measure: 'Each land twice the last',
    turn: 'Another book of the Bhāgavata, another picture: the earth as rings.',
    passage: { locus: 'Bhāgavata Purāṇa 5.20.2', url: `${vedabase}/sb/5/20/2/` },
  },
  {
    world: 'rings',
    set: { text: 'vishnu', scale: 'even' },
    shot: { position: [0, 6.6, 9.4], target: [0, 0, 0] },
    through: [0, 0.8, 0],
    tall: 0.85,
    title: 'Seven seas',
    line: 'Inward across the seas: fresh water, milk, curds, clarified butter, wine, sugarcane juice and salt, to the continent of the rose-apple.',
    turn: 'The Viṣṇu Purāṇa’s order. The Bhāgavata puts milk and curds the other way round.',
    passage: { locus: 'Viṣṇu Purāṇa 2.2', url: `${vishnu}/vp059.htm` },
  },
  {
    world: 'meru',
    set: { ground: true, ordinary: false },
    shot: { position: [2.2, 3.4, 17], target: [0, 3.6, 0] },
    title: 'The golden mountain',
    line: 'In the middle stands Meru, like the seed-cup of the lotus of the earth, wider at its summit than at its foot.',
    measure: '84,000 yojanas above, 16,000 below',
    passage: { locus: 'Viṣṇu Purāṇa 2.2', url: `${vishnu}/vp059.htm` },
  },
  {
    world: 'meru',
    set: { ground: false },
    shot: { position: [0.6, 3.2, 8.4], target: [0, 0.3, 2.2] },
    through: [0, 0.1, 2.6],
    title: 'One land',
    line: '“The country that lies north of the ocean, and south of the snowy mountains, is called Bhárata.” It is the land of works, from which people win heaven, or freedom.',
    measure: 'Nine thousand leagues, in Wilson’s English',
    passage: { locus: 'Viṣṇu Purāṇa 2.3', url: `${vishnu}/vp060.htm` },
  },
  {
    world: 'altar',
    set: { turn: 0, cord: true },
    shot: { position: [-5.5, 8.5, 12.5], target: [0.4, 0, 0] },
    through: [0.6, 0, 0],
    title: 'A piece of ground',
    line: 'In that land someone stretches a cord and drives pegs, to lay out the ground for a soma sacrifice.',
    measure: 'West 30 paces, long 36, east 24',
    turn: 'No longer a map of worlds: a manual for measuring a sacrificial ground.',
    passage: { locus: 'Āpastamba Śulbasūtra 5.1', url: apastamba },
  },
  {
    world: 'heart',
    set: { moment: 'sit' },
    shot: { position: [0, 2.75, 8.6], target: [0, 2.45, 0] },
    tall: 0.62,
    title: 'One who sits',
    line: 'In a level, clean place, free of pebbles, fire and dust, one holds chest, neck and head upright, and turns the senses and the mind into the heart.',
    turn: 'An Upaniṣad now. It was not written as a sequel to the ritual.',
    passage: { locus: 'Śvetāśvatara Upaniṣad 2.8 and 2.10', url: svetasvatara },
  },
  {
    world: 'heart',
    set: { moment: 'breath' },
    shot: { position: [0.25, 3.4, 5.4], target: [0, 3.05, 0] },
    tall: 0.72,
    title: 'The breath',
    line: 'Stilling every movement, let the breath out gently through the nose, and rein in the mind like a chariot yoked with vicious horses.',
    passage: { locus: 'Śvetāśvatara Upaniṣad 2.9', url: svetasvatara },
  },
  {
    world: 'heart',
    set: { moment: 'lotus' },
    shot: { position: [0, 2.4, 3.1], target: [0, 2.4, 0] },
    tall: 1,
    title: 'The small lotus',
    line: 'In this body, the city of Brahman, is a small lotus, a dwelling, and in it a small space. What is in that space is what to search for.',
    turn: 'The Chāndogya Upaniṣad. It does not speak of posture or breath here.',
    passage: { locus: 'Chāndogya Upaniṣad 8.1.1', url: `${chandogya}/doc239414.html` },
  },
  {
    world: 'heart',
    set: { moment: 'sky' },
    shot: { position: [0, 2.4, 10.4], target: [0, 2.4, 0] },
    through: [0, 2.4, 0],
    tall: 0.9,
    title: 'Heaven and earth',
    line: 'The space within the heart is as large as the space outside. Heaven and earth are both inside it, fire and air, sun and moon, lightning and stars.',
    measure: 'As large as this space',
    passage: { locus: 'Chāndogya Upaniṣad 8.1.3', url: `${chandogya}/doc239416.html` },
  },
  {
    world: 'ocean',
    set: { out: 3, breath: 1, coverings: '1.2' },
    shot: ocean,
    tall: 0.82,
    title: 'And so, outward',
    line: 'Inside the smallest place, the sky again; and we are back among the universes.',
    turn: 'The circle is our drawing. No one text joins these into a single road.',
  },
];
