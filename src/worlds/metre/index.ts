import type { World } from '../types';

const kulkarni = {
  work: 'Chandaḥśāstra',
  edition: 'Sūtras quoted and worked through by Amba Kulkarni, arXiv math/0703658',
  url: 'https://arxiv.org/pdf/math/0703658',
};

const singh = {
  edition:
    'Parmanand Singh, “The so-called Fibonacci numbers in ancient and medieval India”, Historia Mathematica 12, 1985',
  url: 'https://courses.cs.cornell.edu/cs2110/2017fa/L25-Fibonacci/Singh-so-called-Fibs.pdf',
};

export const metre: World = {
  id: 'metre',
  title: 'Counting every rhythm',
  short: 'Metre',
  native: 'छन्दःशास्त्रम्',
  question: 'How many ways can eight syllables fall?',
  intro:
    'A Sanskrit syllable is light, laghu, or heavy, guru. Piṅgala’s book on metre ends by asking what patterns are possible. It gives a way to write them all in order, to find the pattern in any row, to find the row of any pattern, and to know how many there are without writing any. Later writers counted by time as well, a light syllable lasting one mātrā and a heavy one two, and the totals ran 1, 2, 3, 5, 8, 13. The wheel is the list, with a spoke for each pattern. The stepped table above it is the meru, which sorts them.',
  sources: [
    { ...kulkarni, id: 'prastara', locus: '8.20–23' },
    { ...kulkarni, id: 'nasta', locus: '8.24–27' },
    { ...kulkarni, id: 'sankhya', locus: '8.28–31' },
    {
      id: 'shah',
      work: 'Chandaḥśāstra',
      locus: '8.34–35, with Halāyudha’s commentary',
      edition: 'Jayant Shah, “A History of Piṅgala’s Combinatorics”',
      url: 'https://sanskrit.uohyd.ac.in/Algorithms_in_Ancient_India/Material/Pingala.pdf',
    },
    { ...singh, id: 'virahanka', work: 'Virahāṅka', locus: 'on mātrā metres' },
    { ...singh, id: 'hemacandra', work: 'Hemacandra', locus: 'Chandonuśāsana' },
    {
      id: 'gayatri',
      work: 'Ṛgveda',
      locus: 'a Gāyatrī verse to Indra, scanned',
      edition: 'Vedic metre, Wikipedia',
      url: 'https://en.wikipedia.org/wiki/Vedic_metre',
    },
  ],
  claims: [
    {
      evidence: 'text',
      text: 'Piṅgala’s sūtras build the list of patterns, the prastāra, one syllable at a time. The heavy syllable is written first, so the first row is all heavy and the last all light.',
      sources: ['prastara'],
    },
    {
      evidence: 'text',
      text: 'Two more rules convert between them. Naṣṭa finds the pattern of a lost row by halving its number. Uddiṣṭa finds the row of a pattern by doubling.',
      sources: ['nasta'],
    },
    {
      evidence: 'text',
      text: 'Saṅkhyā gives the number of patterns by halving the length and then doubling and squaring, which comes to two multiplied by itself once for each syllable.',
      sources: ['sankhya'],
    },
    {
      evidence: 'text',
      text: 'The table of squares is in Halāyudha’s commentary, of the 10th century. It begins with one square, puts two below it extending half way on both sides, and fills each square with the sum of the two above.',
      sources: ['shah'],
    },
    {
      evidence: 'text',
      text: 'Piṅgala’s own words at that point are only “next, full”. Halāyudha reads them as the meru. Jayant Shah reads them as a rule for doubling.',
      sources: ['shah'],
    },
    {
      evidence: 'text',
      text: 'Virahāṅka, between about 600 and 800, says the number of variations comes from putting together those of the two earlier metres.',
      sources: ['virahanka'],
    },
    {
      evidence: 'text',
      text: 'Hemacandra, about 1150, says to add the last number and the one before it, and lists 1, 2, 3, 5, 8, 13, 21, 34.',
      sources: ['hemacandra'],
    },
    {
      evidence: 'text',
      text: 'A Gāyatrī verse has three lines of eight syllables. The last four of a line tend to run light, heavy, light, heavy.',
      sources: ['gayatri'],
    },
    {
      evidence: 'derived',
      text: 'The numbers match two that Europe named later. The meru is the same table as Pascal’s triangle, and Hemacandra’s series is the one called after Fibonacci. The list works like counting in binary, with the digits reversed. These are modern comparisons.',
      sources: ['prastara', 'hemacandra'],
    },
    {
      evidence: 'derived',
      text: 'The patterns lasting a given time lie along a slope of the meru, not along a row. We worked that out from the two lists and it isn’t quoted from a text.',
    },
    {
      evidence: 'derived',
      text: 'The row numbers of the verse come from applying uddiṣṭa to its scansion. The last syllable of the third line is short, and the source counts it as heavy before the pause.',
      sources: ['nasta', 'gayatri'],
    },
    {
      evidence: 'choice',
      text: 'The texts write the list down a page. We laid it round a wheel, with the first syllable on the rim and neighbouring rows sharing a petal where they agree.',
    },
    {
      evidence: 'choice',
      text: 'Red for heavy, ivory for light, the lamps, the gold and the size of everything are ours. So is the pace of the verse. We stop at eight syllables, and the method doesn’t.',
    },
  ],
  controls: [
    {
      kind: 'choice',
      id: 'count',
      label: 'Count patterns by',
      options: [
        { value: 'syllables', label: 'Syllables' },
        { value: 'duration', label: 'Duration' },
        { value: 'verse', label: 'One verse' },
      ],
      initial: 'syllables',
    },
    { kind: 'range', id: 'n', label: 'Length', min: 1, max: 8, step: 1, initial: 8 },
  ],
  shot: { position: [0, 9, 19.4], target: [0, 1.1, 1] },
  minDistance: 5,
  maxDistance: 56,
  load: async (ctx) => (await import('./scene')).createMetre(ctx),
};
