import type { World } from '../types';

const GRETIL =
  'https://gretil.sub.uni-goettingen.de/gretil/corpustei/transformations/html/sa_ApastambazulbasUtra.htm';
const edition = 'GRETIL e-text, with the commentaries of Kapardin, Karavinda and Sundararāja';

const stage = (t: number) =>
  t <= 0 ? 'Before the cut' : t >= 1 ? 'Laid down' : `${Math.round(t * 100)}% of the way`;

export const altar: World = {
  id: 'altar',
  title: 'Proof by turning a piece over',
  short: 'Altar',
  native: 'महावेदिः',
  question: 'How do you find the area of a lopsided field with a cord and no algebra?',
  intro:
    'The mahāvedi, or great altar ground, is the marked-out space for a soma sacrifice. The Āpastamba Śulbasūtra, a Sanskrit manual on laying out altars with cords and pegs, makes it 30 units wide in the west, 24 in the east and 36 long. It states the area as a thousand less twenty-eight. Then it shows how to check that. Cut a long triangle from the south side, turn it over, and lay it against the north side. The ground becomes a rectangle you can multiply out.',
  sources: [
    { id: 'ap-5.1', work: 'Āpastamba Śulbasūtra', locus: '5.1', edition, url: GRETIL },
    { id: 'ap-5.2', work: 'Āpastamba Śulbasūtra', locus: '5.2', edition, url: GRETIL },
    { id: 'ap-5.7', work: 'Āpastamba Śulbasūtra', locus: '5.7', edition, url: GRETIL },
  ],
  claims: [
    {
      evidence: 'text',
      text: 'The ground for the soma sacrifice is 30 wide on the west, 36 long from west to east, and 24 wide on the east. The unit is a pada (foot) or a prakrama (pace).',
      sources: ['ap-5.1'],
    },
    {
      evidence: 'text',
      text: 'The great altar ground is a thousand square padas less twenty-eight. That is 972.',
      sources: ['ap-5.7'],
    },
    {
      evidence: 'text',
      text: 'Cut from the south-east corner to the twelve mark on the west side. Turn the cut piece over and put it on the north. The result is a rectangle.',
      sources: ['ap-5.7'],
    },
    {
      evidence: 'text',
      text: 'To set the western corners, lengthen a cord of 36 by 18 and mark it at 15. Tie the ends to pegs at the two ends of the centre line, pull the mark out to the south, and drive in a peg. Do the same to the north.',
      sources: ['ap-5.2'],
    },
    {
      evidence: 'derived',
      text: 'The piece is a triangle 36 long and 3 wide, with an area of 54. The remainder is 918. Turned and placed, they make a rectangle 36 by 27, which is 972.',
      sources: ['ap-5.7'],
    },
    {
      evidence: 'derived',
      text: 'The west side is square to the centre line because the two parts of the stretched cord are 15 and 39, and 15² + 36² = 39².',
      sources: ['ap-5.2'],
    },
    {
      evidence: 'choice',
      text: 'The path the piece takes through the air is ours. The text says only to turn it over and place it. It is also a calculation, and nothing says that anyone lifted real ground.',
    },
    {
      evidence: 'choice',
      text: 'The fire, lamps, smoke, grass, night sky and all the colours are ours. So is the place of the fire, just outside the eastern side. The slabs are drawn thick so that you can see the piece turn.',
    },
  ],
  controls: [
    {
      kind: 'range',
      id: 'turn',
      label: 'Cut, turn over, place',
      min: 0,
      max: 1,
      step: 0.01,
      initial: 0,
      format: stage,
    },
    {
      kind: 'toggle',
      id: 'cord',
      label: 'Stretch the cord that finds the corner',
      initial: false,
    },
  ],
  shot: { position: [-2.4, 7.1, 14.8], target: [1.1, 0.7, 0] },
  minDistance: 3,
  maxDistance: 46,
  load: async (ctx) => (await import('./scene')).createAltar(ctx),
};
