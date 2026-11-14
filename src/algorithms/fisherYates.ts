import { randomInt, type RandomSource } from './randomGenerator';
export function fisherYates(deck: readonly number[], rng: RandomSource): number[] {
  const result = [...deck];
  for (let i = result.length - 1; i > 0; i--) {
    const j = randomInt(rng, i + 1);
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}
