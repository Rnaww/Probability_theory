export function factorial(n: number): bigint {
  if (!Number.isInteger(n) || n < 0) throw new RangeError('Invalid factorial');
  let result = 1n;
  for (let i = 2; i <= n; i++) result *= BigInt(i);
  return result;
}
export const PERMUTATIONS = factorial(52);
export const REQUIRED_BITS = (PERMUTATIONS - 1n).toString(2).length;
export const BIT_OPTIONS = [8, 16, 32, 64, 128, 226, 256];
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
export function scientific(value: bigint): string {
  const digits = value.toString();
  return `${digits[0]}.${digits.slice(1, 6)} × 10^${digits.length - 1}`;
}
