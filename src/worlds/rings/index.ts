import type { World } from '../types';

export const rings: World = {
  id: 'rings',
  title: 'Seven continents, seven oceans',
  short: 'Rings',
  native: 'सप्त द्वीपाः',
  question: 'What if the world were a set of rings, each continent twice as wide as the last?',
  intro:
    'The Purāṇas describe a flat, circular earth. Mount Meru stands at the centre of a round continent, and six more continents lie around that one as rings. Each has its own ocean: salt water, sugarcane juice, liquor, ghee, milk, curds and fresh water. Two of the texts disagree about the order. Switch between them and watch the fifth and sixth oceans.',
  sources: [
    {
      id: 'bhp-5.20',
      work: 'Bhāgavata Purāṇa',
      locus: '5.20.2–35',
      edition: 'Sanskrit with the Bhaktivedanta Book Trust translation',
      url: 'https://vedabase.io/en/library/sb/5/20/',
    },
    {
      id: 'bhp-5.16',
      work: 'Bhāgavata Purāṇa',
      locus: '5.16.5–7',
      edition: 'Sanskrit with the Bhaktivedanta Book Trust translation',
      url: 'https://vedabase.io/en/library/sb/5/16/7/',
    },
    {
      id: 'vp-2.2',
      work: 'Viṣṇu Purāṇa',
      locus: '2.2',
      edition: 'H. H. Wilson’s English translation, 1840',
      url: 'https://sacred-texts.com/hin/vp/vp059.htm',
    },
    {
      id: 'vp-2.4',
      work: 'Viṣṇu Purāṇa',
      locus: '2.4',
      edition: 'H. H. Wilson’s English translation, 1840',
      url: 'https://sacred-texts.com/hin/vp/vp062.htm',
    },
  ],
  claims: [
    {
      evidence: 'text',
      text: 'Seven continents surround Meru, each enclosed by an ocean of its own breadth.',
      sources: ['bhp-5.20', 'vp-2.2', 'vp-2.4'],
    },
    {
      evidence: 'text',
      text: 'Each continent is twice as broad as the one inside it. Jambūdvīpa, the innermost, is 100,000 yojanas across. The Bhaktivedanta translation says so at 5.16.7, though at 5.16.5 it says a million.',
      sources: ['bhp-5.16', 'bhp-5.20', 'vp-2.4'],
    },
    {
      evidence: 'text',
      text: 'The Bhāgavata puts milk around Krauñcadvīpa and curds around Śākadvīpa. The Viṣṇu has them the other way round.',
      sources: ['bhp-5.20', 'vp-2.4'],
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
