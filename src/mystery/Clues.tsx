import { NotebookPen } from 'lucide-react';
import { caseProgress } from './evidence';
import type { Session } from './session';

export function collectedClues(session: Session) {
  const evidence = caseProgress(session);
  const clues = ['林先生一直在黄线外，没碰过今天的牌。'];
  if (evidence.compared) clues.push('信在发牌前交到你手里，52 张牌的顺序全对。');
  if (evidence.printout) clues.push('上周的出牌清单与这封信逐张相同。');
  if (evidence.advanced && evidence.restarted)
    clues.push('接着发第二轮，牌序变了。关机重开后的第一轮，整副牌又对上了。');
  if (evidence.logs) clues.push('两场演示都是开机后第一轮，机器载入了同样的牌序和起始数字。');
  return clues;
}

export function Clues({ clues }: { clues: string[] }) {
  return (
    <section className="clue-book" aria-label="调查手记">
      <header>
        <NotebookPen size={21} />
        <h2>调查手记</h2>
        <span>{clues.length} 条</span>
      </header>
      <ol aria-label="已核实线索" tabIndex={0}>
        {clues.map((fact) => (
          <li key={fact}>
            <p>{fact}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
