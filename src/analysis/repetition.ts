import { fisherYates } from '../algorithms/fisherYates';
import type { RandomSource } from '../algorithms/randomGenerator';
import { PERMUTATIONS } from './permutationAnalysis';

export const space = Number(PERMUTATIONS);
export const targetHalf = Math.log(0.5) / Math.log1p(-1 / space);
export const pairHalf = Math.sqrt(2 * space * Math.LN2);

export function targetProbability(n: number, draws: number) {
  return draws === 0 ? 0 : -Math.expm1(draws * Math.log1p(-1 / n));
}

// Exact product for the small decks. At 52! the birthday approximation's
// log error is O(draws³ / n²), negligible until the probability rounds to 1.
export function pairProbability(n: number, draws: number) {
  if (draws < 2) return 0;
  if (draws > n) return 1;
  if (n === space) return -Math.expm1((-draws * (draws - 1)) / (2 * n));
  let logDistinct = 0;
  for (let i = 1; i < draws; i++) logDistinct += Math.log1p(-i / n);
  return -Math.expm1(logDistinct);
}

export function compareDraws(target: number[], draws: number[][]) {
  const seen = new Map<string, number>();
  const pair: number[] = [];
  const matches: number[] = [];
  const photo = target.join(',');
  draws.forEach((deck, index) => {
    const key = deck.join(',');
    if (key === photo) matches.push(index);
    const previous = seen.get(key);
    if (previous === undefined) seen.set(key, index);
    else if (!pair.length) pair.push(previous, index);
  });
  return { pair, matches };
}

export function simulateGroups(target: number[], draws: number, rng: RandomSource, groups = 1000) {
  let pairs = 0;
  let photos = 0;
  for (let i = 0; i < groups; i++) {
    const results = compareDraws(
      target,
      Array.from({ length: draws }, () => fisherYates(target, rng)),
    );
    if (results.pair.length) pairs++;
    if (results.matches.length) photos++;
  }
  return { pairs, photos, groups };
}
