import type { World } from '../types';
import { FIRST_DAY, formatDate, LAST_DAY } from './dates';

export const mars: World = {
  id: 'mars',
  title: 'Mars turns back',
  short: 'Mars',
  native: 'वक्रगतिः',
  question: 'Why does Mars stop, go backwards, and then carry on?',
  intro:
    'Most nights Mars creeps eastward against the stars. About every 26 months it slows, stops, runs west for nine to twelve weeks, then turns again. The Sanskrit word for this is vakra, crooked. Mars itself never reverses. Earth is on the faster, inner track, and as we overtake, our line of sight swings back. The next time is from 10 January to 1 April 2027. Move the date and watch where the line from Earth through Mars lands.',
  sources: [
    {
      id: 'ss-2.12',
      work: 'Sūrya Siddhānta',
      locus: '2.12–13',
      edition: 'Translated by Ebenezer Burgess, 1860',
      url: 'https://www.swaveda.com/texts/surya-siddhanta/2/',
    },
    {
      id: 'ss-2.1',
      work: 'Sūrya Siddhānta',
      locus: '2.1–5 and 2.51–55',
      edition: 'Translated by Ebenezer Burgess, 1860',
      url: 'https://www.swaveda.com/texts/surya-siddhanta/2/',
    },
  ],
  claims: [
    {
      evidence: 'text',
      text: 'Planets have eight kinds of motion. Vakra, retrograde, is the first on the list.',
      sources: ['ss-2.12'],
    },
    {
      evidence: 'text',
      text: 'The text’s own cause is different from the one drawn here. Unseen forms of Time, stationed in the zodiac, pull each planet by cords of air. When a planet is far from its conjunction the cords go slack and it runs backwards.',
      sources: ['ss-2.1'],
    },
    {
      evidence: 'derived',
      text: 'The Sun-centred explanation is modern. Positions come from astronomy-engine, a present-day ephemeris.',
    },
    {
      evidence: 'derived',
      text: 'From Earth, Mars stops on 10 January 2027 and again on 1 April 2027. It stands opposite the Sun on 19 February.',
    },
    {
      evidence: 'derived',
      text: 'Seen from a fixed Earth, fifteen years of the same positions trace a rosette, with a loop for every time Earth overtakes.',
    },
    {
      evidence: 'choice',
      text: 'The nakṣatras are really so far off that a line from Earth and a line from the Sun would meet them at the same place. The band here is close, so beyond Mars the sightline bends a little to end where Mars truly appears.',
    },
    {
      evidence: 'choice',
      text: 'On the band, the north-south part of the path is stretched between two and four times so that the loop opens up. The Sun and planets are drawn far too large.',
    },
    {
      evidence: 'choice',
      text: 'The painted band, the colours and the glow are ours. The nakṣatras are counted from the Lahiri zero point.',
    },
  ],
  controls: [
    {
      kind: 'range',
      id: 'day',
      label: 'Date',
      min: FIRST_DAY,
      max: LAST_DAY,
      step: 1,
      initial: 62,
      format: formatDate,
    },
    {
      kind: 'choice',
      id: 'view',
      label: 'What stands still',
      options: [
        { value: 'sun', label: 'The Sun, from above' },
        { value: 'earth', label: 'The Earth' },
      ],
      initial: 'sun',
    },
  ],
  shot: { position: [0, 7.2, 9.4], target: [0, 0.6, -2.3] },
  minDistance: 2,
  maxDistance: 45,
  load: async (ctx) => (await import('./scene')).createMars(ctx),
};
