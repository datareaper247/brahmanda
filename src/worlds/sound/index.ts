import type { World } from '../types';
import { placeNames, places, pratyaharas } from './model';

const pratisakhya = {
  work: 'Taittirīya-Prātiśākhya',
  edition: 'Sanskrit e-text with an English translation, TITUS, Frankfurt',
  url: 'https://titus.uni-frankfurt.de/texte/etcs/ind/aind/ved/yvs/tp/tp002.htm',
};

export const sound: World = {
  id: 'sound',
  title: 'An alphabet in the order of the mouth',
  short: 'Sound',
  native: 'वर्णमाला',
  question: 'Why does the Sanskrit alphabet begin at the back of the throat?',
  intro:
    'The Sanskrit alphabet is a table of how sounds are made. Ka is made at the back of the mouth. The rows that follow move forward to the palate, the roof, the teeth and the lips. Each row goes through the same five steps: unvoiced, unvoiced with breath, voiced, voiced with breath, nasal. The handbooks of Vedic recitation describe this place by place. Pāṇini needed the same sounds in another order, so that one syllable could name a whole group. That order is the fourteen Śivasūtras. The arch is a diagram of the mouth seen from the side, facing right.',
  sources: [
    { ...pratisakhya, id: 'tp-stops', locus: '2.35–39' },
    { ...pratisakhya, id: 'tp-others', locus: '2.40–46' },
    { ...pratisakhya, id: 'tp-voice', locus: '2.4–11' },
    { ...pratisakhya, id: 'tp-vowels', locus: '2.22 and 2.24' },
    {
      id: 'panini-119',
      work: 'Aṣṭādhyāyī',
      locus: '1.1.9–10',
      edition: 'Explained by the Learn Sanskrit project',
      url: 'https://www.learnsanskrit.org/vyakarana/sounds/savarna-sounds/',
    },
    {
      id: 'laghu',
      work: 'Laghusiddhāntakaumudī',
      locus: 'on 1.1.9, the places and efforts',
      edition: 'Reading Panini, part 36',
      url: 'https://readingpanini.blogspot.com/2016/06/36-section-i-of-laghu-siddhanta-kaumudi.html',
    },
    {
      id: 'sivasutras',
      work: 'Śivasūtras',
      locus: '1–14',
      edition: 'Learn Sanskrit project, with the pratyāhāras explained',
      url: 'https://learnsanskrit.org/panini/shivasutras',
    },
    {
      id: 'compound',
      work: 'Vyākaraṇa-praveśa',
      locus: 'on compound vowels',
      edition: 'Learn Sanskrit project',
      url: 'https://www.learnsanskrit.org/static/pdf/vyakarana.pdf',
    },
  ],
  claims: [
    {
      evidence: 'text',
      text: 'The k-row is made with the root of the tongue at the root of the jaws, the c-row on the palate, the ṭ-row in the head with the tip rolled back, the t-row at the roots of the teeth, the p-row with the lips.',
      sources: ['tp-stops'],
    },
    {
      evidence: 'text',
      text: 'Y is made on the palate, l at the roots of the teeth, v with the lips and teeth. The sibilants take the places of the stops in order. H comes from the throat.',
      sources: ['tp-others'],
    },
    {
      evidence: 'text',
      text: 'A closed throat gives tone and an open one gives breath. Vowels and voiced consonants are made of tone, unvoiced ones of breath. The unvoiced letters with breath have more of it.',
      sources: ['tp-voice'],
    },
    {
      evidence: 'text',
      text: 'For i the middle of the tongue comes near the palate. For u the lips come near each other.',
      sources: ['tp-vowels'],
    },
    {
      evidence: 'text',
      text: 'Pāṇini calls two sounds savarṇa, alike, when their place and effort are the same. The next sūtra adds that a vowel and a consonant are never alike.',
      sources: ['panini-119', 'laghu'],
    },
    {
      evidence: 'text',
      text: 'The efforts run from touched through slightly touched and slightly open to open.',
      sources: ['laghu'],
    },
    {
      evidence: 'text',
      text: 'The fourteen Śivasūtras each end in a marker. A sound joined to a later marker names every sound from one to the other. Such a name is a pratyāhāra: aC is all the vowels, haL all the consonants.',
      sources: ['sivasutras'],
    },
    {
      evidence: 'text',
      text: 'E is made with throat and palate, o with throat and lips.',
      sources: ['compound'],
    },
    {
      evidence: 'derived',
      text: 'The sounds in each pratyāhāra are worked out by reading along the strings. A long vowel goes with its short one, which stands for it in the sūtras. The marker ṇ comes twice, and we take the first one after the starting sound.',
      sources: ['sivasutras'],
    },
    {
      evidence: 'derived',
      text: 'Distance from the vault follows the efforts. Stops touch it, semivowels hang just below, then the sibilants and h, and the vowels are furthest away.',
      sources: ['laghu'],
    },
    {
      evidence: 'choice',
      text: 'We put ṛ and r in the bay for the roof and ḷ in the bay for the teeth, as schoolbook tables do. This Prātiśākhya makes r behind the roots of the teeth.',
      sources: ['tp-others'],
    },
    {
      evidence: 'choice',
      text: 'We count forty-six sounds. The rare long ḹ, the anusvāra and the visarga are left out.',
    },
    {
      evidence: 'choice',
      text: 'The arch, the lamp and the colours are ours. The flame stands in for the tongue. A glow behind a letter means voice, rays mean breath and a second ring means a nasal.',
    },
  ],
  controls: [
    {
      kind: 'choice',
      id: 'order',
      label: 'Order of the letters',
      options: [
        { value: 'mouth', label: 'By the mouth' },
        { value: 'panini', label: 'By Pāṇini' },
      ],
      initial: 'mouth',
    },
    {
      kind: 'choice',
      id: 'place',
      label: 'Where the sound is made',
      options: [
        { value: 'all', label: 'Everywhere' },
        ...places.map((p) => ({ value: p, label: `${placeNames[p][0]} (${placeNames[p][1]})` })),
      ],
      initial: 'all',
    },
    {
      kind: 'choice',
      id: 'run',
      label: 'Name a group (pratyāhāra)',
      options: [
        { value: 'none', label: 'None' },
        ...pratyaharas.map((p) => ({ value: p.id, label: `${p.id}, ${p.meaning}` })),
      ],
      initial: 'none',
    },
  ],
  shot: { position: [0, 1.4, 17.2], target: [0, 2.05, 0] },
  minDistance: 5,
  maxDistance: 50,
  load: async (ctx) => (await import('./scene')).createSound(ctx),
};
