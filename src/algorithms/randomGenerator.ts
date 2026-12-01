export interface RandomSource {
  nextUint32(): number;
}
export function cryptoRandom(): RandomSource {
  const buffer = new Uint32Array(2048);
  let index = buffer.length;
  return {
    nextUint32() {
      if (index === buffer.length) {
        crypto.getRandomValues(buffer);
        index = 0;
      }
      return buffer[index++];
    },
  };
}
export function randomInt(rng: RandomSource, max: number): number {
  if (!Number.isInteger(max) || max < 1 || max > 4294967296)
    throw new RangeError('Invalid random integer range');
  const limit = 4294967296 - (4294967296 % max);
  let x: number;
  do {
    x = rng.nextUint32();
  } while (x >= limit);
  return x % max;
}
export function mulberry32(seed: number) {
  let state = seed >>> 0;
  return {
    snapshot: () => state,
    nextUint32() {
      state = (state + 0x6d2b79f5) >>> 0;
      let t = Math.imul(state ^ (state >>> 15), state | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return (t ^ (t >>> 14)) >>> 0;
    },
  };
}
export function parseSeed(input: string): number | null {
  if (!/^\d+$/.test(input.trim())) return null;
  const value = Number(input);
  return Number.isInteger(value) && value >= 0 && value <= 4294967295 ? value : null;
}
