export function factorial(n: number): bigint {
  if (!Number.isInteger(n) || n < 0) throw new RangeError('Invalid factorial');
  let result = 1n;
  for (let i = 2; i <= n; i++) result *= BigInt(i);
  return result;
}
export const PERMUTATIONS = factorial(52);
export const REQUIRED_BITS = (PERMUTATIONS - 1n).toString(2).length;
export function capacity(bits: number) {
  const states = 1n << BigInt(bits);
  return {
    bits,
    states,
    sufficient: states >= PERMUTATIONS,
    logStates: bits * Math.LOG10E * Math.LN2,
    logPermutations: Math.log10(Number(PERMUTATIONS)),
    ratio: Number(states) / Number(PERMUTATIONS),
  };
}
