import {
  experimentFinding,
  firstDeal,
  matches,
  operate,
  prediction,
  operations,
  type Operation,
} from './machine';
import { cardLabel } from '../components/cardData';
import { topics, hints, interrogate, type Reply } from './host';

export interface Entry extends Reply {
  question: string;
  operation?: Operation;
}
export interface Session {
  opened: boolean;
  checkedCards: number[];
  deductionStep: number;
  entries: Entry[];
  guesses: string[];
  hintsUsed: number;
  draft: string;
  stage: 'inquiry' | 'prediction' | 'closed';
  machine: ReturnType<typeof firstDeal>;
  verified: string;
  explanation: string;
}
export const fresh = (): Session => ({
  opened: false,
  checkedCards: [],
  deductionStep: 0,
  entries: [],
  guesses: [],
  hintsUsed: 0,
  draft: '',
  stage: 'inquiry',
  machine: firstDeal(),
  verified: '',
  explanation: '',
});
export const key = 'rib-sealed-prediction-v1';
export function loadSession(): Session {
  try {
    const x = JSON.parse(localStorage.getItem(key) ?? 'null');
    if (
      x &&
      typeof x.opened === 'boolean' &&
      ['inquiry', 'prediction', 'closed'].includes(x.stage) &&
      ['draft', 'verified', 'explanation'].every((k) => typeof x[k] === 'string') &&
      Number.isInteger(x.hintsUsed) &&
      x.hintsUsed >= 0 &&
      x.hintsUsed <= 3 &&
      Array.isArray(x.guesses) &&
      x.guesses.every((s: unknown) => typeof s === 'string') &&
      Array.isArray(x.entries) &&
      x.entries.every(
        (e: Entry) =>
          e &&
          [e.question, e.label, e.text].every((t) => typeof t === 'string') &&
          (!e.choices ||
            (Array.isArray(e.choices) && e.choices.every((s) => typeof s === 'string'))),
      ) &&
      Number.isInteger(x.machine.cursor) &&
      Array.isArray(x.machine.deck) &&
      x.machine.deck.length === 52 &&
      new Set(x.machine.deck).size === 52 &&
      x.machine.deck.every((n: number) => Number.isInteger(n) && n >= 0 && n < 52)
    ) {
      // Older saves stored only a sentence with the operation name and the measured count.
      // Rephrase the saved observation without replaying an experiment against a different deck.
      const entries: Entry[] = x.entries;
      for (const entry of entries) {
        if (entry.label !== '实验记录' || entry.operation || typeof entry.fact !== 'string')
          continue;
        const op = (Object.keys(operations) as Operation[]).find((k) =>
          entry.fact!.startsWith(operations[k] + '：'),
        );
        const count = entry.fact.match(/与预测同位置的牌有 (\d+) \/ 52 张。$/);
        if (!op || !count || Number(count[1]) > 52) continue;
        const old = entry.fact;
        const finding = experimentFinding(op, Number(count[1]));
        entry.operation = op;
        entry.fact = finding;
        entry.text = entry.text.replace(old, finding);
        x.verified = x.verified.replace(old, finding);
        for (const e of entries) {
          if (e.label === '重新预测') e.text = e.text.replace(old, finding);
        }
      }
      return {
        ...x,
        checkedCards: Array.isArray(x.checkedCards)
          ? x.checkedCards.filter(
              (position: unknown) => position === 0 || position === 25 || position === 51,
            )
          : [],
        deductionStep: [1, 2, 3].includes(x.deductionStep) ? x.deductionStep : 0,
      };
    }
  } catch {
    /* A corrupt or unavailable save starts a new file. */
  }
  return fresh();
}
export function log(
  s: Session,
  question: string,
  reply: Reply & { operation?: Operation },
): Session {
  const earlier = reply.fact ? s.entries.findIndex((e) => e.fact === reply.fact) : -1;
  return {
    ...s,
    entries: [
      ...s.entries,
      {
        ...reply,
        question,
        text: earlier >= 0 ? `第 ${earlier + 1} 条笔录也确认过。 ${reply.text}` : reply.text,
      },
    ],
  };
}
export function ask(s: Session, q: string): Session {
  if (/^(给我)?(提示|线索)[？?。！!]*$/.test(q)) return hint(s);
  if (
    /他.*(记住|抄下|抄了|照抄|拿到).*(上次|以前|过去|旧|上周).*(结果|记录|清单|牌序)/.test(q) &&
    !/[没不否]/.test(q)
  )
    return log(s, q, {
      label: '部分正确',
      text: '他有过去的清单。这解释了预测的来源。为什么这份清单今天仍然有效？',
      fact: topics[3].fact,
    });
  const request = /试|申请|实验|请|我要|帮我|看看|运行一下/;
  if (request.test(q) && !/吗|是不是|是否|不要|不想|别|不用|不重启/.test(q)) {
    if (/(?:改变|更改|换|调整).*(?:初值|参数|种子|起始数字|起步时的数字)/.test(q))
      return experiment(s, 'program', q);
    if (/(?:改变|更改|交换|对调|调整).*(?:进牌|牌序|前两张)/.test(q))
      return experiment(s, 'input', q);
    if (/恢复.*(?:条件|原样)/.test(q)) return experiment(s, 'restore', q);
    if (/重启|重新开机/.test(q)) return experiment(s, 'restart', q);
    if (/连续|再发|下一轮/.test(q)) return experiment(s, 'advance', q);
  }
  return log(s, q, interrogate(q));
}
export function hint(s: Session) {
  if (s.hintsUsed >= 3) return log(s, '请求提示', { label: '提示', text: hints[2] });
  return {
    ...log(s, '请求提示', { label: '提示', text: hints[s.hintsUsed] }),
    hintsUsed: s.hintsUsed + 1,
  };
}
export function experiment(s: Session, op: Operation, q: string = operations[op]): Session {
  const machine = operate(op, firstDeal()),
    n = matches(machine.deck),
    fact = experimentFinding(op, n);
  const different = machine.deck.findIndex((v, i) => v !== prediction[i]);
  const i = different >= 0 ? different : 0;
  const example = `比如第 ${i + 1} 张，信里写的是 ${cardLabel(prediction[i])}，机器发的是 ${cardLabel(machine.deck[i])}。`;
  return {
    ...log(s, q, { label: '实验记录', text: fact + example, fact, operation: op }),
    machine,
  };
}
