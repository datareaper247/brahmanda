import { expect, it } from 'vitest';
import type { Tradition } from '../traditions/types';
import { findable, fold, search } from './search';
import type { Entry } from './types';

const make = (id: string, name: string, native: string, gloss = ''): Entry => ({
  id,
  name,
  native,
  kind: 'idea',
  realm: 'x',
  sutra: '',
  gloss: [gloss],
  sources: [],
});
const list = [
  make('shiva', 'Śivasūtra', 'शिवसूत्र'),
  make('rta', 'Ṛta', 'ऋत', 'the order of things'),
  make('zero', 'Śūnya', 'शून्य', 'nothing, and the numeral for it'),
];

it('meets people halfway on spelling', () => {
  expect(fold('Śivasūtra')).toBe(fold('Shivasutra'));
  expect(search(list, 'shiva')[0]?.id).toBe('shiva');
  expect(search(list, 'rita')[0]?.id).toBe('rta');
  expect(search(list, 'sunya')[0]?.id).toBe('zero');
  expect(fold('sankhya')).toBe(fold('Sāṃkhya'));
});

it('finds by script and by meaning, and ranks names first', () => {
  expect(search(list, 'शून्य')[0]?.id).toBe('zero');
  expect(search(list, 'order').map((e) => e.id)).toEqual(['rta']);
  expect(search(list, 'xyzzy')).toEqual([]);
  expect(search(list, 'order xyzzy')).toEqual([]);
  expect(search(list, 'xyzzy order')).toEqual([]);
  expect(search(list, '  ')).toEqual([]);
});

it('ranks traditions among entries, and finds them by teacher', () => {
  const trika = findable({
    id: 'trika',
    name: 'Trika',
    where: 'Kashmir',
    when: '',
    line: '',
    account: [],
    teachers: [{ name: 'Abhinavagupta' }],
    texts: [],
  } as unknown as Tradition);
  const all = [...list, trika];
  expect(search(all, 'trika')[0]).toBe(trika);
  expect(search(all, 'abhinavagupta')).toEqual([trika]);
});
