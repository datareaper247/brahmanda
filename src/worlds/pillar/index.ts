import type { World } from '../types';
import { yearText, YEARS } from './model';

const shivaSanskrit = {
  work: 'Śiva Purāṇa, Vidyeśvara-saṃhitā',
  edition: 'Sanskrit e-text, sanskritdocuments.org',
  url: 'https://sanskritdocuments.org/doc_purana/shivapurANam1vidyeshvarasaMhitA.html',
};
const shivaEnglish = {
  work: 'Śiva Purāṇa, Vidyeśvara-saṃhitā',
  edition: 'English translation published under J. L. Shastri (1950), at Wisdom Library',
};
const wisdom = 'https://www.wisdomlib.org/hinduism/book/shiva-purana-english/d/';

export const pillar: World = {
  id: 'pillar',
  title: 'The pillar with no end',
  short: 'Pillar',
  native: 'लिङ्गोद्भव',
  question: 'Two gods quarrel over who is greatest. Then a column of fire stands between them.',
  intro:
    'This is the liṅgodbhava, the appearing of the liṅga. Brahmā and Viṣṇu each claim to be supreme, and a blazing pillar rises between them with no end to be seen. Brahmā flies up as a gander to find its top. Viṣṇu goes down as a boar to find its root. Neither does. The pillar is Śiva, and for his worshippers this is among the holiest stories there are. Two tellings are followed here, and they differ: change the account and watch what comes and goes.',
  sources: [
    { ...shivaEnglish, id: 'sp-6', locus: '1.6', url: `${wisdom}doc225551.html` },
    { ...shivaEnglish, id: 'sp-7', locus: '1.7', url: `${wisdom}doc225552.html` },
    { ...shivaSanskrit, id: 'sp-7s', locus: '1.7.11–23' },
    { ...shivaEnglish, id: 'sp-8', locus: '1.8', url: `${wisdom}doc225553.html` },
    { ...shivaSanskrit, id: 'sp-9', locus: '1.9.10–24' },
    { ...shivaSanskrit, id: 'sp-10', locus: '1.10.16–32' },
    {
      id: 'lp',
      work: 'Liṅga Purāṇa',
      locus: '1.17.33–51',
      edition: 'Sanskrit with English, Vedapath',
      url: 'https://vedapath.app/en/linga-purana/purva-bhaga/17',
    },
    {
      id: 'lp-en',
      work: 'Liṅga Purāṇa',
      locus: '1.17',
      edition: 'English translation published under J. L. Shastri (1951), at Wisdom Library',
      url: 'https://www.wisdomlib.org/hinduism/book/the-linga-purana/d/doc1195230.html',
    },
    {
      id: 'rudram',
      work: 'Śrī Rudram, Taittirīya Saṃhitā',
      locus: '4.5.8',
      edition: 'Sanskrit, sanskritdocuments.org',
      url: 'https://sanskritdocuments.org/doc_shiva/rudram.html',
    },
    {
      id: 'keith',
      work: 'Taittirīya Saṃhitā',
      locus: '4.5.8, in English',
      edition: 'A. B. Keith (1914), Wikisource',
      url: 'https://en.wikisource.org/wiki/Shri_Rudram_Chamakam',
    },
    {
      id: 'wiki',
      work: 'Liṅgodbhava',
      locus: 'in temple sculpture',
      edition: 'Wikipedia',
      url: 'https://en.wikipedia.org/wiki/Lingodbhava',
    },
  ],
  claims: [
    {
      evidence: 'text',
      text: 'Brahmā comes upon Viṣṇu resting on his serpent couch, and each claims to be supreme. They fight, and turn their greatest weapons on one another.',
      sources: ['sp-6'],
    },
    {
      evidence: 'text',
      text: 'Śiva appears between them as a great pillar of fire, and the two weapons fall into it and are quelled.',
      sources: ['sp-7', 'sp-7s'],
    },
    {
      evidence: 'text',
      text: 'In the Liṅga Purāṇa a shining liṅga rises to end the quarrel: wreathed in thousands of garlands of flame, like a hundred fires of the end of time, neither growing nor wasting, “without beginning, middle or end” (ādi-madhya-anta-varjitam; our translation).',
      sources: ['lp', 'lp-en'],
    },
    {
      evidence: 'text',
      text: 'Both texts send Viṣṇu down in the body of a boar and Brahmā up in the body of a haṃsa.',
      sources: ['sp-7s', 'lp'],
    },
    {
      evidence: 'text',
      text: 'The Liṅga Purāṇa’s boar is dark, ten yojanas across and a hundred long, as big as Mount Meru, with sharp pale tusks. Its gander is pure white, with eyes of fire and wings on every side, swift as thought and wind.',
      sources: ['lp', 'lp-en'],
    },
    {
      evidence: 'text',
      text: 'Viṣṇu goes down for a thousand years and does not see even a little of the root. Brahmā goes up for as long, does not see the top, and comes down tired.',
      sources: ['lp'],
    },
    {
      evidence: 'text',
      text: 'In the Śiva Purāṇa, Brahmā meets a ketaki flower that has been falling from the middle of the pillar for many years, still fresh. He gets it to say that he reached the top. Viṣṇu admits he did not find the bottom.',
      sources: ['sp-7', 'sp-7s'],
    },
    {
      evidence: 'text',
      text: 'Śiva rewards Viṣṇu’s truthfulness with worship equal to his own. Brahmā is punished through Bhairava and denied temples and festivals of his own. The ketaki is sent away from Śiva’s worship, though he softens so far as to let his devotees wear it.',
      sources: ['sp-7', 'sp-8'],
    },
    {
      evidence: 'text',
      text: 'Śiva calls that day Śivarātri. The pillar, which has no beginning or end, will become small so that it can be worshipped, and because it rose like a mountain of fire the place will be called Aruṇācala.',
      sources: ['sp-9'],
    },
    {
      evidence: 'text',
      text: 'In the Liṅga Purāṇa a long sound, Om, comes out of the pillar, and in the liṅga are seen the letters A, U and M.',
      sources: ['lp', 'lp-en'],
    },
    {
      evidence: 'text',
      text: 'In the Śiva Purāṇa, Om comes first from Śiva’s own mouth, the mantra of five syllables is born from it, and he teaches Brahmā and Viṣṇu.',
      sources: ['sp-10'],
    },
    {
      evidence: 'text',
      text: 'The words namaḥ śivāya are far older than either telling. The Śrī Rudram of the Yajurveda says namaḥ śivāya ca śivatarāya ca: in Keith’s English, “Homage to the auspicious, and to the more auspicious.”',
      sources: ['rudram', 'keith'],
    },
    {
      evidence: 'derived',
      text: 'The ketaki is often told as part of the one story. Chapter 17 of the Liṅga Purāṇa has no flower and no false witness. The Śiva Purāṇa’s chapter, for its part, gives no thousand years.',
      sources: ['lp', 'sp-7s'],
    },
    {
      evidence: 'derived',
      text: 'Sculptors of South India show the story as one image: Śiva within the pillar, the gander above and the boar below. It is often set in the west wall of a Śiva shrine.',
      sources: ['wiki'],
    },
    {
      evidence: 'choice',
      text: 'The look of the fire, the spacing of its garlands, the drifting sparks and clods of earth, and the drawings of the gander, boar and flower are ours. We draw the haṃsa as a goose.',
    },
    {
      evidence: 'choice',
      text: 'We don’t give Śiva a face. The pillar is shown as the texts first show him, without parts.',
    },
    {
      evidence: 'choice',
      text: 'The speed of the view, the distance a year covers, and the year in which the flower comes into sight are ours. So are the controls that let you climb or descend on your own, and the count of garlands you pass.',
    },
  ],
  controls: [
    {
      kind: 'choice',
      id: 'account',
      label: 'As told in the',
      options: [
        { value: 'linga', label: 'Liṅga Purāṇa' },
        { value: 'shiva', label: 'Śiva Purāṇa' },
      ],
      initial: 'linga',
    },
    {
      kind: 'choice',
      id: 'seeker',
      label: 'Follow',
      options: [
        { value: 'both', label: 'Both' },
        { value: 'brahma', label: 'Brahmā' },
        { value: 'vishnu', label: 'Viṣṇu' },
        { value: 'return', label: 'Return' },
      ],
      initial: 'both',
    },
    {
      kind: 'range',
      id: 'years',
      label: 'How long they have searched',
      min: 0,
      max: YEARS,
      step: 5,
      initial: 160,
      format: yearText,
    },
    {
      kind: 'choice',
      id: 'drift',
      label: 'Travel on your own',
      options: [
        { value: 'climb', label: 'Climb' },
        { value: 'rest', label: 'Rest' },
        { value: 'descend', label: 'Descend' },
      ],
      initial: 'rest',
    },
  ],
  shot: { position: [0, 1.9, 14], target: [0, 0, 0] },
  minDistance: 7,
  maxDistance: 44,
  load: async (ctx) => (await import('./scene')).createPillar(ctx),
};
