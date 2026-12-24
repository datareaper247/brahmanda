import type { World } from '../types';

const GRETIL =
  'https://gretil.sub.uni-goettingen.de/gretil/corpustei/transformations/html/sa_viSNupurANa-crit.htm';
const edition = 'GRETIL e-text of the critical edition';

export const meru: World = {
  id: 'meru',
  title: 'The mountain at the centre',
  short: 'Meru',
  native: 'मेरुः',
  question: 'What kind of mountain is twice as wide at the top as at the bottom?',
  intro:
    'Mount Meru stands in the middle of the world. The Viṣṇu Purāṇa calls it golden and gives its measurements in yojanas, an old unit of distance. It rises 84,000 above the ground and goes 16,000 below it. It is 32,000 wide at the summit and 16,000 at the root. The text compares it to the seed-head of a lotus, which also flares towards the top, and calls the earth around it the lotus. Brahmā’s city covers part of the summit. The river Gaṅgā lands there from the sky and divides into four.',
  sources: [
    {
      id: 'vp-size',
      work: 'Viṣṇu Purāṇa',
      locus: '2.2.7–10',
      edition,
      url: GRETIL,
    },
    {
      id: 'vp-land',
      work: 'Viṣṇu Purāṇa',
      locus: '2.2.11–18',
      edition,
      url: GRETIL,
    },
    {
      id: 'vp-city',
      work: 'Viṣṇu Purāṇa',
      locus: '2.2.30–37',
      edition,
      url: GRETIL,
    },
    {
      id: 'vp-jambu',
      work: 'Viṣṇu Purāṇa',
      locus: '2.3.27–28',
      edition,
      url: GRETIL,
    },
    {
      id: 'vp-wilson',
      work: 'Viṣṇu Purāṇa',
      locus: '2.2 (Wilson)',
      edition: 'H. H. Wilson’s English translation, 1840',
      url: 'https://sacred-texts.com/hin/vp/vp059.htm',
    },
  ],
  claims: [
    {
      evidence: 'text',
      text: 'Meru is a mountain of gold. It rises 84,000 yojanas and goes 16,000 into the ground. It is 32,000 wide at the top and 16,000 at the root.',
      sources: ['vp-size', 'vp-wilson'],
    },
    {
      evidence: 'text',
      text: 'It is shaped like the seed-head at the centre of the lotus that is the earth.',
      sources: ['vp-size'],
    },
    {
      evidence: 'text',
      text: 'Four mountains, each 10,000 yojanas high, prop Meru up: Mandara in the east, Gandhamādana in the south, Vipula in the west and Supārśva in the north. On each stands a great tree, 1,100 yojanas in extent, like a banner.',
      sources: ['vp-land', 'vp-wilson'],
    },
    {
      evidence: 'text',
      text: 'Six ranges, 2,000 yojanas high and wide, divide the land to the north and south.',
      sources: ['vp-land'],
    },
    {
      evidence: 'text',
      text: 'Brahmā’s city, 14,000 yojanas in extent, is on the summit. The cities of eight guardians surround it.',
      sources: ['vp-city'],
    },
    {
      evidence: 'text',
      text: 'The Gaṅgā falls from the sky around the city and becomes four rivers: Sītā to the east, Alakanandā to the south, Cakṣus to the west and Bhadrā to the north.',
      sources: ['vp-city'],
    },
    {
      evidence: 'text',
      text: 'The continent of Jambūdvīpa is 100,000 yojanas across. A ring of salt water 100,000 wide surrounds it.',
      sources: ['vp-jambu'],
    },
    {
      evidence: 'derived',
      text: 'If the sides are straight, and the stated base is the buried end, Meru is 18,560 yojanas wide at ground level.',
      sources: ['vp-size'],
    },
    {
      evidence: 'derived',
      text: 'The land adds up. From Meru’s axis south to the shore is 8,000 of mountain, four regions of 9,000 and three ranges of 2,000. That makes 50,000, exactly half of 100,000. It counts Meru at its stated 16,000. With straight sides it would be a little wider at the ground.',
      sources: ['vp-land', 'vp-jambu'],
    },
    {
      evidence: 'choice',
      text: 'The comparison is a cone of the same height with slopes of 30 degrees. We picked the angle. It comes to about 291,000 yojanas wide at the ground, nearly three times the width of the continent.',
    },
    {
      evidence: 'choice',
      text: 'We made Meru round with straight sides. The crags, the light, the clouds, the lamps and all the colours are ours.',
    },
    {
      evidence: 'choice',
      text: 'Everything with a stated size is drawn to one scale. The text gives no width for the four propping mountains, doesn’t say whether the trees’ 1,100 is height or spread, no height for the cities and no width for the rivers, so those are guesses. The ranges are given as 100,000, 90,000 and 80,000 long. That doesn’t fit inside a round continent, so here they stop at the shore.',
    },
  ],
  controls: [
    { kind: 'toggle', id: 'ground', label: 'Open the ground', initial: false },
    {
      kind: 'toggle',
      id: 'ordinary',
      label: 'Compare a mountain with ordinary slopes',
      initial: false,
    },
  ],
  shot: { position: [3, 3.3, 14.8], target: [0, 4.75, 0] },
  minDistance: 2.4,
  maxDistance: 95,
  load: async (ctx) => (await import('./scene')).createMeru(ctx),
};
