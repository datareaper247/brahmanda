import type { World } from '../types';
import { stageName } from './model';

const BS = {
  work: 'Varāhamihira, Bṛhat Saṃhitā',
  edition: 'N. Chidambaram Iyer (1884), at Wisdom Library',
};
const wl = 'https://www.wisdomlib.org/hinduism/book/brihat-samhita/d/';

export const temple: World = {
  id: 'temple',
  title: 'A temple from its ground',
  short: 'Temple',
  native: 'प्रासादः',
  question: 'How do you get from a square drawn on the earth to a house for a god?',
  intro:
    'In the sixth century Varāhamihira set down how ground is marked out and how a temple is proportioned. The site is cut into squares, each held by a god, with Brahmā in the middle. Then one measure, the breadth, settles the rest: the height, the sanctum, the door and the image. Grow the temple from the ground, look straight down on its plan, and walk in.',
  sources: [
    { ...BS, id: 'bs-53', locus: '53.2–3, 42–56 (house and site)', url: `${wl}doc229297.html` },
    { ...BS, id: 'bs-56', locus: '56.1–31 (temples)', url: `${wl}doc229301.html` },
    {
      id: 'bs-sa',
      work: 'Bṛhat Saṃhitā, in Sanskrit',
      locus: '55.11 (56.11 in Iyer)',
      edition: 'Sanskrit e-text, Wisdom Library',
      url: 'https://de.wisdomlib.org/hinduism/book/brihat-samhita-sanskrit/d/doc1219838.html',
    },
    {
      id: 'ss',
      work: 'Sūrya Siddhānta',
      locus: '3.1–4',
      edition: 'English translation at Swaveda',
      url: 'https://www.swaveda.com/texts/surya-siddhanta/3/',
    },
    {
      id: 'agni',
      work: 'Agni Purāṇa',
      locus: '42',
      edition: 'Sanskrit with English, Vedapath',
      url: 'https://vedapath.app/en/agni-purana/agneya-vidya/42',
    },
    {
      id: 'wiki',
      work: 'Hindu temple architecture',
      locus: 'on Nāgara and Drāviḍa',
      edition: 'Wikipedia',
      url: 'https://en.wikipedia.org/wiki/Hindu_temple_architecture',
    },
  ],
  claims: [
    {
      evidence: 'text',
      text: 'A being so vast that it hid earth and sky was caught by the gods and laid face down. Each god presides over the part he holds, and the being is called the Vāstu-puruṣa.',
      sources: ['bs-53'],
    },
    {
      evidence: 'text',
      text: 'He lies with his head to the north-east. The gods of the south-west corner, the Pitṛs, hold his feet; Brahmā holds his heart.',
      sources: ['bs-53'],
    },
    {
      evidence: 'text',
      text: 'For a house, ten lines drawn each way make 81 squares. Thirty-two gods have the outer squares and thirteen the inner ones, with Brahmā in the middle nine. Another plan has 64 squares, with Brahmā in the middle four.',
      sources: ['bs-53'],
    },
    {
      evidence: 'text',
      text: 'For a temple the site is always divided into 64 squares. The entrance is in the middle of a wall.',
      sources: ['bs-56'],
    },
    {
      evidence: 'text',
      text: '“The height of the temple shall be twice its breadth and its kaṭi shall be a third of its height.” The sanctum is half as broad as the temple.',
      sources: ['bs-56', 'bs-sa'],
    },
    {
      evidence: 'text',
      text: 'The door is a quarter of the sanctum’s breadth, and twice as high as it is wide. Its frames are a quarter of its height broad and a quarter of its width thick. There may be three, five, seven or nine of them, carved with auspicious birds, trees, pots, couples, leaves and creepers.',
      sources: ['bs-56'],
    },
    {
      evidence: 'text',
      text: 'The image with its pedestal is seven-eighths as high as the door, and the image is double the height of the pedestal.',
      sources: ['bs-56'],
    },
    {
      evidence: 'text',
      text: 'The gods are always at play in places with water and gardens, in tanks shaded by lotus leaves and white with water-lilies.',
      sources: ['bs-56'],
    },
    {
      evidence: 'text',
      text: 'The chapter names twenty kinds of temple, from Meru, with six sides, twelve storeys and a measure of thirty-two cubits, down to small ones of eight cubits.',
      sources: ['bs-56'],
    },
    {
      evidence: 'text',
      text: 'To find the directions: draw a circle on level ground, stand a gnomon at its centre, and mark where the tip of its shadow touches the circle before and after noon.',
      sources: ['ss'],
    },
    {
      evidence: 'derived',
      text: 'With the sanctum half the breadth, a quarter of the breadth is left on every side. On the 64 plan the sanctum is exactly the middle sixteen squares, with Brahmā’s four at its heart.',
      sources: ['bs-56'],
    },
    {
      evidence: 'derived',
      text: 'The height is twice the breadth and the kaṭi a third of the height, so what stands above the kaṭi is twice the kaṭi. The Agni Purāṇa, with a different plan, also says the spire is twice the height of the wall.',
      sources: ['bs-56', 'agni'],
    },
    {
      evidence: 'derived',
      text: 'The northern or Nāgara tower usually curves inward as it rises; the southern or Drāviḍa tower is a shorter, stepped pyramid. These are names for styles of building. Neither shape comes from the verses used here, and real towers vary.',
      sources: ['wiki'],
    },
    {
      evidence: 'choice',
      text: 'All the architecture that the measures don’t fix is ours: mouldings, pillars, niches, windows, both tower shapes, the ceiling and the steps. We stretch or settle both towers to reach twice the breadth. No hall stands before the door, because chapter 56 describes none.',
    },
    {
      evidence: 'choice',
      text: 'We take kaṭi to mean everything below the tower, plinth and wall together, and we let the grid be exactly as broad as the temple. We draw five door frames.',
    },
    {
      evidence: 'choice',
      text: 'The figure of the Vāstu-puruṣa, the painted colours of the squares and the Devanagari spellings of the gods’ names are ours. Putting the shadow method beside the temple is too: it comes from a book of astronomy.',
    },
    {
      evidence: 'choice',
      text: 'We show no god’s form in the sanctum, only a light in a frame. The lamps, tanks, trees, people, dusk and the length of a cubit against a person are ours.',
    },
  ],
  controls: [
    {
      kind: 'range',
      id: 'build',
      label: 'Raise the temple',
      min: 0,
      max: 4,
      step: 0.1,
      initial: 4,
      format: stageName,
    },
    {
      kind: 'choice',
      id: 'view',
      label: 'See it',
      options: [
        { value: 'outside', label: 'Outside' },
        { value: 'above', label: 'Plan' },
        { value: 'within', label: 'Walk in' },
      ],
      initial: 'outside',
    },
    {
      kind: 'choice',
      id: 'grid',
      label: 'Squares on the ground',
      options: [
        { value: '64', label: '64' },
        { value: '81', label: '81' },
      ],
      initial: '64',
    },
    {
      kind: 'choice',
      id: 'tower',
      label: 'Tower',
      options: [
        { value: 'curved', label: 'Curved (north)' },
        { value: 'stepped', label: 'Stepped (south)' },
      ],
      initial: 'curved',
    },
    {
      kind: 'range',
      id: 'width',
      label: 'Breadth',
      min: 8,
      max: 32,
      step: 1,
      initial: 16,
      format: (v) => `${v} cubits`,
    },
  ],
  shot: { position: [23, 9.5, 17], target: [0, 7, 0] },
  minDistance: 1,
  maxDistance: 100,
  load: async (ctx) => (await import('./scene')).createTemple(ctx),
};
