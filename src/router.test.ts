import { describe, expect, it } from 'vitest';
import { format, parse } from './router';

describe('router', () => {
  it.each([
    '#/',
    '#/journey/3',
    '#/rings',
    '#/rings?text=vishnu&scale=doubling',
    '#/e/zero',
    '#/thread',
    '#/thread/counting/2',
    '#/sayings',
    '#/library',
    '#/circle',
    '#/circle/4',
    '#/traditions',
    '#/traditions?family=shaiva&now=living',
    '#/tradition/advaita',
    '#/compare',
    '#/compare/advaita+madhyamaka',
    '#/compare/advaita+madhyamaka+digambara?q=real',
    '#/compare?q=self&family=shaiva',
  ])('round-trips %s', (hash) => expect(format(parse(hash))).toBe(hash));

  it('treats an empty or broken hash as something sensible', () => {
    expect(parse('')).toEqual({ page: 'home' });
    expect(parse('#/journey/abc')).toEqual({ page: 'journey', stop: 1 });
    expect(parse('#/journey/2.7')).toEqual({ page: 'journey', stop: 2 });
    expect(parse('#/journey/-4')).toEqual({ page: 'journey', stop: 1 });
    expect(parse('#/circle/nowhere')).toEqual({ page: 'circle', step: 1 });
    expect(parse('#/tradition')).toEqual({ page: 'traditions', params: {} });
  });

  it('reads each tradition to compare once, however the link was mangled', () => {
    const ids = (hash: string) => (parse(hash) as { ids: string[] }).ids;
    expect(ids('#/compare/a+b+a+c+d+e')).toEqual(['a', 'b', 'c', 'd', 'e']);
    expect(ids('#/compare/a%2Bb%20c')).toEqual(['a', 'b', 'c']);
  });
});
