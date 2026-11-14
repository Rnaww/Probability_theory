export const orderedDeck = (size = 52): number[] => Array.from({ length: size }, (_, i) => i);
export const sameDeck = (a: readonly number[], b: readonly number[]): boolean =>
  a.length === b.length && a.every((v, i) => v === b[i]);
// Rising sequences for a FORWARD riffle: descents of the inverse permutation + 1.
// A chain contains consecutive original labels, which need not be adjacent on screen.
export function analyzeDeck(deck: readonly number[]) {
  const positions = new Array<number>(deck.length);
  deck.forEach((card, index) => {
    positions[card] = index;
  });
  const groups = new Array<number>(deck.length);
  let group = 0;
  for (let card = 0; card < deck.length; card++) {
    if (card > 0 && positions[card] < positions[card - 1]) group++;
    groups[card] = group;
  }
  let adjacent = 0;
  for (let i = 1; i < deck.length; i++) if (deck[i] === deck[i - 1] + 1) adjacent++;
  return {
    risingSequences: deck.length ? group + 1 : 0,
    adjacencyRetention: deck.length > 1 ? adjacent / (deck.length - 1) : 0,
    groups,
  };
}
