import type { World } from '../types';

const gretil = {
  work: 'Māṇḍūkya Upaniṣad',
  edition: 'Sanskrit e-text, GRETIL, Göttingen',
  url: 'https://gretil.sub.uni-goettingen.de/gretil/corpustei/sa_mANDUkyopaniSad-alt.xml',
};

export const mandukya: World = {
  id: 'mandukya',
  title: 'Om, and what comes after it',
  short: 'Om',
  native: 'माण्डूक्योपनिषद्',
  question: 'What do waking, dreaming and deep sleep have in common with three letters?',
  intro:
    'The Māṇḍūkya Upaniṣad is twelve short passages long. It takes the sound Om apart into A, U and M, and matches each with a state everyone knows: waking, dreaming, deep sleep. Then it speaks of a fourth, which has no letter. It says mostly what the fourth is not, then calls it peaceful, auspicious and nondual, and says that it is the Self. The shapes here are pictures of an idea. They don’t show sound waves, brains or anything measured.',
  sources: [
    { ...gretil, id: 'mu-1', locus: '1–2, 8' },
    { ...gretil, id: 'mu-waking', locus: '3 and 9' },
    { ...gretil, id: 'mu-dream', locus: '4 and 10' },
    { ...gretil, id: 'mu-sleep', locus: '5 and 11' },
    { ...gretil, id: 'mu-fourth', locus: '7 and 12' },
    {
      id: 'ross',
      work: 'Māṇḍūkya Upaniṣad',
      locus: 'in English, with notes',
      edition: 'Kelley L. Ross, after Radhakrishnan and Moore (1957) and T. E. Wood (1990)',
      url: 'https://franpritchett.com/00indciv/04upan/txt_mandukya_upan.html',
    },
  ],
  claims: [
    {
      evidence: 'text',
      text: 'Om is everything that was, is and will be. The self has four quarters, and the parts of Om correspond to them.',
      sources: ['mu-1', 'ross'],
    },
    {
      evidence: 'text',
      text: 'Waking knows what is outside, has seven limbs and nineteen mouths, and enjoys the gross. It is the letter A.',
      sources: ['mu-waking', 'ross'],
    },
    {
      evidence: 'text',
      text: 'Dreaming knows what is inside, has the same seven and nineteen, and enjoys the subtle. It is the letter U.',
      sources: ['mu-dream', 'ross'],
    },
    {
      evidence: 'text',
      text: 'In deep sleep nothing is desired and nothing dreamt. It has become one, a mass of knowing, made of bliss. It is the letter M.',
      sources: ['mu-sleep', 'ross'],
    },
    {
      evidence: 'text',
      text: 'The fourth does not know inward, outward or both. It is unseen, ungraspable and unthinkable. It is peaceful, auspicious and nondual. It is the Self, and it is to be known. It has no letter.',
      sources: ['mu-fourth', 'ross'],
    },
    {
      evidence: 'derived',
      text: 'The verses don’t list the nineteen mouths. A common explanation counts five senses, five organs of action, five vital breaths and four inner faculties.',
      sources: ['ross'],
    },
    {
      evidence: 'derived',
      text: 'People often call the fourth the silence after Om. The verse itself says “without measure”, amātra. Silence is a reading of that word.',
      sources: ['mu-fourth'],
    },
    {
      evidence: 'choice',
      text: 'The flower is ours: open for waking, folding in for dream, closed for deep sleep. So are the seven rings of nineteen petals, which borrow the two numbers from the verses. The bare view keeps the counts and which way the petals face.',
    },
    {
      evidence: 'choice',
      text: 'The line around the rim is a drawing of one spoken Om. It isn’t a recording or a measurement.',
    },
    {
      evidence: 'choice',
      text: 'The still water stands in for the fourth because a screen has to show something. Hide the guesswork and it goes too.',
    },
  ],
  controls: [
    {
      kind: 'choice',
      id: 'state',
      label: 'State',
      options: [
        { value: 'waking', label: 'Waking' },
        { value: 'dreaming', label: 'Dreaming' },
        { value: 'sleep', label: 'Deep sleep' },
        { value: 'fourth', label: 'The fourth' },
      ],
      initial: 'waking',
    },
  ],
  shot: { position: [0, 7.6, 14.2], target: [0, -0.2, 0] },
  minDistance: 4,
  maxDistance: 40,
  load: async (ctx) => (await import('./scene')).createMandukya(ctx),
};
