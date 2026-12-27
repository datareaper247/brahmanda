/**
 * The five question realms. Words in `source` are what a text says; everything in `text`
 * is staged storytelling built on it, and the page says so.
 */

export interface Source {
  work: string;
  locus: string;
  url: string;
  /** The words in their own script or transliteration, where we checked them. */
  original?: string;
  /** What the passage says: a quotation where `quoted` names the translator, else our paraphrase. */
  words: string;
  quoted?: string;
}

export type Act =
  | { kind: 'next'; label: string }
  | { kind: 'breathe'; cycles: number }
  | { kind: 'still'; seconds: number }
  | { kind: 'hold'; seconds: number; label: string }
  | { kind: 'tap'; label: string; answers: string[] };

export interface Beat {
  scene: string;
  text: string;
  hint?: string;
  act: Act;
}

export type ReviewStatus = 'unreviewed' | 'reader-checked' | 'disputed' | 'corrected';

export interface Realm {
  id: 'death' | 'self' | 'suffering' | 'living' | 'all';
  question: string;
  title: string;
  path: string;
  /** "r,g,b" of the realm's light. */
  light: string;
  beats: Beat[];
  sources: Source[];
  review: { status: ReviewStatus; readers: number; date?: string };
}

const unreviewed = { status: 'unreviewed' as const, readers: 0 };
const next = (label = 'Go on'): Act => ({ kind: 'next', label });

export const realms: Realm[] = [
  {
    id: 'death',
    question: 'What happens when I die?',
    title: 'Three nights at Death’s door',
    path: 'Upaniṣad',
    light: '255,160,80',
    review: unreviewed,
    beats: [
      {
        scene: 'gift',
        text: 'A man is giving away old, dry cows and calling it sacrifice. His son Nachiketa asks, again and again, “And to whom will you give me?” His father snaps: “I give you to Death.”',
        act: next(),
      },
      {
        scene: 'door',
        text: 'The boy takes him at his word. He waits at Death’s house for three nights without food.',
        hint: 'Wait with him. Be still.',
        act: { kind: 'still', seconds: 6 },
      },
      {
        scene: 'door',
        text: 'Death returns, ashamed to have left a guest hungry, and offers three wishes. Peace for your father? Granted. The secret of a sacred fire? Granted.',
        act: next('Ask the third'),
      },
      {
        scene: 'door',
        text: '“When a person dies, some say they still exist and some say they do not. Teach me which.” Death says that even the gods have doubted this. Ask something else.',
        act: next(),
      },
      {
        scene: 'gold',
        text: '“Take sons, cattle, elephants, gold, land, and as many years as you like.”',
        hint: 'Do not reach for any of it. Take your hands away.',
        act: { kind: 'still', seconds: 7 },
      },
      {
        scene: 'clear',
        text: '“All of that lasts only until tomorrow,” the boy says. “Keep your horses and your songs.” And Death is pleased.',
        act: next('Hear the answer'),
      },
      {
        scene: 'chariot',
        text: '“Know the self as the rider and the body as the chariot. The intellect is the charioteer, the mind is the reins, the senses are the horses.”',
        hint: 'Hold as you breathe in, let go as you breathe out. Watch the horses settle.',
        act: { kind: 'breathe', cycles: 3 },
      },
      {
        scene: 'flame',
        text: '“The knowing self is not born and does not die. It is not slain when the body is slain.”',
        act: next('Open the net'),
      },
    ],
    sources: [
      {
        work: 'Kaṭha Upaniṣad',
        locus: '1.1.1–29 (the story and the offers), 1.2.18, 1.3.3–4',
        url: 'https://vedantaloka.com/texts/upanishads/katha-upanishad/',
        original: 'ātmānaṁ rathinaṁ viddhi śarīraṁ ratham eva ca',
        words: 'Know the self as the rider of the chariot and the body as the chariot.',
      },
    ],
  },
  {
    id: 'self',
    question: 'Who am I?',
    title: 'Salt in the water',
    path: 'Upaniṣad',
    light: '110,190,255',
    review: unreviewed,
    beats: [
      {
        scene: 'vessel',
        text: 'Śvetaketu has come home from twelve years of study, proud of all he knows. His father Uddālaka asks whether he ever learned that by which the unheard becomes heard.',
        act: next(),
      },
      {
        scene: 'salt',
        text: '“Put this salt in water, and come to me in the morning.”',
        act: { kind: 'hold', seconds: 5, label: 'Hold to let the night pass' },
      },
      {
        scene: 'dissolved',
        text: '“Bring me the salt.” He looks, and cannot find it.',
        act: {
          kind: 'tap',
          label: 'Taste the water',
          answers: ['From the top: salty.', 'From the middle: salty.', 'From the bottom: salty.'],
        },
      },
      {
        scene: 'dissolved',
        text: '“So it is here too. You do not see what is real, yet it is here. That subtle essence is the self of all this.”',
        act: next(),
      },
      {
        scene: 'mirror',
        text: '“That is the truth. That is the self. You are that, Śvetaketu.”',
        hint: 'Breathe with the sentence: tat … tvam … asi.',
        act: { kind: 'breathe', cycles: 3 },
      },
      {
        scene: 'flame',
        text: 'Other paths hear this and disagree. The Buddhists ask you to look for that self, part by part, and see what you find.',
        act: next('Open the net'),
      },
    ],
    sources: [
      {
        work: 'Chāndogya Upaniṣad',
        locus: '6.1 and 6.13.1–3',
        url: 'https://www.wisdomlib.org/hinduism/book/chandogya-upanishad-english/d/doc239320.html',
        original: 'tat tvam asi',
        words:
          'Salt dissolved in water cannot be seen, yet every part of the water tastes of it. So the self is present though unseen. You are that.',
      },
    ],
  },
  {
    id: 'suffering',
    question: 'Why do we suffer?',
    title: 'The mustard seed',
    path: 'Buddhist',
    light: '255,205,110',
    review: unreviewed,
    beats: [
      {
        scene: 'city',
        text: 'Kisā Gotamī’s little son has died. She carries him from door to door in Sāvatthī, begging for medicine.',
        act: next(),
      },
      {
        scene: 'city',
        text: 'The Buddha says: bring me a mustard seed, from any house where no one has ever died.',
        act: {
          kind: 'tap',
          label: 'Knock at a door',
          answers: [
            '“We have mustard seed. My husband died this spring.”',
            '“Take some. We buried our daughter here.”',
            '“My mother died in that room.”',
            '“More have died in this house than are living.”',
            '“Every house, child. Every house.”',
          ],
        },
      },
      {
        scene: 'lamps',
        text: 'At evening the lamps come on across the whole city, and she sees it: this did not happen only to her. She lays her son to rest.',
        hint: 'Breathe with her.',
        act: { kind: 'breathe', cycles: 3 },
      },
      {
        scene: 'lamps',
        text: 'She goes back to the Buddha and asks to join his nuns. In time she is counted among the awakened.',
        act: next('Open the net'),
      },
    ],
    sources: [
      {
        work: 'Commentary on the Therīgāthā',
        locus: '10.1, retold by Andrew Olendzki',
        url: 'https://accesstoinsight.org/noncanon/comy/thiga-10-01-ao0.html',
        words:
          'Sent to fetch a mustard seed from a house that had never known death, she found none, and her grief gave way to understanding.',
      },
    ],
  },
  {
    id: 'living',
    question: 'How should I live?',
    title: 'The careful step',
    path: 'Jain',
    light: '130,230,170',
    review: unreviewed,
    beats: [
      {
        scene: 'path',
        text: 'Look down. The path you are about to walk is alive: in the soil, the water, the air, more beings than you can count.',
        act: next(),
      },
      {
        scene: 'step',
        text: 'Each of them wants to go on living, as you do. Walk without crushing what you cannot see.',
        hint: 'Hold gently and keep holding. Let go and you stop.',
        act: { kind: 'hold', seconds: 9, label: 'Hold to walk with care' },
      },
      {
        scene: 'bloom',
        text: 'The Jain teachers put it without exceptions: no living being is to be slain, treated with violence, abused, tormented or driven away.',
        act: next(),
      },
      {
        scene: 'bloom',
        text: 'Name, silently, one small harm you can stop doing this week.',
        hint: 'Stay with it.',
        act: { kind: 'still', seconds: 7 },
      },
      {
        scene: 'flame',
        text: 'For a Jain, this care is also how a soul sheds the weight that holds it down.',
        act: next('Open the net'),
      },
    ],
    sources: [
      {
        work: 'Ācārāṅga Sūtra',
        locus: '1.4.2',
        url: 'https://www.wisdomlib.org/jainism/book/acaranga-sutra/d/doc424418.html',
        words:
          'All sorts of living beings should not be slain, nor treated with violence, nor abused, nor tormented, nor driven away.',
        quoted: 'Hermann Jacobi, 1884',
      },
    ],
  },
  {
    id: 'all',
    question: 'What is all this?',
    title: 'Skies upon skies',
    path: 'Sikh',
    light: '175,150,255',
    review: unreviewed,
    beats: [
      {
        scene: 'skies',
        text: 'Worlds below worlds, and hundreds of thousands of skies above skies.',
        act: { kind: 'hold', seconds: 8, label: 'Hold to rise' },
      },
      {
        scene: 'skies',
        text: 'Those who went looking for the edge grew weary. The books count thousands of worlds; the source of them is one.',
        act: { kind: 'hold', seconds: 6, label: 'Hold to rise further' },
      },
      {
        scene: 'endless',
        text: 'If it could be counted it would be written down. The counting runs out first.',
        hint: 'Stop climbing. Be still.',
        act: { kind: 'still', seconds: 7 },
      },
      {
        scene: 'endless',
        text: 'Nānak says: call it great. It alone knows itself.',
        act: next('Open the net'),
      },
    ],
    sources: [
      {
        work: 'Japjī Sāhib, Guru Granth Sāhib',
        locus: 'pauṛī 22, aṅg 5',
        url: 'https://www.igurbani.com/shabad/agyu',
        original: 'ਪਾਤਾਲਾ ਪਾਤਾਲ ਲਖ ਆਗਾਸਾ ਆਗਾਸ ॥',
        words:
          'There are netherworlds beneath netherworlds and hundreds of thousands of skies above skies.',
      },
    ],
  },
];

/** The jewel that doubts them all. No realm yet. */
export const doubter = {
  path: 'Cārvāka',
  words: 'Awareness belongs to the body and ends with it. Show me what you can see.',
  note: 'The Cārvāka books are lost. We know the school mostly from its opponents.',
};

/** Ṛgveda 10.129, Griffith 1896, as in this site's reader. */
export const opening =
  'Darkness there was: at first concealed in darkness this All was indiscriminate chaos.';
export const closing = 'He verily knows it, or perhaps he knows not.';
