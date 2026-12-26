import families from '../../traditions/data/families.json' with { type: 'json' };
import type { World } from '../types';
import { FIRST, TODAY, yearName } from './model';

export const grove: World = {
  id: 'grove',
  title: 'The grove',
  short: 'Grove',
  native: 'न्यग्रोधवनम्',
  question: 'What grew here, and what is still growing?',
  intro:
    'A grove of banyans at night, one tree for each family of traditions. Height is time: the ground is about 1500 BCE and the crowns are today. A jewel marks where a tradition first shows in the evidence, and its light climbs from there, up to the leaves if it is living, or to an ember where it fades. The cords between them are ties: a smooth cord for growing out of, dashes for argument, a double line for shared ground, and beads for one reworking another. Tap a jewel to read about a tradition.',
  sources: [
    {
      id: 'chu-6.12',
      work: 'Chāndogya Upaniṣad',
      locus: '6.12.1–3',
      edition: 'Sacred Books of the East, vol. 1',
      url: 'https://sacred-texts.com/hin/sbe01/sbe01130.htm',
    },
    {
      id: 'bhg-15',
      work: 'Bhagavad Gītā',
      locus: '15.1–3',
      edition: 'English translation with notes from Śaṅkara’s commentary, at sacred-texts.com',
      url: 'https://sacred-texts.com/hin/sbg/sbg20.htm',
    },
  ],
  claims: [
    {
      evidence: 'text',
      text: 'The banyan (nyagrodha) is a teacher’s example in the Chāndogya. Uddālaka has his son break open its fruit, then one of the seeds, where he sees nothing. From that fineness, he is told, the great tree stands. The passage is about the self, not about schools or their history.',
      sources: ['chu-6.12'],
    },
    {
      evidence: 'text',
      text: 'The Gītā’s tree is a different fig, the aśvattha, with its root above and its branches below, and it is there to be cut down with the axe of non-attachment. Ours grows the ordinary way up.',
      sources: ['bhg-15'],
    },
    {
      evidence: 'choice',
      text: 'The grove is our picture. No text we know of draws these traditions as trees. Each family has a trunk of its own, so that none is shown as a branch of another: Buddhists and Jains are not limbs of a Hindu tree.',
    },
    {
      evidence: 'choice',
      text: 'The families are our sorting, and many traditions belong to more than one. A coloured ring around a jewel shows another family it also belongs to.',
    },
    {
      evidence: 'choice',
      text: 'Each height is one rough year, chosen from dates that are often disputed by centuries. It marks first evidence, not the beginning a tradition claims for itself. Its own page gives the dates in words.',
    },
    {
      evidence: 'derived',
      text: 'A smaller branch leaves a larger one where a tradition counts itself as part of another. A larger jewel has more ties here. That measures this atlas, not importance.',
    },
    {
      evidence: 'choice',
      text: 'Where a tree stands in the ring, where a branch stands on its tree, and all wood, leaves and fireflies carry no meaning. Older branches stand nearer the trunk only so that the later ones can be seen.',
    },
  ],
  controls: [
    {
      kind: 'choice',
      id: 'family',
      label: 'Tree',
      options: [
        { value: 'all', label: 'The whole grove' },
        ...families.map((f) => ({ value: f.id, label: f.name })),
      ],
      initial: 'all',
    },
    {
      kind: 'choice',
      id: 'ties',
      label: 'Ties',
      options: [
        { value: 'all', label: 'All' },
        { value: 'grew-from', label: 'Grew from' },
        { value: 'argues-with', label: 'Argues with' },
        { value: 'shares', label: 'Shares ground' },
        { value: 'reworks', label: 'Reworks' },
        { value: 'none', label: 'None' },
      ],
      initial: 'all',
    },
    {
      kind: 'range',
      id: 'year',
      label: 'Grown until',
      min: FIRST,
      max: TODAY,
      step: 25,
      initial: TODAY,
      format: yearName,
    },
  ],
  shot: { position: [0, 18.5, 42], target: [0, 7.9, 0] },
  minDistance: 3,
  maxDistance: 140,
  load: async (ctx) => (await import('./scene')).createGrove(ctx),
};
