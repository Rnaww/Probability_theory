import { useState } from 'react';
import { capacity, PERMUTATIONS, REQUIRED_BITS, scientific } from '../analysis/permutationAnalysis';
import { orderedDeck, sameDeck } from '../analysis/sequenceAnalysis';
import { cryptoRandom, mulberry32 } from '../algorithms/randomGenerator';
import { fisherYates } from '../algorithms/fisherYates';
import { DeckStrip } from './cards';
import { ScaleBar } from './Numbers';

const options = [8, 16, 32, 64, 128, 225, 226, 256];
const threshold = [32, 225, REQUIRED_BITS];
const deal = (seed: number) => fisherYates(orderedDeck(), mulberry32(seed));

export function SeedExperiment({ record }: { record: (evidence: string) => void }) {
  const [seed, setSeed] = useState(5);
  const [first, setFirst] = useState<{ seed: number; cards: number[] }>();
  const [deck, setDeck] = useState<number[]>([]);
  const [replayed, setReplayed] = useState(false);
  const [notice, setNotice] = useState('');
  const [bits, setBits] = useState(32);
  const [visited, setVisited] = useState([32]);
  const state = capacity(bits);

  function run() {
    const next = deal(seed);
    if (!first) {
      setFirst({ seed, cards: next });
      setNotice(`已保存种子 ${seed} 的排列。保留输入，再运行一次。`);
    } else if (first.seed === seed) {
      const repeat = sameDeck(first.cards, next);
      setReplayed(repeat);
      setNotice(repeat ? `同一个种子 ${seed}，52 个位置全部相同。` : '重放结果不同。');
    } else {
      const count = first.cards.filter((id, index) => id === next[index]).length;
      setNotice(`种子 ${seed} 与已保存的种子 ${first.seed} 相比，有 ${count} / 52 个位置相同。`);
    }
    setDeck(next);
  }
  return (
    <>
      <div className="seed-board">
        <div>
          <h3>拨动四个二进制位</h3>
          <p>用它们控制 32 bit 种子的低四位。其余位可用抽签改变。</p>
        </div>
        <div className="seed-bits">
          {[8, 4, 2, 1].map((bit) => (
            <button
              key={bit}
              aria-label={`翻转权重 ${bit} 的位`}
              aria-pressed={Boolean(seed & bit)}
              onClick={() => setSeed((seed ^ bit) >>> 0)}
            >
              {seed & bit ? '1' : '0'}
              <small>{bit}</small>
            </button>
          ))}
        </div>
        <div className="lab-controls">
          <span className="seed-value">
            种子 <b>{seed.toLocaleString('en-US')}</b>
          </span>
          <button className="primary-action" onClick={run}>
            {first ? '按当前种子再洗' : '按种子洗牌'}
          </button>
          <button className="minor" onClick={() => setSeed(cryptoRandom().nextUint32())}>
            抽一个种子
          </button>
          {first && (
            <button
              className="minor"
              disabled={seed === first.seed}
              onClick={() => setSeed(first.seed)}
            >
              调回已保存种子
            </button>
          )}
        </div>
        {notice && <p role="status">{notice}</p>}
        {deck.length > 0 && <DeckStrip deck={deck} />}
      </div>
      <div className="batch-section">
        <h3>换一把尺，看看状态总数</h3>
        <div className="lab-controls bits-control" aria-label="起始状态位数">
          {options.map((option) => (
            <button
              key={option}
              className="chip"
              aria-pressed={bits === option}
              onClick={() => {
                setBits(option);
                setVisited((previous) =>
                  previous.includes(option) ? previous : [...previous, option],
                );
              }}
            >
              {option} bit
            </button>
          ))}
        </div>
        <div className="scale-comparison">
          <ScaleBar
            label={`2^${bits} 种有效初始状态`}
            value={state.logStates}
            amount={bits <= 32 ? state.states.toLocaleString('en-US') : scientific(state.states)}
          />
          <ScaleBar
            label="52! 种牌序"
            value={state.logPermutations}
            amount={scientific(PERMUTATIONS)}
            muted
          />
          <div className="scale-axis">
            <span>10⁰</span>
            <span>10²⁰</span>
            <span>10⁴⁰</span>
            <span>10⁶⁰</span>
            <span>10⁸⁰</span>
          </div>
        </div>
        <div className="lab-result" aria-live="polite">
          <span>{bits} bit</span>
          <strong>
            {state.sufficient
              ? bits === REQUIRED_BITS
                ? '首次达到覆盖所有牌序所需的数量'
                : '状态数量超过排列总数'
              : '状态数量不足，必然有牌序无法产生'}
          </strong>
        </div>
        <details className="math-note">
          <summary>为什么数量够了，还要看怎么抽？</summary>
          <p>
            固定输入牌序、算法、调用方式后，一个有效初始状态确定一个结果。因此至多有 2ᵇ 种输出。2²²⁵
            &lt; 52! ≤ 2²²⁶，而不同状态仍可能映射到同一副牌。32 bit 是此处演示的状态空间。
          </p>
          <p>
            即便均匀抽一个 226 bit 字串，52! 也不能整除
            2²²⁶。直接取余会让某些牌序更容易出。可以拒绝超出范围的值后重抽。
          </p>
          <p>
            Fisher–Yates
            依次从尚未固定的位置中均匀选一个。每次选择均匀且无取模偏差时，任一指定排列的概率是 1/52
            × 1/51 × … × 1/1。浏览器的均匀模拟和这台可重放的 32 bit 演示器使用不同的随机来源。
          </p>
        </details>
      </div>
      <p className="deck-caption">先完成同一种子重放，再查看 32、225、226 bit。</p>
      <button
        className="primary-action"
        disabled={!replayed || !threshold.every((option) => visited.includes(option))}
        onClick={() =>
          record(
            `同一个种子 ${first?.seed} 重洗，52 个位置完全相同。32 bit 有 4,294,967,296 种状态，225 bit 仍不足，${REQUIRED_BITS} bit 首次达到数量门槛。`,
          )
        }
      >
        记录状态发现
      </button>
    </>
  );
}
