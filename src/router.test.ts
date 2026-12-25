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
  ])('round-trips %s', (hash) => expect(format(parse(hash))).toBe(hash));

  it('treats an empty or broken hash as something sensible', () => {
    expect(parse('')).toEqual({ page: 'home' });
    expect(parse('#/journey/abc')).toEqual({ page: 'journey', stop: 1 });
    expect(parse('#/journey/2.7')).toEqual({ page: 'journey', stop: 2 });
    expect(parse('#/journey/-4')).toEqual({ page: 'journey', stop: 1 });
    expect(parse('#/circle/nowhere')).toEqual({ page: 'circle', step: 1 });
  });
});
