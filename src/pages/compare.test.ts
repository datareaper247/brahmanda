import { expect, it } from 'vitest';
import { tradition } from '../traditions';
import { comparison, shownIn, starters, titleOf } from './compare';

it('suggests only comparisons that can be made', () => {
  for (const { ids, title } of starters)
    for (const id of ids) expect(tradition(id), `${title}: ${id}`).toBeDefined();
});

it('makes sense of what the address asks for', () => {
  expect(comparison([], {})).toEqual({ ids: [], q: undefined });
  expect(comparison([], { family: 'shaiva' })).toEqual({ ids: [], q: 'real', family: 'shaiva' });
  expect(comparison([], { q: 'self', family: 'nobody' })).toMatchObject({ family: 'all' });
  expect(comparison(['nobody'], { q: 'nonsense' })).toEqual({ ids: [], q: undefined });
  const many = ['nobody', 'advaita', 'trika', 'krama', 'nyaya', 'yoga'];
  expect(comparison(many, {}).ids).toEqual(['advaita', 'trika', 'krama', 'nyaya']);
  const two = comparison(['advaita', 'madhyamaka'], { q: 'self', family: 'shaiva' });
  expect(two).toEqual({ ids: ['advaita', 'madhyamaka'], q: 'self' });
  expect(titleOf(two)).toContain(' and ');
  expect(shownIn(two)).toEqual(['advaita', 'madhyamaka']);
});
