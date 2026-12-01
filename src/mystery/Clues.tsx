import { NotebookPen } from 'lucide-react';
import type { Session } from './session';

export function collectedClues(session: Session) {
  const facts = new Map<string, string>();
  if (session.opened)
    facts.set('你保管的信在发牌后才拆开。信中五十二张牌的顺序与现场完全吻合。', '现场目击');
  for (const entry of session.entries) {
    if (typeof entry.fact === 'string' && !facts.has(entry.fact)) {
      facts.set(
        entry.fact,
        entry.label === '实验记录'
          ? '机器实验'
          : entry.label === '林先生'
            ? '林先生的证词'
            : '案卷核查',
      );
    }
  }
  return [...facts].reverse();
}

export function Clues({ clues }: { clues: ReturnType<typeof collectedClues> }) {
  return (
    <section className="clue-book" aria-label="调查手记">
      <header>
        <NotebookPen size={21} />
        <h2>调查手记</h2>
        <span>{clues.length} 条</span>
      </header>
      {clues.length ? (
        <ol aria-label="已核实线索" tabIndex={0}>
          {clues.map(([fact, source]) => (
            <li key={fact}>
              <small>{source}</small>
              <p>{fact}</p>
            </li>
          ))}
        </ol>
      ) : (
        <p className="empty-book">等最后一张牌落下，再记下你的第一条发现。</p>
      )}
    </section>
  );
}
