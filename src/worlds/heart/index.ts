import type { World } from '../types';
import { shots } from './model';

const chandogya = 'https://www.wisdomlib.org/hinduism/book/chandogya-upanishad-english/d';
const lokeswarananda = 'Swami Lokeswarananda’s English translation, at Wisdom Library';

export const heart: World = {
  id: 'heart',
  title: 'The space in the heart',
  short: 'Heart',
  native: 'दहराकाशः',
  question: 'How big is the space inside the heart?',
  intro:
    'An Upaniṣad calls the body the city of Brahman. In the city is a small lotus, in the lotus a small space, and what is in that space is what one should look for. Then it says how small: as large as the space outside. Heaven and earth are both inside it, fire and air, sun and moon, lightning and stars.',
  sources: [
    {
      id: 'ch-8-1-1',
      work: 'Chāndogya Upaniṣad',
      locus: '8.1.1',
      edition: lokeswarananda,
      url: `${chandogya}/doc239414.html`,
    },
    {
      id: 'ch-8-1-3',
      work: 'Chāndogya Upaniṣad',
      locus: '8.1.3',
      edition: lokeswarananda,
      url: `${chandogya}/doc239416.html`,
    },
    {
      id: 'su-2',
      work: 'Śvetāśvatara Upaniṣad',
      locus: '2.8–10',
      edition: 'F. Max Müller’s English translation, Sacred Books of the East 15',
      url: 'https://sacred-texts.com/hin/sbe15/sbe15101.htm',
    },
  ],
  claims: [
    {
      evidence: 'text',
      text: 'The body is the city of Brahman. In it is a dwelling in the shape of a small lotus, and within that a small space. What is in it is to be searched out and understood.',
      sources: ['ch-8-1-1'],
    },
    {
      evidence: 'text',
      text: 'The space within the heart is as large as this space outside. Heaven and earth are held within it, fire and air, sun and moon, lightning and stars.',
      sources: ['ch-8-1-3'],
    },
    {
      evidence: 'text',
      text: 'The Śvetāśvatara asks for a level, clean place, free of pebbles, fire and dust. The body is held with chest, neck and head upright, the breath is let out gently through the nose, and the mind is reined in like a chariot with unruly horses.',
      sources: ['su-2'],
    },
    {
      evidence: 'derived',
      text: 'Setting the Śvetāśvatara’s seated practice beside the Chāndogya’s lotus is our doing. They are two Upaniṣads, and the passage about the lotus does not mention posture or counting breaths.',
      sources: ['su-2', 'ch-8-1-1'],
    },
    {
      evidence: 'choice',
      text: 'The figure is our painting and stands for no particular person. So are the clothes, the mat, the legs crossed and the hands in the lap: the text names only the upright chest, neck and head.',
    },
    {
      evidence: 'choice',
      text: 'The lotus’s colours and number of petals, its place in the middle of the chest, the path and pace of the breath, and the arrangement of sun, moon, fire, wind, lightning and earth inside the space are ours. No passage cited here draws them.',
    },
  ],
  controls: [
    {
      kind: 'choice',
      id: 'moment',
      label: 'Go inward',
      options: [
        { value: 'sit', label: 'Sit' },
        { value: 'breath', label: 'Breath' },
        { value: 'lotus', label: 'Lotus' },
        { value: 'sky', label: 'Sky' },
      ],
      initial: 'sit',
    },
  ],
  shot: shots.sit,
  minDistance: 1.6,
  maxDistance: 40,
  load: async (ctx) => (await import('./scene')).createHeart(ctx),
};
