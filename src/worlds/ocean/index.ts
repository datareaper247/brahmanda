import type { World } from '../types';
import { breathName, LAST, viewAt, viewNames } from './model';

const GRETIL =
  'https://gretil.sub.uni-goettingen.de/gretil/corpustei/transformations/html/sa_viSNupurANa-crit.htm';
const wilson = 'H. H. Wilson’s English translation, 1840';
const bbt = 'Sanskrit and translation by the Bhaktivedanta Book Trust, at Vedabase';
const vedabase = 'https://vedabase.io/en/library';

export const ocean: World = {
  id: 'ocean',
  title: 'The sleeper on the waters',
  short: 'Ocean',
  native: 'एकार्णवः',
  question: 'How many universes go out with one breath?',
  intro:
    'Before there is a world there is water, and on the water a serpent called Ananta, the endless, and on the serpent Viṣṇu asleep. A lotus rises from his navel and Brahmā wakes on it, to make a world. That world is an egg in seven coverings. Some texts then say what lies further out: eggs by the thousand million, passing through the pores of his skin like motes of dust through a window. Step back and see.',
  sources: [
    {
      id: 'rv-10-82',
      work: 'Ṛgveda',
      locus: '10.82.5–6',
      edition: 'R. T. H. Griffith’s English translation',
      url: 'https://sacred-texts.com/hin/rigveda/rv10082.htm',
    },
    {
      id: 'manu-1',
      work: 'Manusmṛti',
      locus: '1.8–13',
      edition: 'English translation at Sacred Texts',
      url: 'https://sacred-texts.com/hin/manu/manu01.htm',
    },
    {
      id: 'vp-egg',
      work: 'Viṣṇu Purāṇa',
      locus: '1.2',
      edition: wilson,
      url: 'https://sacred-texts.com/hin/vp/vp036.htm',
    },
    {
      id: 'vp-egg-gretil',
      work: 'Viṣṇu Purāṇa',
      locus: '1.2 (Sanskrit)',
      edition: 'GRETIL e-text of the critical edition',
      url: GRETIL,
    },
    {
      id: 'vp-night',
      work: 'Viṣṇu Purāṇa',
      locus: '1.3',
      edition: wilson,
      url: 'https://sacred-texts.com/hin/vp/vp037.htm',
    },
    {
      id: 'vp-spheres',
      work: 'Viṣṇu Purāṇa',
      locus: '2.7',
      edition: wilson,
      url: 'https://sacred-texts.com/book/the-vishnu-purana/chapter-vii-2',
    },
    {
      id: 'bhp-3-8',
      work: 'Bhāgavata Purāṇa',
      locus: '3.8.10–23',
      edition: bbt,
      url: `${vedabase}/sb/3/8/`,
    },
    {
      id: 'bhp-3-11',
      work: 'Bhāgavata Purāṇa',
      locus: '3.11.41',
      edition: bbt,
      url: `${vedabase}/sb/3/11/41/`,
    },
    {
      id: 'bhp-6-16',
      work: 'Bhāgavata Purāṇa',
      locus: '6.16.37',
      edition: bbt,
      url: `${vedabase}/sb/6/16/37/`,
    },
    {
      id: 'bhp-10-14',
      work: 'Bhāgavata Purāṇa',
      locus: '10.14.11',
      edition: bbt,
      url: `${vedabase}/sb/10/14/11/`,
    },
    {
      id: 'bhp-10-89',
      work: 'Bhāgavata Purāṇa',
      locus: '10.89.52–56',
      edition: bbt,
      url: `${vedabase}/sb/10/89/`,
    },
    {
      id: 'bs-47',
      work: 'Brahma Saṃhitā',
      locus: '5.47',
      edition: bbt,
      url: `${vedabase}/bs/5/47/`,
    },
    {
      id: 'bs-48',
      work: 'Brahma Saṃhitā',
      locus: '5.48',
      edition: bbt,
      url: `${vedabase}/bs/5/48/`,
    },
    {
      id: 'cc-adi',
      work: 'Caitanya Caritāmṛta',
      locus: 'Ādi 5.66–72',
      edition: bbt,
      url: `${vedabase}/cc/adi/5/`,
    },
    {
      id: 'cc-madhya-20',
      work: 'Caitanya Caritāmṛta',
      locus: 'Madhya 20.250–280',
      edition: bbt,
      url: `${vedabase}/cc/madhya/20/`,
    },
    {
      id: 'cc-madhya-21',
      work: 'Caitanya Caritāmṛta',
      locus: 'Madhya 21.65–86',
      edition: bbt,
      url: `${vedabase}/cc/madhya/21/`,
    },
  ],
  claims: [
    {
      evidence: 'text',
      text: 'The oldest seed of the picture is in the Ṛgveda. The waters received a first germ, and it “rested set upon the Unborn’s navel”, the One in which all things abide. No lotus, serpent or Viṣṇu is named there.',
      sources: ['rv-10-82'],
    },
    {
      evidence: 'text',
      text: 'In Manu the Self-existent makes the waters and sets his seed in them. It becomes a golden egg, and he is born in it as Brahmā. The waters are called nārāḥ, and because they were his first resting place he is named Nārāyaṇa.',
      sources: ['manu-1'],
    },
    {
      evidence: 'text',
      text: 'In the Viṣṇu Purāṇa the egg rests on the water and swells like a bubble, and Viṣṇu takes form inside it as Brahmā. It is wrapped in seven coverings, each ten times the one it encloses, as a coconut is wrapped in husk and rind: water, air, fire, ether, the sense of I, intelligence and the unmanifest.',
      sources: ['vp-egg', 'vp-egg-gretil'],
    },
    {
      evidence: 'text',
      text: 'The same book, later, orders them water, fire, air, then what Wilson renders as “Mind”, then the sense of I, intellect and Pradhāna, which has no measure.',
      sources: ['vp-spheres'],
    },
    {
      evidence: 'text',
      text: 'Of such eggs, it says, there are “thousands and tens of thousands, and millions and thousands of millions”. It says nothing of pores or of breath.',
      sources: ['vp-spheres'],
    },
    {
      evidence: 'text',
      text: 'When Brahmā’s day ends the three worlds are one ocean, and he, who is one with Nārāyaṇa, sleeps on the serpent for a night as long as the day.',
      sources: ['vp-night'],
    },
    {
      evidence: 'text',
      text: 'The Bhāgavata has Viṣṇu alone on the serpent Ananta in the flood. A lotus grows from him and Brahmā finds himself in it. Looking to the four directions he gets four heads. He goes down into the stalk to find its root, cannot, comes back, and in meditation sees the sleeper on Śeṣa.',
      sources: ['bhp-3-8'],
    },
    {
      evidence: 'text',
      text: 'In another Bhāgavata story Kṛṣṇa and Arjuna pass into the waters and see him seated on Śeṣa, dark as a rain cloud, dressed in yellow, with eight arms. The serpent has thousands of hoods. Not every account gives the same figure.',
      sources: ['bhp-10-89'],
    },
    {
      evidence: 'text',
      text: 'The Bhāgavata too gives each universe coverings, each ten times thicker than the one before, and says that crores of such universes look like atoms beside the Lord.',
      sources: ['bhp-3-11', 'bhp-6-16'],
    },
    {
      evidence: 'text',
      text: 'Brahmā himself says it: what am I, seven spans tall inside one egg, beside one through the pores of whose body such eggs pass without number, like motes of dust through a lattice window?',
      sources: ['bhp-10-14'],
    },
    {
      evidence: 'text',
      text: 'The Brahma Saṃhitā praises Govinda, who lies in yoga-sleep on the ocean of causes with endless universes in the pores of his hair. The lords of those universes, born from the pores, live for the length of one of his out-breaths.',
      sources: ['bs-47', 'bs-48'],
    },
    {
      evidence: 'text',
      text: 'The Caitanya Caritāmṛta, a sixteenth-century Bengali life of Caitanya, states the breathing plainly. As Mahā-Viṣṇu breathes out the universes appear, and as he breathes in they enter him again.',
      sources: ['cc-adi', 'cc-madhya-20'],
    },
    {
      evidence: 'text',
      text: 'It also teaches three Viṣṇus: the one in the ocean of causes who breathes out universes, one lying inside each egg with the lotus at his navel, and one in every heart. That is the Gauḍīya Vaiṣṇava theology. Other schools and texts do not divide him so.',
      sources: ['cc-madhya-20'],
    },
    {
      evidence: 'text',
      text: 'The same book tells of the four-headed Brahmā of our universe meeting Brahmās with ten, a hundred, a thousand and millions of heads, from larger universes. Ours, he learns, is the smallest.',
      sources: ['cc-madhya-21'],
    },
    {
      evidence: 'derived',
      text: 'If a Brahmā lives for one breath, and by the Viṣṇu Purāṇa a Brahmā’s life is 311,040,000,000,000 of our years, then one out-breath of Mahā-Viṣṇu lasts that long. This joins two books that were not written to be joined.',
      sources: ['bs-48', 'vp-night'],
    },
    {
      evidence: 'derived',
      text: 'Tenfold seven times over is ten million. Taken at its word, the outermost measured covering dwarfs the egg so far that no drawing could hold both, so ours are set at equal steps.',
      sources: ['vp-egg'],
    },
    {
      evidence: 'choice',
      text: 'No text gives one universe to each hair or pore. They say the universes are in the pores, or pass through them, without number. The places of the pores, and the number and size of the bubbles, are ours.',
    },
    {
      evidence: 'choice',
      text: 'The figures are our painting, after the manner of miniatures and temple reliefs: the pose, the faces, the crowns and jewels, the garland, the four arms, the discus and conch, and Brahmā’s white beards. The texts differ even on the number of Viṣṇu’s arms. Śeṣa has nine hoods in front, a painter’s stand-in for thousands.',
    },
    {
      evidence: 'choice',
      text: 'The colours, the curled wavelets, the shape of the lotus and the rings for coverings are ours. A covering goes all the way round an egg; we show a cut through them.',
    },
    {
      evidence: 'choice',
      text: 'Drawing the breath in here closes the lotus and withdraws the coverings, and takes every bubble back to a pore. The slow rise and fall that goes on by itself is ours.',
    },
  ],
  controls: [
    {
      kind: 'range',
      id: 'out',
      label: 'Step back',
      min: 0,
      max: LAST,
      step: 0.05,
      initial: 1,
      format: (value) => viewNames[viewAt(value)]!,
    },
    {
      kind: 'range',
      id: 'breath',
      label: 'His breath',
      min: 0,
      max: 1,
      step: 0.05,
      initial: 1,
      format: breathName,
    },
    {
      kind: 'choice',
      id: 'coverings',
      label: 'Order of the coverings',
      options: [
        { value: '1.2', label: 'Viṣṇu Purāṇa 1.2' },
        { value: '2.7', label: 'Viṣṇu Purāṇa 2.7' },
      ],
      initial: '1.2',
    },
  ],
  shot: { position: [0, 3.1, 12], target: [0, 1.75, 0] },
  minDistance: 5,
  maxDistance: 34,
  load: async (ctx) => (await import('./scene')).createOcean(ctx),
};
