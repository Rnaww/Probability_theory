import { mulberry32 } from '../algorithms/randomGenerator';
import { fisherYates } from '../algorithms/fisherYates';
import { orderedDeck } from '../analysis/sequenceAnalysis';

export interface Machine {
  deck: number[];
  cursor: number;
}
export const operations = {
  advance: '连续运行一轮',
  restart: '完整重启后发牌',
  input: '仅对调进牌的前两张',
  program: '仅更改程序初值',
  restore: '恢复两项原始条件',
} as const;
export type Operation = keyof typeof operations;
const boot = () => ({ deck: orderedDeck(), cursor: 520052 });
function deal(start: Machine): Machine {
  const random = mulberry32(start.cursor);
  const deck = fisherYates(start.deck, random);
  return { deck, cursor: random.snapshot() };
}
export const prediction = deal(boot()).deck;
export const matches = (deck: number[]) => deck.filter((v, i) => v === prediction[i]).length;
export function operate(op: Operation, current: Machine): Machine {
  const start = op === 'advance' ? current : boot();
  if (op === 'input') [start.deck[0], start.deck[1]] = [start.deck[1], start.deck[0]];
  if (op === 'program') start.cursor += 1;
  return deal(start);
}
export const firstDeal = () => deal(boot());
