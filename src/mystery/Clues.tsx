import { NotebookPen } from 'lucide-react';
import type { Operation } from './machine';
import type { Session } from './session';

const experimentTitles: Record<Operation, string> = {
  advance: '实验 · 不关机，再发一轮',
  restart: '实验 · 关机后重新发牌',
  input: '对照 · 调换头两张牌',
  program: '对照 · 换一个起始数字',
  restore: '对照 · 按演示时的设置重来',
};

export function collectedClues(session: Session) {
  const facts = new Map<string, string>();
  if (session.opened)
    facts.set(
      '发牌前，林先生把封好的信交给了你。发完牌你才拆信。第一张对第一行，第二张对第二行，一直对到第 52 行，全都对上了。',
      '现场目击',
    );
  for (const entry of session.entries) {
    if (typeof entry.fact === 'string' && !facts.has(entry.fact)) {
      facts.set(
        entry.fact,
        entry.operation
          ? experimentTitles[entry.operation]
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
