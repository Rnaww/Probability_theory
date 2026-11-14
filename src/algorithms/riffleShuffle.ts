import { randomInt, type RandomSource } from './randomGenerator';
export function riffleMerge(deck: readonly number[], cut: number, rng: RandomSource): number[] {
  if (!Number.isInteger(cut) || cut < 0 || cut > deck.length) throw new RangeError('Invalid cut');
  let left = 0,
    right = cut;
  const result: number[] = [];
  while (left < cut || right < deck.length) {
    const remaining = cut - left + deck.length - right;
    if (randomInt(rng, remaining) < cut - left) result.push(deck[left++]);
    else result.push(deck[right++]);
  }
  return result;
}
export function riffleShuffleTrace(
  deck: readonly number[],
  rng: RandomSource,
): { cut: number; deck: number[] } {
  let cut = 0;
  for (let i = 0; i < deck.length; i++) cut += rng.nextUint32() >>> 31;
  return { cut, deck: riffleMerge(deck, cut, rng) };
}

export function riffleShuffle(deck: readonly number[], rng: RandomSource): number[] {
  return riffleShuffleTrace(deck, rng).deck;
}
