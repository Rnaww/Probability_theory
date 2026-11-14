import { describe, it, expect } from 'vitest';
import { riffleShuffle } from '../src/algorithms/riffleShuffle';
import { perfectOutShuffle, outPosition } from '../src/algorithms/perfectOutShuffle';
import { fisherYates } from '../src/algorithms/fisherYates';
import { mulberry32, randomInt, parseSeed } from '../src/algorithms/randomGenerator';
import { analyzeDeck, orderedDeck, sameDeck } from '../src/analysis/sequenceAnalysis';
import {
  factorial,
  PERMUTATIONS,
  REQUIRED_BITS,
  capacity,
} from '../src/analysis/permutationAnalysis';
import { accumulator, simulateTrajectory, summarize } from '../src/analysis/shuffleStatistics';
function permutations(a: number[]): number[][] {
  return a.length
    ? a.flatMap((x, i) => permutations(a.filter((_, j) => i !== j)).map((t) => [x, ...t]))
    : [[]];
}
function choose(n: number, k: number) {
  if (n < k) return 0;
  let r = 1;
  for (let i = 1; i <= k; i++) r = (r * (n - i + 1)) / i;
  return r;
}
describe('GSR forward model and rising sequences', () => {
  it('counts interleaved chains, not screen-adjacent ascending runs', () => {
    expect(analyzeDeck([0, 4, 1, 5, 2, 6, 3, 7]).risingSequences).toBe(2);
    expect(analyzeDeck([0, 2, 4, 1, 3, 5, 6, 7]).risingSequences).toBe(3);
    expect(analyzeDeck(orderedDeck()).adjacencyRetention).toBe(1);
    expect(analyzeDeck(orderedDeck().reverse()).adjacencyRetention).toBe(0);
  });
  it('exhaustively agrees with the exact one-riffle distribution for n=4', () => {
    const histogram = new Map<string, number>();
    // Enumerate all 16 equally likely cut coin strings and all 4! equally likely integer-choice traces.
    for (let coins = 0; coins < 16; coins++)
      for (const choices of permutations([0, 1, 2, 3])) {
        const digits: number[] = [];
        let pool = [0, 1, 2, 3];
        for (const x of choices) {
          digits.push(pool.indexOf(x));
          pool = pool.filter((y) => y !== x);
        }
        const draws = [
          ...Array.from({ length: 4 }, (_, i) => ((coins >>> i) & 1 ? 0x80000000 : 0)),
          ...digits,
        ];
        let index = 0;
        const d = riffleShuffle(orderedDeck(4), { nextUint32: () => draws[index++] });
        const key = d.join(',');
        histogram.set(key, (histogram.get(key) || 0) + 1);
      }
    for (const p of permutations([0, 1, 2, 3])) {
      const r = analyzeDeck(p).risingSequences;
      expect((histogram.get(p.join(',')) || 0) / (16 * 24)).toBeCloseTo(
        choose(2 + 4 - r, 4) / 16,
        12,
      );
    }
  });
  it('preserves all cards and the 2^k chain bound over repeated experiments', () => {
    const rng = mulberry32(4702);
    for (let trial = 0; trial < 200; trial++) {
      let d = orderedDeck();
      for (let k = 1; k <= 12; k++) {
        d = riffleShuffle(d, rng);
        expect([...d].sort((a, b) => a - b)).toEqual(orderedDeck());
        expect(analyzeDeck(d).risingSequences).toBeLessThanOrEqual(Math.min(52, 2 ** k));
      }
    }
  });
});
describe('perfect out-shuffle', () => {
  it('has minimal full-deck period 8 and agrees with every position map', () => {
    let d = orderedDeck();
    for (let k = 1; k <= 8; k++) {
      const old = d;
      d = perfectOutShuffle(d);
      old.forEach((card, i) => expect(d[outPosition(i)]).toBe(card));
      expect(d[0]).toBe(0);
      expect(d[51]).toBe(51);
      expect(sameDeck(d, orderedDeck())).toBe(k === 8);
    }
  });
});
describe('uniform integer sampling and deterministic demo', () => {
  it('rejects the incomplete residue interval', () => {
    const sequence = [4294967295, 4294967294];
    let i = 0;
    expect(randomInt({ nextUint32: () => sequence[i++] }, 3)).toBe(2);
    expect(i).toBe(2);
  });
  it('maps all ideal Fisher–Yates choice paths bijectively to permutations', () => {
    const outputs = new Set<string>();
    for (let a = 0; a < 4; a++)
      for (let b = 0; b < 3; b++)
        for (let c = 0; c < 2; c++) {
          const draws = [a, b, c];
          let i = 0;
          outputs.add(fisherYates(orderedDeck(4), { nextUint32: () => draws[i++] }).join(','));
        }
    expect(outputs.size).toBe(24);
  });
  it('replays identical seeds, accepts zero and checks input boundaries', () => {
    for (const seed of [0, 520052, 4294967295])
      expect(fisherYates(orderedDeck(), mulberry32(seed))).toEqual(
        fisherYates(orderedDeck(), mulberry32(seed)),
      );
    expect(fisherYates(orderedDeck(), mulberry32(1))).not.toEqual(
      fisherYates(orderedDeck(), mulberry32(2)),
    );
    expect(parseSeed('0')).toBe(0);
    expect(parseSeed('4294967295')).toBe(4294967295);
    for (const s of ['', '-1', '4294967296', '1.5', 'NaN', '1e3']) expect(parseSeed(s)).toBeNull();
  });
});
describe('integer mathematics and aggregate statistics', () => {
  it('calculates 52!, 32-bit capacity and the exact threshold', () => {
    expect(PERMUTATIONS.toString()).toBe(
      '80658175170943878571660636856403766975289505440883277824000000000000',
    );
    expect(factorial(0)).toBe(1n);
    expect(capacity(32).states).toBe(4294967296n);
    expect(REQUIRED_BITS).toBe(226);
    expect(2n ** 225n).toBeLessThan(PERMUTATIONS);
    expect(2n ** 226n).toBeGreaterThanOrEqual(PERMUTATIONS);
  });
  it('keeps sample counts consistent, with the uniform baseline near its known expectation', () => {
    const gsr = Array.from({ length: 13 }, accumulator),
      baseline = accumulator(),
      rng = mulberry32(519);
    for (let n = 0; n < 3000; n++) simulateTrajectory(gsr, baseline, rng);
    expect(summarize(gsr[0]).meanRising).toBe(1);
    for (const acc of [...gsr, baseline])
      expect(acc.histogram.reduce((a, b) => a + b, 0)).toBe(3000);
    expect(summarize(baseline).meanRising).toBeCloseTo(26.5, 0);
    expect(summarize(baseline).meanAdjacency).toBeCloseTo(1 / 52, 2);
  });
});
