import type { World } from '../types';
import { LAST, units } from './model';

const GRETIL =
  'https://gretil.sub.uni-goettingen.de/gretil/corpustei/transformations/html/sa_viSNupurANa-crit.htm';
const edition = 'GRETIL e-text of the critical edition';

const nearest = (at: number) => units[Math.round(at)]!.name;

export const time: World = {
  id: 'time',
  title: 'From a blink to the life of Brahmā',
  short: 'Time',
  native: 'कालः',
  question: 'How long does a creator live, counted in blinks?',
  intro:
    'The Viṣṇu Purāṇa begins its count of time with a blink of the human eye, the nimeṣa. Fifteen blinks make a kāṣṭhā, thirty of those a kalā, and so on up through days, years and ages to the life of Brahmā. Each measure is a simple count of the one below it. Here each measure is a wheel, and each wheel stands at the edge of the next. The largest numbers come from the smallest ones by multiplying, and nothing else.',
  sources: [
    { id: 'vp-units', work: 'Viṣṇu Purāṇa', locus: '1.3.8–10', edition, url: GRETIL },
    { id: 'vp-yugas', work: 'Viṣṇu Purāṇa', locus: '1.3.11–15', edition, url: GRETIL },
    { id: 'vp-manus', work: 'Viṣṇu Purāṇa', locus: '1.3.16–22', edition, url: GRETIL },
    { id: 'vp-night', work: 'Viṣṇu Purāṇa', locus: '1.3.22–25', edition, url: GRETIL },
    { id: 'vp-life', work: 'Viṣṇu Purāṇa', locus: '1.3.5 and 1.3.26–28', edition, url: GRETIL },
    { id: 'vp-seasons', work: 'Viṣṇu Purāṇa', locus: '2.8.69–70', edition, url: GRETIL },
    { id: 'vp-manu-now', work: 'Viṣṇu Purāṇa', locus: '3.1.7', edition, url: GRETIL },
    { id: 'vp-kali', work: 'Viṣṇu Purāṇa', locus: '4.24.32–34', edition, url: GRETIL },
    { id: 'vp-water', work: 'Viṣṇu Purāṇa', locus: '6.3.6–11', edition, url: GRETIL },
    {
      id: 'vp-wilson',
      work: 'Viṣṇu Purāṇa',
      locus: '1.3 (Wilson)',
      edition: 'H. H. Wilson’s English translation, 1840, with his notes on other texts',
      url: 'https://sacred-texts.com/hin/vp/vp037.htm',
    },
    {
      id: 'ss-1',
      work: 'Sūrya Siddhānta',
      locus: '1.11–21',
      edition: 'GRETIL e-text',
      url: 'https://gretil.sub.uni-goettingen.de/gretil/corpustei/transformations/html/sa_sUryasiddhAnta.htm',
    },
  ],
  claims: [
    {
      evidence: 'text',
      text: 'Fifteen blinks make a kāṣṭhā. Thirty kāṣṭhās make a kalā, thirty kalās a muhūrta, and thirty muhūrtas a human day and night.',
      sources: ['vp-units', 'vp-wilson'],
    },
    {
      evidence: 'text',
      text: 'Thirty days make a month of two fortnights. Six months make an ayana, the sun’s half-year. Two of those make a year. The southern half is the gods’ night and the northern half their day.',
      sources: ['vp-units'],
    },
    {
      evidence: 'text',
      text: 'A blink is as long as one short syllable. A nāḍikā, half a muhūrta, is measured with water: a vessel with a hole pierced by a gold pin of four māṣas, four finger-widths long.',
      sources: ['vp-water'],
    },
    {
      evidence: 'text',
      text: 'Two months make a season, and three seasons an ayana.',
      sources: ['vp-seasons'],
    },
    {
      evidence: 'text',
      text: 'The four yugas together last 12,000 years of the gods. Kṛta, Tretā, Dvāpara and Kali have 4,000, 3,000, 2,000 and 1,000. Each has a dawn before it and a dusk after it, a tenth of its length apiece.',
      sources: ['vp-yugas'],
    },
    {
      evidence: 'text',
      text: 'A thousand rounds of the four yugas are one day of Brahmā. Fourteen Manus rule in turn during it, each for a little over 71 rounds.',
      sources: ['vp-yugas', 'vp-manus'],
    },
    {
      evidence: 'text',
      text: 'When his day ends the three worlds burn, and then they are one sea. Brahmā sleeps on the serpent for a night as long as the day, and afterwards creates again.',
      sources: ['vp-night'],
    },
    {
      evidence: 'text',
      text: 'He lives a hundred years of such days and nights. The first half is over. We are in the first day of the second half.',
      sources: ['vp-life'],
    },
    {
      evidence: 'text',
      text: 'The seventh Manu, Vaivasvata, rules now. The Kali yuga began on the day Kṛṣṇa left the earth. When it ends, Kṛta comes again.',
      sources: ['vp-manu-now', 'vp-kali'],
    },
    {
      evidence: 'text',
      text: 'The books differ on the small units. Manu puts 18 blinks in a kāṣṭhā. The Sūrya Siddhānta starts from a breath, with six to a vināḍī, sixty of those to a nāḍī and sixty nāḍīs to a day.',
      sources: ['vp-wilson', 'ss-1'],
    },
    {
      evidence: 'text',
      text: 'The two agree on the large ones. The Sūrya Siddhānta also has 12,000 years of the gods in four yugas, a thousand rounds in Brahmā’s day, and a life of a hundred years.',
      sources: ['ss-1'],
    },
    {
      evidence: 'derived',
      text: 'A day and night is 405,000 blinks. If it is 24 hours, a blink is 0.21 seconds and a muhūrta is 48 minutes.',
      sources: ['vp-units'],
    },
    {
      evidence: 'derived',
      text: 'A year of the gods is 360 human years, since each of our years is one of their days. The yugas are then 1,728,000, 1,296,000, 864,000 and 432,000 years. A round is 4,320,000.',
      sources: ['vp-units', 'vp-yugas'],
    },
    {
      evidence: 'derived',
      text: 'Brahmā’s day is 4,320,000,000 years and his life is 311,040,000,000,000. That is 45,349,632,000,000,000,000,000 blinks.',
      sources: ['vp-yugas', 'vp-life'],
    },
    {
      evidence: 'choice',
      text: 'The Purāṇa gives numbers, and no machine. The wheels, their paintings and their arrangement are ours, and so are the bowl, the lamps, the eye and the small Meru.',
    },
    {
      evidence: 'choice',
      text: 'The wheels aren’t drawn to scale. Each is a little over a third the size of the next, whatever the count between them. The larger ones turn slower by the exact count. The smaller ones would be a blur, so we slowed them.',
    },
    {
      evidence: 'choice',
      text: 'Where there are too many parts for a cell each, a cell stands for an equal share of them. The wheel of the four yugas has a mark for every hundred years of the gods.',
    },
  ],
  controls: [
    {
      kind: 'range',
      id: 'glide',
      label: 'Fall through time',
      min: 0,
      max: LAST,
      step: 0.05,
      initial: 4,
      format: nearest,
    },
  ],
  shot: { position: [0.4, 9.4, 12.2], target: [-0.3, 0.4, -0.1] },
  minDistance: 3,
  maxDistance: 34,
  load: async (ctx) => (await import('./scene')).createTime(ctx),
};
