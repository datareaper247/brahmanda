import type { World } from '../types';
import { daysFromNow, formatMoment } from '../shared/clock';

export const sky: World = {
  id: 'sky',
  title: 'The Moon as a clock',
  short: 'Sky',
  native: 'पञ्चाङ्गम्',
  question: 'How do you tell the date from the Moon?',
  intro:
    'The traditional Indian calendar reads two things from the Moon. The first is its angle from the Sun. Every twelve degrees is one tithi, or lunar day, and thirty of them make a month. The second is the part of the sky it is passing through, which is one of 27 equal divisions called nakṣatras. The wheel shows both, using positions calculated for the date on the slider. The inner ring starts at the Sun and fills with light as far as the Moon.',
  sources: [
    {
      id: 'ss-1.27',
      work: 'Sūrya Siddhānta',
      locus: '1.27–28',
      edition: 'Translated by Ebenezer Burgess, 1860',
      url: 'https://www.swaveda.com/texts/surya-siddhanta/1/',
    },
    {
      id: 'ss-2.64',
      work: 'Sūrya Siddhānta',
      locus: '2.64 and 2.66',
      edition: 'Translated by Ebenezer Burgess, 1860',
      url: 'https://www.swaveda.com/texts/surya-siddhanta/2/',
    },
    {
      id: 'ss-14.12',
      work: 'Sūrya Siddhānta',
      locus: '14.12',
      edition: 'Translated by Ebenezer Burgess, 1860',
      url: 'https://www.swaveda.com/texts/surya-siddhanta/14/',
    },
  ],
  claims: [
    {
      evidence: 'text',
      text: 'A tithi is the time in which the Moon gains twelve degrees on the Sun.',
      sources: ['ss-14.12', 'ss-2.64'],
    },
    {
      evidence: 'text',
      text: 'A nakṣatra covers 800 minutes of arc, or 13°20′. Dividing a longitude by 800 tells you which one you are in.',
      sources: ['ss-2.64'],
    },
    {
      evidence: 'text',
      text: 'A sign, or rāśi, is thirty degrees. Twelve of them make the circle, which is complete at the end of the nakṣatra Revatī.',
      sources: ['ss-1.27'],
    },
    {
      evidence: 'derived',
      text: 'At 12° each, a month has thirty tithis. At 13°20′ each, the circle has 27 nakṣatras.',
    },
    {
      evidence: 'derived',
      text: 'Sun and Moon positions come from a modern ephemeris, astronomy-engine, for the centre of the Earth. The text has its own older methods, which give slightly different answers.',
    },
    {
      evidence: 'choice',
      text: 'The starry zero point is the Lahiri value, taken as 23.857° at the start of 2000 and moved with precession. That is good to about a hundredth of a degree. Other traditions use other values, and near a boundary the nakṣatra can differ.',
    },
    {
      evidence: 'choice',
      text: 'A printed calendar usually names a day by the tithi running at local sunrise. This page gives the tithi at the moment shown, in UTC, so the two can differ.',
    },
    {
      evidence: 'choice',
      text: 'The instrument, its flowers and lattices, and every colour are ours. The Sun and Moon are drawn huge and close. Only their directions are to scale. The Moon is lit from the Sun’s true direction, so you see its phase as Earth does only from near the centre.',
    },
  ],
  controls: [
    {
      kind: 'range',
      id: 'days',
      label: 'Moment',
      min: -30,
      max: 30,
      step: 0.25,
      initial: 0,
      format: (days) => formatMoment(daysFromNow(days)),
    },
    {
      kind: 'choice',
      id: 'view',
      label: 'Where you stand',
      options: [
        { value: 'above', label: 'Above the wheel' },
        { value: 'inside', label: 'Inside it' },
      ],
      initial: 'above',
    },
    {
      kind: 'choice',
      id: 'zero',
      label: 'Count the nakṣatras from',
      options: [
        { value: 'sidereal', label: 'The stars' },
        { value: 'tropical', label: 'The equinox' },
      ],
      initial: 'sidereal',
    },
  ],
  shot: { position: [0, 11.4, 14.1], target: [0, 0.1, 0.35] },
  minDistance: 1.4,
  maxDistance: 45,
  load: async (ctx) => (await import('./scene')).createSky(ctx),
};
