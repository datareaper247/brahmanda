import type { ControlValue, Shot } from '../worlds/types';

export interface Stop {
  world: string;
  set?: Record<string, ControlValue>;
  shot?: Shot;
  title: string;
  text: string;
  /** Where the words above come from. */
  locus?: string;
}

export const stops: Stop[] = [
  {
    world: 'rings',
    shot: { position: [1.6, 0.95, 4.6], target: [0, 0.45, 0] },
    title: 'Start at the centre',
    text: 'You’re standing on Jambūdvīpa, the rose-apple continent. The golden mountain is Meru. In the Purāṇas, everything on earth is arranged around it.',
    locus: 'Bhāgavata Purāṇa 5.16 and 5.20',
  },
  {
    world: 'rings',
    shot: { position: [0, 7.6, 12.6], target: [0, 0, 0] },
    title: 'Seven lands, seven seas',
    text: 'Past the salt sea is another continent, bent into a ring. Past that, a sea of sugarcane juice. There are six rings of land in all, with liquor, ghee, milk and curds between them and fresh water outside.',
    locus: 'Bhāgavata Purāṇa 5.20',
  },
  {
    world: 'rings',
    set: { scale: 'doubling' },
    shot: { position: [0, 15.4, 11.2], target: [0, 0, 0.9] },
    title: 'Now at full size',
    text: 'Each continent is twice as wide as the one before, and its ocean is as wide as it is. Drawn that way, the whole of our continent, India included, is the speck in the middle.',
    locus: 'Bhāgavata Purāṇa 5.16 and 5.20',
  },
  {
    world: 'meru',
    shot: { position: [3.2, 1.6, 8.2], target: [0, 1.5, 0] },
    title: 'Under the golden mountain',
    text: 'Meru stands 84,000 yojanas high (a yojana is an old measure of distance) and gets wider all the way up. Four lesser mountains prop it at the foot, each with one enormous tree.',
    locus: 'Viṣṇu Purāṇa 2.2.7–18',
  },
  {
    world: 'meru',
    shot: { position: [4.6, 12.4, 8.2], target: [0, 8.6, 0] },
    title: 'A river from the sky',
    text: 'Brahmā’s city is on the summit. The Gaṅgā lands around it, splits in four and runs off to the four quarters of the world.',
    locus: 'Viṣṇu Purāṇa 2.2.30–37',
  },
  {
    world: 'meru',
    set: { ground: true },
    shot: { position: [2.3, 3.4, 18.6], target: [0, 3.4, 0] },
    title: 'And it goes down',
    text: 'Another 16,000 yojanas are buried. The verse compares Meru to the seed-head in the middle of a lotus. The earth is the flower.',
    locus: 'Viṣṇu Purāṇa 2.2.8–10',
  },
  {
    world: 'sky',
    shot: { position: [0, 11.4, 14.1], target: [0, 0.1, 0.35] },
    title: 'The sky, tonight',
    text: 'This is where the Sun and Moon are right now. The Moon’s road is split into 27 stations, the nakṣatras. The inner ring fills as the Moon pulls ahead of the Sun. Every twelve degrees is one tithi, a lunar day.',
    locus: 'Sūrya Siddhānta 2.64–66 and 14.12',
  },
  {
    world: 'mars',
    set: { day: 0, view: 'sun' },
    shot: { position: [0, 7.2, 9.4], target: [0, 0.6, -2.3] },
    title: 'A planet that turns back',
    text: 'In January 2027 Mars stops against the stars, then runs backwards until April. Sanskrit astronomers called this vakra, crooked. The view from outside shows why: Earth is overtaking.',
    locus: 'Sūrya Siddhānta 2.12–13. The Sun-centred view is modern.',
  },
  {
    world: 'mars',
    set: { day: 62, view: 'earth' },
    shot: { position: [0, 18.6, 11.2], target: [0, 0, 0.9] },
    title: 'The same thing from here',
    text: 'Now hold the Earth still. Over fifteen years, this is the path Mars draws around us.',
  },
  {
    world: 'time',
    set: { glide: 0 },
    shot: { position: [0, 6, 8.4], target: [0, 0, 0] },
    title: 'One blink',
    text: 'The Viṣṇu Purāṇa counts time from here. Fifteen blinks, then thirty of those, then thirty of those. Every wheel is a tooth on a larger one.',
    locus: 'Viṣṇu Purāṇa 1.3',
  },
  {
    world: 'time',
    set: { glide: 10 },
    shot: { position: [0, 11.5, 10.5], target: [0, 0, -0.4] },
    title: 'One day',
    text: 'Keep multiplying and you reach a day of Brahmā, 4,320,000,000 years long. When it ends the worlds burn, the sea covers them, and he sleeps.',
    locus: 'Viṣṇu Purāṇa 1.3',
  },
  {
    world: 'altar',
    shot: { position: [-9.4, 2.2, 5.6], target: [1.2, 0.9, 0] },
    title: 'A piece of ground at dusk',
    text: 'Back on earth, someone is laying out a space for a soma sacrifice with a cord and some pegs. The west side is 30 paces, the east side 24, and it’s 36 long.',
    locus: 'Āpastamba Śulbasūtra 5.1',
  },
  {
    world: 'altar',
    set: { turn: 0.42 },
    shot: { position: [-3.6, 6.6, 13.6], target: [1.1, 1.1, 0] },
    title: 'How big is it?',
    text: 'The sides aren’t parallel, so you can’t just multiply. Cut a long triangle off one side and turn it over.',
    locus: 'Āpastamba Śulbasūtra 5.7',
  },
  {
    world: 'altar',
    set: { turn: 1 },
    shot: { position: [-3.6, 6.6, 13.6], target: [1.1, 1.1, 0] },
    title: '972',
    text: 'Lay it against the other side. Now it’s a rectangle, 36 by 27, and you can multiply after all.',
    locus: 'Āpastamba Śulbasūtra 5.7',
  },
  {
    world: 'sound',
    shot: { position: [0, 1.4, 17.2], target: [0, 2.05, 0] },
    title: 'The first instrument',
    text: 'The verses for that sacrifice had to be spoken exactly. So the reciters mapped the mouth, from throat to lips, and the alphabet still follows their map.',
    locus: 'Taittirīya Prātiśākhya 2',
  },
  {
    world: 'reason',
    set: { member: 5, reason: 'smoke' },
    shot: { position: [0, 2.7, 9.6], target: [0.5, 2.8, -1] },
    title: 'Fire on the hill',
    text: 'You see smoke, and you know there is fire, though nobody has seen it. The school of Nyāya asked what makes you so sure, and laid the answer out in five steps.',
    locus: 'Nyāyasūtra 1.1.32–39. The hill is from later handbooks.',
  },
  {
    world: 'samkhya',
    set: { stage: 1 },
    shot: { position: [0, 0.6, 9.5], target: [0, -3.4, 0] },
    title: 'Turn around',
    text: 'So far we’ve looked outward. The Sāṃkhya philosophers asked what a person and a world are made of, and how suffering ends. They start with prakṛti, nature before anything has appeared in it, woven from three strands.',
    locus: 'Sāṃkhyakārikā 3 and 12–16',
  },
  {
    world: 'samkhya',
    set: { stage: 24 },
    shot: { position: [-3, 2, 15.4], target: [0, 0, 0] },
    title: 'Everything opens',
    text: 'Intellect comes first, then the sense of “I”, then the mind, the senses and the elements. Apart from it all is puruṣa, which only watches.',
    locus: 'Sāṃkhyakārikā 19–27',
  },
  {
    world: 'mandukya',
    set: { state: 'waking' },
    shot: { position: [0, 13.6, 10], target: [0, -0.3, 0.6] },
    title: 'One syllable',
    text: 'The Māṇḍūkya Upaniṣad says that Om is everything. The A is waking, when attention points outward.',
    locus: 'Māṇḍūkya Upaniṣad 1, 3 and 9',
  },
  {
    world: 'mandukya',
    set: { state: 'dreaming' },
    shot: { position: [2.8, 7.8, 10.5], target: [0, 0.9, 0] },
    title: 'U, dreaming',
    text: 'Attention turns inward, to things only the dreamer sees.',
    locus: 'Māṇḍūkya Upaniṣad 4 and 10',
  },
  {
    world: 'mandukya',
    set: { state: 'sleep' },
    shot: { position: [0, 2.2, 13], target: [0, 0.9, 0] },
    title: 'M, deep sleep',
    text: 'There’s nothing to want here and nothing to dream.',
    locus: 'Māṇḍūkya Upaniṣad 5 and 11',
  },
  {
    world: 'mandukya',
    set: { state: 'fourth' },
    shot: { position: [0, 1.5, 15], target: [0, 1.7, 0] },
    title: 'And then',
    text: 'The text says there is a fourth. It has no letter. It is peaceful, and it is the Self. There is nothing to draw.',
    locus: 'Māṇḍūkya Upaniṣad 7 and 12',
  },
];
