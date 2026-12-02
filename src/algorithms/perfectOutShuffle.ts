export function perfectOutShuffle(deck: readonly number[]): number[] {
  if (deck.length % 2) throw new RangeError('Out-shuffle requires an even deck');
  const half = deck.length / 2;
  return Array.from(
    { length: deck.length },
    (_, i) => deck[i % 2 === 0 ? i / 2 : half + (i - 1) / 2],
  );
}
export function outPosition(position: number, size = 52): number {
  return position === size - 1 ? position : (2 * position) % (size - 1);
}

export function outShuffleTimeline(deck: number[], count = 8): number[][] {
  const rounds = [deck];
  for (let i = 0; i < count; i++) rounds.push(perfectOutShuffle(rounds[i]));
  return rounds;
}
