import type { World } from '../types';
import { members, STEPS } from './model';

const edition = 'S. C. Vidyabhusana’s English translation, 1913, with his explanations';
const VIDYABHUSANA =
  'https://archive.org/stream/TheNyayaSutrasOfGotama/Vidyabhusana_Nyaya-Sutras_1913_djvu.txt';
const GRETIL = 'https://gretil.sub.uni-goettingen.de/gretil/corpustei/transformations/html/';

export const reason: World = {
  id: 'reason',
  title: 'Fire on the hill',
  short: 'Reason',
  native: 'न्यायः',
  question: 'How do you prove a thing that nobody can see?',
  intro:
    'Nyāya is the school of reasoning. Its root text, the Nyāyasūtra, sets out an argument in five members: a claim, a reason, an example, an application and a conclusion. The best-known case has smoke rising from a hill. Nobody has seen the fire. But smoke comes with fire in every kitchen, and a lake, which has no fire, has no smoke. The hill has smoke, so the hill has fire. Change the reason and see where the argument breaks.',
  sources: [
    { id: 'ns-means', work: 'Nyāyasūtra', locus: '1.1.3–5', edition, url: VIDYABHUSANA },
    { id: 'ns-members', work: 'Nyāyasūtra', locus: '1.1.32–39', edition, url: VIDYABHUSANA },
    { id: 'ns-faults', work: 'Nyāyasūtra', locus: '1.2.4–9', edition, url: VIDYABHUSANA },
    {
      id: 'ns-skt',
      work: 'Nyāyasūtra',
      locus: '1.1–1.2 (Sanskrit)',
      edition: 'GRETIL e-text',
      url: `${GRETIL}sa_gautama-nyAyasUtra.htm`,
    },
    {
      id: 'ts-proof',
      work: 'Tarkasaṃgraha',
      locus: '44–51',
      edition: 'Annaṃbhaṭṭa’s handbook, GRETIL e-text',
      url: `${GRETIL}sa_annaMbhatta-tarkasaMgraha.htm`,
    },
    {
      id: 'ts-faults',
      work: 'Tarkasaṃgraha',
      locus: '52–56',
      edition: 'Annaṃbhaṭṭa’s handbook, GRETIL e-text',
      url: `${GRETIL}sa_annaMbhatta-tarkasaMgraha.htm`,
    },
    {
      id: 'sep',
      work: 'Stanford Encyclopedia of Philosophy',
      locus: '“Analytic Philosophy in Early Modern India”, section 8',
      edition: 'Jonardon Ganeri',
      url: 'https://plato.stanford.edu/entries/early-modern-india/',
    },
  ],
  claims: [
    {
      evidence: 'text',
      text: 'There are four means of knowing: perception, inference, comparison and testimony. Inference depends on an earlier perception.',
      sources: ['ns-means', 'ns-skt'],
    },
    {
      evidence: 'text',
      text: 'An argument has five members: proposition, reason, example, application and conclusion. The proposition states what is to be proved. The conclusion states it again once the reason has been given.',
      sources: ['ns-members', 'ns-skt'],
    },
    {
      evidence: 'text',
      text: 'An example may agree with the thing to be proved or differ from it. The application says “so is this”, or “this is not so”.',
      sources: ['ns-members', 'ns-skt'],
    },
    {
      evidence: 'text',
      text: 'The explanation printed with these sūtras argues that sound isn’t eternal, because it is produced, like a pot. The sūtras name the members and give no example of their own.',
      sources: ['ns-members', 'ns-skt'],
    },
    {
      evidence: 'text',
      text: 'The Tarkasaṃgraha, a much later handbook, sets out the five members with the hill, the smoke and the kitchen. It gives the great lake as the case that differs: where there is no fire there is no smoke.',
      sources: ['ts-proof', 'sep'],
    },
    {
      evidence: 'text',
      text: 'The Nyāyasūtra lists five kinds of false reason: the erratic, the contradictory, the one that only repeats the question, the unproved and the mistimed.',
      sources: ['ns-faults', 'ns-skt'],
    },
    {
      evidence: 'text',
      text: '“The hill has fire because it can be known” is the handbook’s own case of an erratic reason. A lake can be known too, and has no fire.',
      sources: ['ts-faults'],
    },
    {
      evidence: 'text',
      text: 'Fire doesn’t prove smoke. A red-hot iron ball has fire and no smoke. Fire smokes when it meets damp fuel, so the damp fuel is a hidden condition.',
      sources: ['ns-members', 'ts-faults'],
    },
    {
      evidence: 'text',
      text: 'Later writers call the tie between smoke and fire vyāpti, pervasion: wherever there is smoke, there is fire.',
      sources: ['ts-proof', 'sep'],
    },
    {
      evidence: 'derived',
      text: 'The reason “mist” is our staging of a doubt noted beside sūtra 1.1.32, that what you call smoke may be only vapour. We count it as an unproved reason: smoke on the hill would itself need proving.',
      sources: ['ns-members', 'ns-faults'],
    },
    {
      evidence: 'derived',
      text: 'We use the hill and not the pot because it can be drawn. It is the later standard example, and the word vyāpti doesn’t occur in the e-text of the sūtras used here.',
      sources: ['ns-skt', 'ts-proof'],
    },
    {
      evidence: 'choice',
      text: 'The threads and the window in the hill are ours. In the argument nobody ever sees the fire. It opens here to mark the moment when it is known.',
    },
    {
      evidence: 'choice',
      text: 'The house, the pots, the trees, the lotuses, the Moon, the ranges and all the colours are ours. So are the shape of the hill and the places of the kitchen, the lake and the iron.',
    },
  ],
  controls: [
    {
      kind: 'range',
      id: 'member',
      label: 'Lay the argument',
      min: 1,
      max: STEPS,
      step: 1,
      initial: 1,
      format: (value) => `${value} of ${STEPS}, ${members[value - 1]?.gloss ?? ''}`,
    },
    {
      kind: 'choice',
      id: 'reason',
      label: 'Argue from',
      options: [
        { value: 'smoke', label: 'Smoke' },
        { value: 'mist', label: 'Mist' },
        { value: 'knowable', label: 'Knowable' },
        { value: 'fire', label: 'Fire' },
      ],
      initial: 'smoke',
    },
  ],
  shot: { position: [-0.4, 3.7, 14.9], target: [0, 3.05, 0] },
  minDistance: 3.5,
  maxDistance: 34,
  load: async (ctx) => (await import('./scene')).createReason(ctx),
};
