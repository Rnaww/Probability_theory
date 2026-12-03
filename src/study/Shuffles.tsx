import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, RotateCcw } from 'lucide-react';
import { orderedDeck, analyzeDeck, sameDeck } from '../analysis/sequenceAnalysis';
import { riffleShuffleTrace } from '../algorithms/riffleShuffle';
import { outShuffleTimeline } from '../algorithms/perfectOutShuffle';
import { cryptoRandom } from '../algorithms/randomGenerator';
import { cardLabel } from '../components/cardData';
import type { BatchResult } from '../analysis/shuffleStatistics';
import { DeckStrip, Face, sequenceColor } from './cards';

type ProgressMessage =
  | { type: 'progress'; value: number }
  | { type: 'complete'; result: BatchResult }
  | { type: 'error'; message: string };

const express = [1, 3, 5, 6, 7, 8, 12];
const percentage = (value: number) => `${(value * 100).toFixed(1)}%`;

const exampleOrder = [0, 4, 1, 5, 6, 2, 3, 7];
const exampleGroups = analyzeDeck(exampleOrder).groups;

function ExampleCards({ ids }: { ids: number[] }) {
  return (
    <ol className="example-cards">
      {ids.map((id) => (
        <li key={id} style={{ borderColor: sequenceColor(exampleGroups[id]) }}>
          {id + 1}
        </li>
      ))}
    </ol>
  );
}

function RainbowExample() {
  const [interleaved, setInterleaved] = useState(false);
  return (
    <section className="shuffle-rule rainbow-example" aria-labelledby="rainbow-example-title">
      <h3 id="rainbow-example-title">先给八张牌编个号</h3>
      <p>把原本排好的一副小牌切成两叠。每次可以从任意一叠的顶部取牌，取走的牌按顺序排在一起。</p>
      <div className="example-packets">
        <div>
          <span>上叠</span>
          <ExampleCards ids={[0, 1, 2, 3]} />
        </div>
        <div>
          <span>下叠</span>
          <ExampleCards ids={[4, 5, 6, 7]} />
        </div>
      </div>
      <button
        className="minor"
        onClick={() => setInterleaved(!interleaved)}
        aria-expanded={interleaved}
      >
        {interleaved ? '收起交错示例' : '看两叠牌交错'}
      </button>
      {interleaved && (
        <div className="example-interleave">
          <ExampleCards ids={exampleOrder} />
          <p>
            在新牌序里从左往右找，1 → 2 → 3 → 4 仍按原来的先后出现，5 → 6 → 7 → 8
            也是。中间可以夹着另一叠的牌。沿原编号数到 5 时，5 落在了 4 的左边，所以从 5
            另起一条链。
          </p>
          <p>
            <strong>这就是两条顺序链。</strong>给每条链涂一种颜色，在整副牌里就能把它们认出来。
          </p>
        </div>
      )}
    </section>
  );
}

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
      <RainbowExample />
      <div className="shuffle-rule">
        <h3>普通交错洗牌的 GSR 模型</h3>
        <p>
          GSR 是 Gilbert–Shannon–Reeds
          的缩写。它用两步模拟手洗牌。先随机把牌切成两叠，然后逐张交错。每一步从某叠出牌的概率等于那叠剩余张数除以两叠总数。上叠剩
          18 张、下叠剩 12 张时，从上叠出牌的概率是 18 / (18 + 12) = 60%。
        </p>
        {round > 0 && (
          <p>
            上次切成 {cut} 张和 {52 - cut} 张，第一张来自上叠的概率为 {cut} / 52 ≈{' '}
            {percentage(cut / 52)}。
          </p>
        )}
      </div>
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
        {cardLabel(card)} 所在的链有 {groups.filter((id) => id === chain).length}{' '}
        张。牌角的小数字是原始编号。同色牌保持这些编号的先后顺序。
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
          min(2ᵏ, 52) 条链。GSR 模型的切点服从二项分布 B(52, ½)。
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

export function CycleExperiment({
  record,
  original,
  marked,
}: {
  record: (evidence: string) => void;
  original: number[];
  marked: number;
}) {
  const [base, setBase] = useState(original);
  const [editing, setEditing] = useState(false);
  const [first, setFirst] = useState<number>();
  const [tracked, setTracked] = useState(marked);
  const [round, setRound] = useState(0);
  const [verified, setVerified] = useState(false);
  const [auto, setAuto] = useState(false);
  const rounds = useMemo(() => outShuffleTimeline(base), [base]);
  const deck = rounds[round];
  const weaveStart = Math.min(round, 7);
  const toWeave = rounds[weaveStart];
  const matches = deck.filter((id, index) => id === base[index]).length;

  useEffect(() => {
    if (!auto) return;
    const interval = window.setInterval(() => setRound((n) => Math.min(8, n + 1)), 240);
    return () => window.clearInterval(interval);
  }, [auto]);
  useEffect(() => {
    if (round !== 8) return;
    setAuto(false);
    setVerified(sameDeck(deck, base));
  }, [round, deck, base]);

  function select(id: number) {
    if (!editing) return setTracked(id);
    if (first === undefined || first === id) {
      setFirst(first === id ? undefined : id);
      return;
    }
    const next = [...base];
    const left = next.indexOf(first),
      right = next.indexOf(id);
    [next[left], next[right]] = [next[right], next[left]];
    setBase(next);
    setFirst(undefined);
    setTracked(id);
    setEditing(false);
    setVerified(false);
  }

  return (
    <>
      <div className="shuffle-rule">
        <h3>什么是完美外洗？</h3>
        <p>
          把 52 张牌平分成上下两叠，每叠 26
          张。从原来的上半叠先取顶牌，然后从下半叠取一张，严格交替到结束。原来的第一张依然在最上面，最后一张也留在最下面。
        </p>
      </div>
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
      {!editing && (
        <div className="weave-demo" aria-label="两叠牌交错的慢动作">
          <div>
            <span>第 {weaveStart + 1} 次取牌 · 每叠只显示前四张</span>
            <div className="weave-packets">
              {[0, 26].map((start, i) => (
                <div key={start} className="weave-line">
                  <small>{i === 0 ? '上半叠' : '下半叠'}</small>
                  {toWeave.slice(start, start + 4).map((id) => (
                    <Face key={id} id={id} />
                  ))}
                </div>
              ))}
            </div>
          </div>
          <ArrowRight className="weave-arrow" size={19} />
          <div className="weave-line weave-result">
            <span>上、下、上、下……</span>
            <div>
              {rounds[weaveStart + 1].slice(0, 8).map((id) => (
                <Face key={id} id={id} />
              ))}
            </div>
          </div>
        </div>
      )}
      <div className="lab-controls">
        <button
          className="primary-action"
          disabled={editing || auto || round >= 8}
          onClick={() => setRound(round + 1)}
        >
          完美外洗一次
        </button>
        <button className="minor" disabled={editing || round >= 8} onClick={() => setAuto(!auto)}>
          {auto ? '暂停' : '连续外洗到第八轮'}
        </button>
        <button
          className="minor"
          disabled={editing}
          onClick={() => {
            setAuto(false);
            setRound(0);
            setEditing(true);
            setFirst(undefined);
            setVerified(false);
          }}
        >
          <RotateCcw size={15} /> 再换两张作对照
        </button>
      </div>
      <DeckStrip deck={deck} selected={editing ? first : tracked} onSelect={select} />
      <p className="deck-caption">
        {editing
          ? first === undefined
            ? '点击两张不同的牌，把它们交换，做一个你自定的起始牌序。'
            : `已选 ${cardLabel(first)}，再选另一张。`
          : `对照起点是你拍的照片或重新换过的牌。第 ${round} 轮，${matches} / 52 个位置与起点相同。点任意牌可追踪它的路线。`}
      </p>
      {!editing && (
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
            `严格外洗 8 轮，52 个位置全部回到对照起点。追踪 ${cardLabel(tracked)} 的位置为 ${rounds.map((cards) => cards.indexOf(tracked) + 1).join(' → ')}。`,
          )
        }
      >
        记录周期发现
      </button>
    </>
  );
}

export function PeriodProof({ deck: base }: { deck: number[] }) {
  const rounds = outShuffleTimeline(base, 10);
  const firstCycle = rounds.slice(0, 9);
  return (
    <section className="shuffle-rule period-proof" aria-label="为什么恰好是八次">
      <p>先追踪起点第 2 张。它在第 0 到第 8 次的位置依次是下面这些。</p>
      <p className="period-path">
        {firstCycle.map((cards) => cards.indexOf(base[1]) + 1).join(' → ')}
      </p>
      <p>
        这张牌直到第八次才回来，所以前七次里整副牌都没有复位。第十次相当于复位之后又洗两次，它已经再次离开原位。
      </p>
      <table>
        <thead>
          <tr>
            <th scope="col">外洗次数</th>
            <th scope="col">起点第 2 张现在在哪</th>
            <th scope="col">复位张数</th>
          </tr>
        </thead>
        <tbody>
          {[4, 8, 10].map((step) => (
            <tr key={step}>
              <th scope="row">第 {step} 次</th>
              <td>第 {rounds[step].indexOf(base[1]) + 1} 位</td>
              <td>{rounds[step].filter((id, index) => id === base[index]).length} / 52</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p>
        要解释为什么第八次连其他牌也能回来，可以从 0
        开始给位置编号。除最后一张固定外，每轮把位置编号乘 2，再取除以 51 的余数。八轮就等于乘
        2⁸。因为 2⁸ = 256 = 5 × 51 + 1，最后留下的余数就是原来的位置编号。
      </p>
      <a
        href="https://fanchung.ucsd.edu/ron/papers/pre_elmsley.pdf#page=1"
        target="_blank"
        rel="noreferrer"
      >
        完美洗牌与纸牌魔术的数学资料 ↗
      </a>
    </section>
  );
}
