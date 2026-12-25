import realms from '../../atlas/realms.json' with { type: 'json' };
import type { World } from '../types';

export const net: World = {
  id: 'net',
  title: 'Indra’s net',
  short: 'Net',
  native: 'इन्द्रजालम्',
  question: 'If you pull one thread, what else moves?',
  intro:
    'Every jewel is a text, an idea, a person, a school or a practice. Every thread is a stated relation between two of them: one composed the other, comments on it, argues against it. The Buddhist Avataṃsaka tradition tells of a net in Indra’s palace with a jewel at every knot, each reflecting all the rest. That picture gave this one its shape.',
  sources: [
    {
      id: 'sep-huayan',
      work: 'Stanford Encyclopedia of Philosophy',
      locus: 'Huayan Buddhism',
      edition: 'Article on the school that made the image famous',
      url: 'https://plato.stanford.edu/entries/buddhism-huayan/',
    },
  ],
  claims: [
    {
      evidence: 'text',
      text: 'In the Huayan reading of the Avataṃsaka, a net of jewels hangs in Indra’s palace, and each jewel reflects every other.',
      sources: ['sep-huayan'],
    },
    {
      evidence: 'derived',
      text: 'A larger jewel has more threads. That measures this atlas, and says nothing about how much the thing matters.',
    },
    {
      evidence: 'choice',
      text: 'Sorting everything into petals is ours. Most entries could sit in two or three of them.',
    },
    {
      evidence: 'choice',
      text: 'Octahedra are texts, round stones are people and places, and the rest are ideas, schools and practices. Colours and positions carry no meaning beyond the petal.',
    },
  ],
  controls: [
    {
      kind: 'choice',
      id: 'realm',
      label: 'Petal',
      options: [
        { value: 'all', label: 'The whole net' },
        ...realms.map((r) => ({ value: r.id, label: r.name })),
      ],
      initial: 'all',
    },
  ],
  shot: { position: [0, 11.2, 11.4], target: [0, 0, 0.5] },
  minDistance: 1.5,
  maxDistance: 40,
  load: async (ctx) => (await import('./scene')).createNet(ctx),
};
