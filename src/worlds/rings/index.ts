import type { World } from '../types';

export const rings: World = {
  id: 'rings',
  title: 'Seven continents, seven oceans',
  short: 'Rings',
  native: 'सप्तद्वीपाः',
  question: 'What if the world were a set of rings, each twice as wide as the last?',
  intro:
    'The Purāṇas describe a flat, circular earth. Mount Meru stands at the centre. Around it lie seven ring-shaped continents, and between them oceans of salt water, sugarcane juice, liquor, ghee, milk, curds and fresh water. Two of the texts disagree about the order. Switch between them and watch the fifth and sixth oceans.',
  sources: [
    {
      id: 'bhp-5.20',
      work: 'Bhāgavata Purāṇa',
      locus: '5.20.2–35',
      edition: 'Sanskrit with the Bhaktivedanta Book Trust translation',
      url: 'https://vedabase.io/en/library/sb/5/20/',
    },
    {
      id: 'bhp-5.1',
      work: 'Bhāgavata Purāṇa',
      locus: '5.1.31–33',
      edition: 'Sanskrit with the Bhaktivedanta Book Trust translation',
      url: 'https://vedabase.io/en/library/sb/5/1/',
    },
    {
      id: 'vp-2',
      work: 'Viṣṇu Purāṇa',
      locus: '2.2.5–6 and 2.4',
      edition: 'GRETIL e-text of the critical edition',
      url: 'https://gretil.sub.uni-goettingen.de/gretil/corpustei/transformations/html/sa_viSNupurANa-crit.htm',
    },
  ],
  claims: [
    {
      evidence: 'text',
      text: 'Seven continents surround Meru, each enclosed by an ocean of its own breadth.',
      sources: ['bhp-5.1', 'bhp-5.20', 'vp-2'],
    },
    {
      evidence: 'text',
      text: 'Each continent is twice as broad as the one inside it. Jambūdvīpa, the innermost, is 100,000 yojanas across.',
      sources: ['bhp-5.20', 'vp-2'],
    },
    {
      evidence: 'text',
      text: 'The Bhāgavata puts milk around Krauñcadvīpa and curds around Śākadvīpa. The Viṣṇu has them the other way round.',
      sources: ['bhp-5.20', 'vp-2'],
    },
    {
      evidence: 'text',
      text: 'The continents from Plakṣa to Śāka each have seven mountains and seven rivers.',
      sources: ['bhp-5.20'],
    },
    {
      evidence: 'derived',
      text: 'Adding the widths puts the outer shore of the last ocean 25,350,000 yojanas from the centre. This reads “breadth” as the width of each ring.',
    },
    {
      evidence: 'choice',
      text: 'Colours, terrain, trees and wave patterns are ours. So is the position of every mountain and river around its ring.',
    },
    {
      evidence: 'choice',
      text: 'Meru is drawn far too large here so that it can be seen. It has its own page, at its stated proportions.',
    },
  ],
  controls: [
    {
      kind: 'choice',
      id: 'text',
      label: 'Whose account',
      options: [
        { value: 'bhagavata', label: 'Bhāgavata' },
        { value: 'vishnu', label: 'Viṣṇu' },
      ],
      initial: 'bhagavata',
    },
    {
      kind: 'choice',
      id: 'scale',
      label: 'Ring widths',
      options: [
        { value: 'even', label: 'Equal, to compare' },
        { value: 'doubling', label: 'As stated' },
      ],
      initial: 'even',
    },
  ],
  shot: { position: [0, 8.4, 13.4], target: [0, 0, 0] },
  minDistance: 1.6,
  maxDistance: 60,
  load: async (ctx) => (await import('./scene')).createRings(ctx),
};
