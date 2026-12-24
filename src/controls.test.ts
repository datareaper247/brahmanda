import { expect, it } from 'vitest';
import { fromParam } from './controls';
import type { Control } from './worlds/types';

const range: Control = { kind: 'range', id: 'r', label: '', min: 0, max: 10, step: 1, initial: 4 };
const choice: Control = {
  kind: 'choice',
  id: 'c',
  label: '',
  options: [
    { value: 'a', label: 'A' },
    { value: 'b', label: 'B' },
  ],
  initial: 'a',
};

it('clamps numbers and ignores junk', () => {
  expect(fromParam(range, '99')).toBe(10);
  expect(fromParam(range, '2.6')).toBe(3);
  expect(fromParam(range, '')).toBe(4);
  expect(fromParam(range, 'NaN')).toBe(4);
  expect(fromParam(range, undefined)).toBe(4);
});

it('accepts only listed choices', () => {
  expect(fromParam(choice, 'b')).toBe('b');
  expect(fromParam(choice, '<script>')).toBe('a');
});
