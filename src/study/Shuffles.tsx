import { useEffect, useRef, useState } from 'react';
import { ArrowRight, RotateCcw } from 'lucide-react';
import { orderedDeck, analyzeDeck, sameDeck } from '../analysis/sequenceAnalysis';
import { riffleShuffleTrace } from '../algorithms/riffleShuffle';
import { perfectOutShuffle } from '../algorithms/perfectOutShuffle';
import { cryptoRandom } from '../algorithms/randomGenerator';
import { cardLabel } from '../components/cardData';
import type { BatchResult } from '../analysis/shuffleStatistics';
import { DeckStrip } from './cards';

type ProgressMessage =
  | { type: 'progress'; value: number }
  | { type: 'complete'; result: BatchResult }
  | { type: 'error'; message: string };

const express = [1, 3, 5, 6, 7, 8, 12];
const percentage = (value: number) => `${(value * 100).toFixed(1)}%`;

function RiffleChart({ result }: { result: BatchResult }) {
  const [selected, setSelected] = useState<number | 'uniform'>(7);
  const rows = [...express, 'uniform' as const];
  const summary = selected === 'uniform' ? result.baseline : result.gsr[selected];
  return (
    <figure className="riffle-chart">
      <figcaption>平均顺序链数 · 点柱子查看一轮</figcaption>
      <div className="chart-columns">
        {rows.map((round) => {
          const average =
            round === 'uniform' ? result.baseline.meanRising : result.gsr[round].meanRising;
          const label = round === 'uniform' ? '均匀' : String(round) + ' 次';
          return (
            <button
              key={round}
              aria-pressed={selected === round}
              aria-label={`${label}，平均 ${average.toFixed(2)} 条顺序链`}
              onClick={() => setSelected(round)}
            >
              <span className="chart-bar">
                <i style={{ height: `${(average / 30) * 100}%` }} />
              </span>
              <small>{label}</small>
            </button>
          );
        })}
      </div>
      <p aria-live="polite">
        {selected === 'uniform' ? '均匀基准' : `交错 ${selected} 次`} · 平均{' '}
        {summary.meanRising.toFixed(2)} 条顺序链 · 平均保留 {percentage(summary.meanAdjacency)}{' '}
        的原相邻牌对
      </p>
    </figure>
  );
}

export function RiffleExperiment({ record }: { record: (evidence: string) => void }) {
  const [deck, setDeck] = useState(() => orderedDeck());
  const [round, setRound] = useState(0);
  const [cut, setCut] = useState(0);
  const [card, setCard] = useState(1);
  const [result, setResult] = useState<BatchResult>();
  const [progress, setProgress] = useState<number>();
  const [error, setError] = useState('');
  const worker = useRef<Worker | null>(null);
  const { risingSequences, groups, adjacencyRetention } = analyzeDeck(deck);
  const chain = groups[card];
  useEffect(() => () => worker.current?.terminate(), []);
  function shuffle(until: number) {
    const rng = cryptoRandom();
    let next = { deck, cut };
    for (let i = round; i < until; i++) next = riffleShuffleTrace(next.deck, rng);
    setRound(until);
    setDeck(next.deck);
    setCut(next.cut);
  }
  function runBatch() {
    setProgress(0);
    setError('');
    let job: Worker;
    try {
      job = new Worker(new URL('../workers/statistics.worker.ts', import.meta.url), {
        type: 'module',
      });
    } catch {
      setProgress(undefined);
      setError('统计暂时无法启动，请重试。');
      return;
    }
    worker.current = job;
    const stop = () => {
      job.terminate();
      worker.current = null;
      setProgress(undefined);
    };
    job.onmessage = ({ data }: MessageEvent<ProgressMessage>) => {
      if (data.type === 'progress') setProgress(data.value);
      else {
        if (data.type === 'complete') setResult(data.result);
        else setError(data.message);
        stop();
      }
    };
    job.onerror = () => {
      setError('统计中断，请重试。');
      stop();
    };
    job.postMessage({ count: 10_000 });
  }
  return (
    <>
      <div className="metrics-inline" aria-live="polite">
        <div>
          <small>交错次数</small>
          <strong>{round}</strong>
        </div>
        <div>
          <small>顺序链</small>
          <strong>{risingSequences}</strong>
        </div>
        <div>
          <small>原相邻牌保留</small>
          <strong>{percentage(adjacencyRetention)}</strong>
        </div>
      </div>
      <DeckStrip deck={deck} selected={card} onSelect={setCard} groups={groups} />
      <p className="deck-caption">
        {round > 0 && `上次切成 ${cut} + ${52 - cut} 张。 `}
        {cardLabel(card)} 所在的链有 {groups.filter((id) => id === chain).length}{' '}
        张。相同颜色的原始连续编号仍按先后出现，中间可以穿插别的牌。
      </p>
      <div className="lab-controls">
        <button
          className="primary-action"
          disabled={round >= 12}
          onClick={() => shuffle(round + 1)}
        >
          交错洗一次
        </button>
        <button className="minor" disabled={round >= 7} onClick={() => shuffle(7)}>
          继续洗到七次
        </button>
        <button
          className="minor"
          disabled={round === 0}
          onClick={() => {
            setDeck(orderedDeck());
            setRound(0);
          }}
        >
          复原牌序
        </button>
      </div>
      <details className="math-note">
        <summary>为什么彩虹链最多成倍增加？</summary>
        <p>
          切牌可能把旧顺序链拆成两段。交错时每一叠从顶往下出牌，段内先后顺序仍保留。连续 k 次最多有
          min(2ᵏ, 52) 条链。GSR 模型的切点服从二项分布 B(52,
          ½)，下一张落自某一叠的概率等于该叠占剩余牌数的比例。
        </p>
      </details>
      <div className="batch-section">
        <header>
          <div>
            <h3>把一次观察变成重复试验</h3>
            <p>每次从原序出发。比较普通交错洗牌和 Fisher–Yates 均匀基准。</p>
          </div>
          <button
            className="minor"
            disabled={round === 0 || progress !== undefined}
            onClick={runBatch}
          >
            {progress === undefined
              ? result
                ? '重跑 10,000 组'
                : '运行 10,000 组'
              : `计算中 ${Math.round(progress * 100)}%`}
          </button>
        </header>
        {progress !== undefined && <progress aria-label="批量计算进度" max={1} value={progress} />}
        {error && <p role="alert">{error}</p>}
        {result && (
          <>
            <RiffleChart result={result} />
            <details className="math-note">
              <summary>查看完整实测数值</summary>
              <div className="results-table">
                <table>
                  <thead>
                    <tr>
                      <th scope="col">规则</th>
                      <th scope="col">平均顺序链</th>
                      <th scope="col">平均相邻保留率</th>
                    </tr>
                  </thead>
                  <tbody>
                    {express.map((k) => (
                      <tr key={k} className={k === 7 ? 'focused-row' : ''}>
                        <th scope="row">交错 {k} 次</th>
                        <td>{result.gsr[k].meanRising.toFixed(2)}</td>
                        <td>{percentage(result.gsr[k].meanAdjacency)}</td>
                      </tr>
                    ))}
                    <tr>
                      <th scope="row">均匀基准</th>
                      <td>{result.baseline.meanRising.toFixed(2)}</td>
                      <td>{percentage(result.baseline.meanAdjacency)}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </details>
            <p className="deck-caption">
              顺序链和相邻保留率只是观察指标。论文用总变差距离描述整体分布差异，52 张在 6、7、8
              次时分别约为
              0.614、0.334、0.167。这个距离量化同一个事件在两种分布下可能有多大的概率差，取所有事件中的最大值。
            </p>
          </>
        )}
      </div>
      <button
        className="primary-action"
        disabled={!result || round === 0}
        onClick={() => {
          if (result)
            record(
              `10,000 组模拟。洗 1 次平均 ${result.gsr[1].meanRising.toFixed(2)} 条链，洗 7 次 ${result.gsr[7].meanRising.toFixed(2)} 条，均匀基准 ${result.baseline.meanRising.toFixed(2)} 条。七次仍有理论分布差异 0.334。`,
            );
        }}
      >
        记录混合发现
      </button>
    </>
  );
}

function buildCycle(deck: number[]) {
  const rounds = [deck];
  for (let i = 0; i < 8; i++) rounds.push(perfectOutShuffle(rounds[i]));
  return rounds;
}

export function CycleExperiment({ record }: { record: (evidence: string) => void }) {
  const [base, setBase] = useState(() => orderedDeck());
  const [first, setFirst] = useState<number>();
  const [tracked, setTracked] = useState(1);
  const [round, setRound] = useState(0);
  const [verified, setVerified] = useState(false);
  const [auto, setAuto] = useState(false);
  const changed = !sameDeck(base, orderedDeck());
  const rounds = buildCycle(base);
  const deck = rounds[round];
  const matches = deck.filter((id, index) => id === base[index]).length;

  useEffect(() => {
    if (!auto) return;
    const interval = window.setInterval(() => setRound((n) => Math.min(8, n + 1)), 240);
    return () => window.clearInterval(interval);
  }, [auto]);
  useEffect(() => {
    if (round !== 8) return;
    setAuto(false);
    if (changed) setVerified(true);
  }, [round, changed]);

  function select(id: number) {
    if (changed) return setTracked(id);
    if (first === undefined || first === id) {
      setFirst(first === id ? undefined : id);
      return;
    }
    const next = [...base];
    [next[first], next[id]] = [next[id], next[first]];
    setBase(next);
    setFirst(undefined);
    setTracked(id);
  }

  return (
    <>
      <div className="cycle-meter" aria-label="外洗进度">
        {rounds.map((_, index) => (
          <button
            key={index}
            className="chip"
            aria-current={round === index ? 'step' : undefined}
            disabled={!verified || auto}
            onClick={() => setRound(index)}
            title={`查看第 ${index} 轮`}
          >
            {index}
          </button>
        ))}
      </div>
      <DeckStrip deck={deck} selected={changed ? tracked : first} onSelect={select} />
      <p className="deck-caption">
        {!changed
          ? first === undefined
            ? '点击两张不同的牌，把它们交换，做一个你自定的起始牌序。'
            : `已选 ${cardLabel(first)}，再选另一张。`
          : `自定起点已保存。第 ${round} 轮，${matches} / 52 个位置与起点相同。点任意牌可追踪它的路线。`}
      </p>
      {changed && (
        <div className="route-track">
          <span>{cardLabel(tracked)} 所在的位置</span>
          <div aria-label={`${cardLabel(tracked)} 的位置轨迹`}>
            {rounds.slice(0, verified ? undefined : round + 1).map((cards, index) => (
              <span key={index}>
                {index > 0 && <ArrowRight size={12} />}
                <b>{cards.indexOf(tracked) + 1}</b>
              </span>
            ))}
          </div>
        </div>
      )}
      <div className="lab-controls">
        <button
          className="primary-action"
          disabled={!changed || auto || round >= 8}
          onClick={() => setRound(round + 1)}
        >
          完美外洗一次
        </button>
        <button className="minor" disabled={!changed || round >= 8} onClick={() => setAuto(!auto)}>
          {auto ? '暂停' : '连续外洗到第八轮'}
        </button>
        <button
          className="minor"
          disabled={!changed && first === undefined}
          onClick={() => {
            setAuto(false);
            setRound(0);
            setBase(orderedDeck());
            setFirst(undefined);
            setVerified(false);
          }}
        >
          <RotateCcw size={15} /> 重设起点
        </button>
      </div>
      <details className="math-note" open={verified || undefined}>
        <summary>八从哪里来？</summary>
        <p>
          首尾两张固定。其它位置用 0 起算，每轮从位置 i 到 2i mod 51。2⁸ ≡ 1 (mod
          51)，所以八轮后所有位置复原。0 &lt; k &lt; 8 时 2ᵏ mod 51 都不等于
          1，因此整副牌的周期恰好是 8。
        </p>
      </details>
      {verified && (
        <div className="lab-result">
          <span>第八轮核对</span>
          <strong>52 / 52 个位置复原。换过的两张也回到了你选的位置。</strong>
        </div>
      )}
      <button
        className="primary-action"
        disabled={!verified}
        onClick={() =>
          record(
            `先交换两张牌，再严格外洗 8 轮，52 个位置全部回到我设置的起点。追踪 ${cardLabel(tracked)}：${rounds.map((cards) => cards.indexOf(tracked) + 1).join(' → ')}。`,
          )
        }
      >
        记录周期发现
      </button>
    </>
  );
}
