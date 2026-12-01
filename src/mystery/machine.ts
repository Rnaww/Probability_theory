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
export const startupSeed = 520052;
const boot = () => ({ deck: orderedDeck(), cursor: startupSeed });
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

const actions: Record<Operation, string> = {
  advance: '机器没关机。我们把刚发完的牌按出牌顺序放回去，让它接着洗。',
  restart: '我们把机器关掉再开，收下它开机后发的第一副牌。',
  input: '我们只把洗牌前的头两张牌对调，程序仍从演示时的数字开始洗。',
  program: '我们按演示时的顺序装牌，只换了程序开始洗牌时读到的数字。',
  restore: '我们按演示时的顺序装牌，也把程序开始洗牌时读到的数字调回原值。',
};
export function experimentFinding(op: Operation, count: number): string {
  let result = '这次发出的 52 张牌，从第一张到最后一张，都和信里写的一样。';
  if (count === 0) result = '逐张对照这封信，52 张牌没有一张出现在信里写的位置。';
  else if (count < 52)
    result = `按出牌先后核对，${count} 张牌的位置和信里写的一样，另外 ${52 - count} 张的位置变了。`;
  return actions[op] + result;
}
