import { expect, test } from 'vitest';
import {
  compareDraws,
  targetProbability,
  pairProbability,
  pairHalf,
  targetHalf,
  space,
} from '../src/analysis/repetition';
test('a photo match is independent of the definition of a pair', () => {
  const photo = [1, 2, 3],
    other = [2, 3, 1];
  expect(compareDraws(photo, [photo])).toEqual({ matches: [0], pair: [] });
  expect(compareDraws(photo, [other, other])).toEqual({ matches: [], pair: [0, 1] });
  expect(compareDraws(photo, [other, photo, photo])).toEqual({ matches: [1, 2], pair: [1, 2] });
});
test('compare small deck probabilities with all 6^4 possible logs', () => {
  let fixed = 0,
    pair = 0;
  for (let i = 0; i < 6 ** 4; i++) {
    const values = i.toString(6).padStart(4, '0');
    if (values.includes('0')) fixed++;
    if (new Set(values).size < 4) pair++;
  }
  expect(targetProbability(6, 4)).toBeCloseTo(fixed / 6 ** 4, 12);
  expect(pairProbability(6, 4)).toBeCloseTo(pair / 6 ** 4, 12);
  expect(pairProbability(6, 7)).toBe(1);
  expect(pairProbability(120, 1)).toBe(0);
});
test('tiny probabilities do not underflow and thresholds are distinct', () => {
  expect(targetProbability(space, 1) * space).toBeCloseTo(1, 12);
  expect(pairProbability(space, 2) * space).toBeCloseTo(1, 12);
  expect(pairProbability(space, pairHalf)).toBeCloseTo(0.5, 12);
  expect(targetProbability(space, targetHalf)).toBeCloseTo(0.5, 12);
  expect(targetHalf / pairHalf).toBeGreaterThan(1e33);
});
