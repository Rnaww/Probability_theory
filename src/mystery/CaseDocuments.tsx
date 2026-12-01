import { FileText } from 'lucide-react';
import { archivedFiles } from './evidence';
import { orderedDeck } from '../analysis/sequenceAnalysis';
import { cardLabel } from '../components/cardData';
import { startupSeed } from './machine';

export function CaseDocuments({
  inspected,
  open,
}: {
  inspected: string[];
  open: (id: string) => void;
}) {
  return (
    <>
      <h2 id="evidence-title">演示资料袋</h2>
      <p>哪份资料能告诉你上周第一张到最后一张都发了什么？</p>
      <div className="case-documents">
        {archivedFiles.map(({ id, title, description }) => (
          <button key={id} disabled={inspected.includes(id)} onClick={() => open(id)}>
            <FileText size={24} />
            <strong>{title}</strong>
            <span>{inspected.includes(id) ? '已查看 · 里面没有出牌顺序' : description}</span>
          </button>
        ))}
      </div>
    </>
  );
}

export function StartupRecords({ submit }: { submit: () => void }) {
  const deck = orderedDeck();
  const input = `${cardLabel(deck[0])}、${cardLabel(deck[1])} … ${cardLabel(deck[51])}`;
  return (
    <>
      <h2 id="evidence-title">两场演示的启动记录</h2>
      <table className="startup-records">
        <thead>
          <tr>
            <th scope="col">记录项</th>
            <th scope="col">上周演示</th>
            <th scope="col">今天演示</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">发牌轮次</th>
            <td>开机后第 1 轮</td>
            <td>开机后第 1 轮</td>
          </tr>
          <tr>
            <th scope="row">洗牌前的牌序</th>
            <td>{input}</td>
            <td>{input}</td>
          </tr>
          <tr>
            <th scope="row">程序起始数字</th>
            <td>{startupSeed}</td>
            <td>{startupSeed}</td>
          </tr>
        </tbody>
      </table>
      <p>这台演示机每次通电都让 52 张牌按固定顺序归位，并让洗牌程序从同一个起始数字开始。</p>
      <button onClick={submit}>收录启动记录</button>
    </>
  );
}
