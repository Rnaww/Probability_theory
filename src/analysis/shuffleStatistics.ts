import { analyzeDeck, orderedDeck } from './sequenceAnalysis';
import { riffleShuffle } from '../algorithms/riffleShuffle';
import { fisherYates } from '../algorithms/fisherYates';
import type { RandomSource } from '../algorithms/randomGenerator';
export interface Summary {
  meanRising: number;
  meanAdjacency: number;
  histogram: number[];
}
export interface BatchResult {
  simulationCount: number;
  completedAt: string;
  gsr: Summary[];
  baseline: Summary;
}
export interface Accumulator {
  count: number;
  rising: number;
  adjacency: number;
  histogram: number[];
}
export const accumulator = (): Accumulator => ({
  count: 0,
  rising: 0,
  adjacency: 0,
  histogram: Array(53).fill(0),
});
export function accumulate(acc: Accumulator, deck: readonly number[]) {
  const metrics = analyzeDeck(deck);
  acc.count++;
  acc.rising += metrics.risingSequences;
  acc.adjacency += metrics.adjacencyRetention;
  acc.histogram[metrics.risingSequences]++;
}
export const summarize = (acc: Accumulator): Summary => ({
  meanRising: acc.rising / acc.count,
  meanAdjacency: acc.adjacency / acc.count,
  histogram: acc.histogram,
});
export function simulateTrajectory(gsr: Accumulator[], baseline: Accumulator, rng: RandomSource) {
  let deck = orderedDeck();
  accumulate(gsr[0], deck);
  for (let k = 1; k <= 12; k++) {
    deck = riffleShuffle(deck, rng);
    accumulate(gsr[k], deck);
  }
  accumulate(baseline, fisherYates(orderedDeck(), rng));
}
