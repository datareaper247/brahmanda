import type { Source, World } from '../types';

const karika = (id: string, locus: string): Source => ({
  id,
  work: 'Sāṃkhyakārikā',
  locus,
  edition:
    'Translated by H. T. Colebrooke, with Gauḍapāda’s commentary translated by H. H. Wilson. Bombay reprint, 1887',
  url: 'https://distantreader.org/stacks/trust/uc2/uc2_ark+=13960=t8nc5v64j.txt',
});

export const samkhya: World = {
  id: 'samkhya',
  title: 'How a world of experience unfolds',
  short: 'Sāṃkhya',
  native: 'साङ्ख्यम्',
  question: 'If you took experience apart, how many pieces would there be?',
  intro:
    'The Sāṃkhyakārikā answers twenty-five. One is unmanifest nature, prakṛti. Intellect comes out of it, then the sense of “I”, then the mind, the senses, the capacities of action, and the elements. The last is puruṣa, a witness that takes no part. The text begins with suffering and how to end it, and offers this list as what there is to know. Reading the list as the parts of experience is a modern emphasis. The flower is a diagram. It isn’t a picture of a body.',
  sources: [
    karika('sk-3', 'kārikā 3'),
    karika('sk-gunas', 'kārikās 12–13, 16'),
    karika('sk-many', 'kārikā 18'),
    karika('sk-witness', 'kārikās 19–20'),
    karika('sk-22', 'kārikā 22'),
    karika('sk-ego', 'kārikās 24–25'),
    karika('sk-organs', 'kārikās 26–27'),
    karika('sk-38', 'kārikā 38'),
  ],
  claims: [
    {
      evidence: 'text',
      text: 'Prakṛti is not produced. Seven things are both produced and productive, sixteen are only produced, and puruṣa is neither.',
      sources: ['sk-3'],
    },
    {
      evidence: 'text',
      text: 'From prakṛti comes buddhi, from that ahaṃkāra, and from that a group of sixteen. Five of the sixteen give rise to the five elements.',
      sources: ['sk-22'],
    },
    {
      evidence: 'text',
      text: 'The sixteen are the eleven organs and the five subtle elements. Sattva prevails in the eleven, tamas in the five, and both need rajas.',
      sources: ['sk-ego'],
    },
    {
      evidence: 'text',
      text: 'Mind is counted with the senses and also with the capacities of action.',
      sources: ['sk-organs'],
    },
    {
      evidence: 'text',
      text: 'The three guṇas are sattva, which lightens and illuminates, rajas, which moves and urges, and tamas, which is heavy and covers. They work together, as wick, oil and flame do in a lamp.',
      sources: ['sk-gunas'],
    },
    {
      evidence: 'text',
      text: 'Gauḍapāda’s commentary calls prakṛti the state where the three guṇas are in balance.',
      sources: ['sk-gunas'],
    },
    {
      evidence: 'text',
      text: 'There are many puruṣas, since people are born, die and act separately.',
      sources: ['sk-many'],
    },
    {
      evidence: 'text',
      text: 'Puruṣa is a witness, solitary and inactive. Close to it, what has no awareness seems to be aware.',
      sources: ['sk-witness'],
    },
    {
      evidence: 'text',
      text: 'The commentary pairs the elements: ether from sound, air from touch, fire from form, water from flavour, earth from odour.',
      sources: ['sk-3', 'sk-38'],
    },
    {
      evidence: 'derived',
      text: 'The slider brings the members of each group out one at a time. The kārikā gives the order of the groups. The order inside a group is only for counting.',
      sources: ['sk-22'],
    },
    {
      evidence: 'choice',
      text: 'The lotus, the threads, the cloth and every colour are ours, including one colour for each guṇa.',
    },
    {
      evidence: 'choice',
      text: 'Puruṣa has no shape or place in the text. We drew an empty circle that never moves and touches nothing. When you ask for many, we draw ten. The text gives no number.',
    },
  ],
  controls: [
    {
      kind: 'range',
      id: 'stage',
      label: 'Unfolded so far',
      min: 1,
      max: 24,
      step: 1,
      initial: 24,
      format: (value) => `${value} of 24`,
    },
    {
      kind: 'choice',
      id: 'strand',
      label: 'Follow one strand (guṇa)',
      options: [
        { value: 'all', label: 'All' },
        { value: 'sattva', label: 'Sattva' },
        { value: 'rajas', label: 'Rajas' },
        { value: 'tamas', label: 'Tamas' },
      ],
      initial: 'all',
    },
    { kind: 'toggle', id: 'many', label: 'Show many witnesses', initial: false },
  ],
  shot: { position: [0, 2.6, 15.6], target: [0, -0.1, 0] },
  minDistance: 3,
  maxDistance: 40,
  load: async (ctx) => (await import('./scene')).createSamkhya(ctx),
};
