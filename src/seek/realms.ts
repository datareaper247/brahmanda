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
  lang?: string;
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
  staging: string;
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
        text: 'At a sacrifice, Nachiketa watches his father give away cows that have given their last milk. Three times he asks who will receive him. His father, angry, gives him to Death.',
        act: next(),
      },
      {
        scene: 'door',
        text: 'The boy takes him at his word. He waits at Death’s house for three nights without food.',
        hint: 'Wait with him. Be still.',
        act: { kind: 'still', seconds: 6 },
      },
      {
        scene: 'wishes',
        text: 'One wish for each night. First, Nachiketa asks to come home to a father whose anger has cooled. Then he asks Death to teach him the fire sacrifice that leads to heaven.',
        act: next('Ask the third'),
      },
      {
        scene: 'question',
        text: 'Does a person still exist after death? This is his third question. Death tells him even the gods have doubted it and urges him to choose another wish.',
        act: next(),
      },
      {
        scene: 'gold',
        text: 'Death offers gold, elephants, horses. A kingdom. As many harvests as the boy could wish to see.',
        hint: 'Do not reach for any of it. Take your hands away.',
        act: { kind: 'still', seconds: 7 },
      },
      {
        scene: 'clear',
        text: 'Even a whole lifetime is short. Nachiketa gives up the horses, the dancing and the songs. He asks once more what lies beyond death.',
        act: next('Hear the answer'),
      },
      {
        scene: 'chariot',
        text: 'Death asks him to picture a chariot. The body is the chariot. The self rides in it. The intellect drives, the mind is the reins and the senses are the horses.',
        hint: 'With each release, the horses settle.',
        act: { kind: 'breathe', cycles: 3 },
      },
      {
        scene: 'lamp',
        text: 'And the one who rides? In this teaching, the knowing self was never born. Even when the body is killed, the self does not die.',
        act: next('Open the net'),
      },
    ],
    staging:
      'Waiting, breathing and the lamp are our staging. We return to an earlier verse about the self after the chariot scene.',
    sources: [
      {
        work: 'Kaṭha Upaniṣad',
        locus: '1.1.1–29 · F. Max Müller',
        url: 'https://en.wikisource.org/wiki/Sacred_Books_of_the_East/Volume_15/Katha-upanishad',
        words:
          'Three nights without food earn Nachiketa three wishes. In 1.1.26–29 he refuses passing pleasures and asks again about death.',
      },
      {
        work: 'Kaṭha Upaniṣad',
        locus: '1.3.3–6 · Sanskrit',
        url: 'https://sanskritdocuments.org/doc_upanishhat/katha.html',
        original: 'ātmānaṃ rathinaṃ viddhi śarīraṃ ratham eva tu',
        lang: 'sa-Latn',
        words:
          'The self rides in the body as in a chariot. With understanding and a steady mind, the senses respond like well-trained horses.',
      },
      {
        work: 'Kaṭha Upaniṣad',
        locus: '1.2.18 · F. Max Müller',
        url: 'https://en.wikisource.org/wiki/Sacred_Books_of_the_East/Volume_15/Katha-upanishad',
        words: 'The death of the body does not destroy the self.',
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
        text: 'After twelve years of study, Śvetaketu comes home proud. His father asks if he sought the teaching by which even the unheard becomes heard.',
        act: next(),
      },
      {
        scene: 'salt',
        text: 'His father asks him to leave a lump of salt in water overnight.',
        act: { kind: 'hold', seconds: 5, label: 'Hold to let the night pass' },
      },
      {
        scene: 'dissolved',
        text: 'In the morning his father asks for the salt. Śvetaketu reaches in. His hand comes up empty.',
        act: {
          kind: 'tap',
          label: 'Taste the water',
          answers: ['From the top: salty.', 'From the middle: salty.', 'From the bottom: salty.'],
        },
      },
      {
        scene: 'dissolved',
        text: 'Where is the salt? In every drop, though he cannot see it. His father says the self is here in just this way.',
        act: next(),
      },
      {
        scene: 'mirror',
        text: 'His father names that subtle essence the self of all things. You are that, Śvetaketu.',
        hint: 'Our way of lingering over the words · tat … tvam … asi.',
        act: { kind: 'breathe', cycles: 3 },
      },
      {
        scene: 'flame',
        text: 'Śvetaketu asks his father to explain it again. His father agrees.',
        act: next('Open the net'),
      },
    ],
    staging:
      'We made the night a timed hold and paired the words with breathing. The passage gives no breathing exercise.',
    sources: [
      {
        work: 'Chāndogya Upaniṣad',
        locus: '6.1.1–3',
        url: 'https://www.wisdomlib.org/hinduism/book/chandogya-upanishad-shankara-bhashya/d/doc1145304.html',
        words: 'Śvetaketu returns at twenty-four. His father questions him about his education.',
      },
      {
        work: 'Chāndogya Upaniṣad',
        locus: '6.13.1–2',
        url: 'https://www.wisdomlib.org/hinduism/book/chandogya-upanishad-english/d/doc239320.html',
        words: 'The salt is invisible, yet the water tastes salty at the top, middle and bottom.',
      },
      {
        work: 'Chāndogya Upaniṣad',
        locus: '6.13.3',
        url: 'https://www.wisdomlib.org/hinduism/book/chandogya-upanishad-english/d/doc239321.html',
        original: 'tat tvam asi',
        lang: 'sa-Latn',
        words: 'You are that. Śvetaketu asks to hear the teaching again.',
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
        text: 'Kisā Gotamī’s little son has died. She carries him from door to door, begging for medicine.',
        act: next(),
      },
      {
        scene: 'city',
        text: 'The Buddha sends her for a mustard seed. It must come from a house where no one has ever died.',
        act: {
          kind: 'tap',
          label: 'Knock at a door',
          answers: [
            'The first household has lost more people than anyone can count.',
            'She carries her question to a second house.',
            'At the third, she knows how it will be throughout the city.',
          ],
        },
      },
      {
        scene: 'lamps',
        text: 'She finds no such house. She carries her son to the charnel ground and covers him. No family is spared this loss.',
        hint: 'Breathe with her.',
        act: { kind: 'breathe', cycles: 3 },
      },
      {
        scene: 'lamps',
        text: 'She goes back to the Buddha and asks to join his nuns. In time she is counted among the awakened.',
        act: next('Open the net'),
      },
    ],
    staging:
      'The three doors follow the commentary. We added the lamps and breathing. The seed story is in the commentary, separate from the verses themselves.',
    sources: [
      {
        work: 'Commentary on the Therīgāthā',
        locus: '10.1 · translated by Andrew Olendzki',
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
        text: 'Look down. A seed, a blade of grass, a small creature crossing the path. Where will you put your foot?',
        act: next(),
      },
      {
        scene: 'step',
        text: 'A traveller sees living things in the road ahead. There is a clear path to one side.',
        hint: 'Hold gently and keep holding. Let go and you stop.',
        act: { kind: 'hold', seconds: 9, label: 'Hold to walk with care' },
      },
      {
        scene: 'bloom',
        text: 'The Ācārāṅga asks us to consider how we feel about pain. Other beings fear it too. Spare them harm.',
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
        text: 'The next lesson connects the choice to turn away from cruelty with letting go of karma.',
        act: next('Open the net'),
      },
    ],
    staging:
      'The walking instructions address monks and nuns. We added the press to walk and the weekly reflection.',
    sources: [
      {
        work: 'Ācārāṅga Sūtra',
        locus: '2.3.1 §§6–7',
        url: 'https://sacred-texts.com/book/jaina-sutras-part-i/book-ii-lecture-3-lesson-1',
        words: 'Look ahead and take a clear side path around living beings when one is available.',
      },
      {
        work: 'Ācārāṅga Sūtra',
        locus: '1.4.2 §§5–6 · excerpt from §5',
        url: 'https://sacred-texts.com/book/jaina-sutras-part-i/book-i-lecture-4-lesson-2',
        words:
          'All sorts of living beings should not be slain, nor treated with violence, nor abused, nor tormented, nor driven away.',
        quoted: 'Hermann Jacobi, 1884',
      },
      {
        work: 'Ācārāṅga Sūtra',
        locus: '1.4.3 §1',
        url: 'https://sacred-texts.com/book/jaina-sutras-part-i/book-i-lecture-4-lesson-3',
        words: 'Abstaining from cruelty helps one relinquish karma.',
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
        text: 'The verse recalls the Vedas. Those who search for the farthest edge grow weary.',
        act: { kind: 'hold', seconds: 6, label: 'Hold to rise further' },
      },
      {
        scene: 'endless',
        text: 'Who could write the whole account? A lifetime would run out before the count was done.',
        hint: 'Stop climbing. Be still.',
        act: { kind: 'still', seconds: 7 },
      },
      {
        scene: 'endless',
        text: 'Guru Nānak turns from counting to praise. The One alone knows the One.',
        act: next('Open the net'),
      },
    ],
    staging:
      'The rising rings and the pause are a way to picture scale. The stanza is about the limits of counting. No Guru is pictured here.',
    sources: [
      {
        work: 'Japjī Sāhib, Guru Granth Sāhib',
        locus: 'pauṛī 22, aṅg 5 · opening line',
        url: 'https://www.srigranth.org/servlet/gurbani.gurbani?Action=Page&Param=5',
        lang: 'pa-Guru',
        original: 'ਪਾਤਾਲਾ ਪਾਤਾਲ ਲਖ ਆਗਾਸਾ ਆਗਾਸ ॥',
        words:
          'There are netherworlds beneath netherworlds and hundreds of thousands of skies above skies.',
      },
    ],
  },
];

export const doubter: Source = {
  work: 'Cārvāka',
  locus: 'Monima Chadha, Personhood in Classical Indian Philosophy §2.3',
  url: 'https://plato.stanford.edu/entries/personhood-india/',
  words: 'Consciousness arises in the living body. When that body dies, the person ends.',
};

export const opening = 'Darkness there was: at first concealed in darkness …';
export const closing = '… he verily knows it, or perhaps he knows not.';
