import { useEffect, useMemo, useRef, useState } from 'react';
import { BarChart3, Layers3, Pause, Play, RotateCcw, Shuffle, Square } from 'lucide-react';
import { CaseLayout, CaptureEvidence } from '../components/CaseLayout';
import { Deck, chainColor } from '../components/Deck';
import { ChartPanel, chartAxis } from '../components/ChartPanel';
import { useStore } from '../state/store';
import { analyzeDeck, orderedDeck } from '../analysis/sequenceAnalysis';
import { riffleShuffleTrace } from '../algorithms/riffleShuffle';
import { cryptoRandom } from '../algorithms/randomGenerator';
import type { BatchResult } from '../analysis/shuffleStatistics';
export function Case001() {
  const { state, setState } = useStore(),
    { deck, count, batch } = state.riffle;
  const [target, setTarget] = useState(7),
    [auto, setAuto] = useState(false),
    [busy, setBusy] = useState(false),
    [trials, setTrials] = useState(10000),
    [progress, setProgress] = useState(0),
    [notice, setNotice] = useState(''),
    [view, setView] = useState<'mean' | 'histogram'>('mean');
  const [pending, setPending] = useState<{ cut: number; deck: number[] } | null>(null);
  const worker = useRef<Worker | null>(null),
    rng = useRef(cryptoRandom()),
    metrics = analyzeDeck(deck);
  useEffect(() => () => worker.current?.terminate(), []);
  function once() {
    if (count < 12 && !pending) setPending(riffleShuffleTrace(deck, rng.current));
  }
  useEffect(() => {
    if (!pending) return;
    const timer = setTimeout(() => {
      setState((s) => ({
        ...s,
        riffle: { ...s.riffle, deck: pending.deck, count: s.riffle.count + 1 },
      }));
      setPending(null);
    }, 450);
    return () => clearTimeout(timer);
  }, [pending, setState]);
  useEffect(() => {
    if (!auto || pending) return;
    if (count >= target) {
      setAuto(false);
      return;
    }
    const timer = setTimeout(once, 700);
    return () => clearTimeout(timer);
  }, [auto, count, target, pending]);
  function runTarget() {
    setAuto(false);
    setState((s) => ({ ...s, riffle: { ...s.riffle, deck: orderedDeck(), count: 0 } }));
    if (target > 0) setAuto(true);
  }
  function cancel() {
    worker.current?.terminate();
    worker.current = null;
    setBusy(false);
    setNotice('本轮已取消，未完成的数据不进入报告。先前完成的统计结果仍可查看。');
  }
  function simulate() {
    if (busy) return;
    setBusy(true);
    setProgress(0);
    setNotice('');
    try {
      const w = new Worker(new URL('../workers/statistics.worker.ts', import.meta.url), {
        type: 'module',
      });
      worker.current = w;
      w.onmessage = (
        e: MessageEvent<{ type: string; value?: number; result?: BatchResult; message?: string }>,
      ) => {
        if (worker.current !== w) return;
        if (e.data.type === 'progress') setProgress(e.data.value!);
        else if (e.data.type === 'complete') {
          setState((s) => ({ ...s, riffle: { ...s.riffle, batch: e.data.result! } }));
          setProgress(1);
          setBusy(false);
          setNotice('批量实验完成，可收录证据。');
          w.terminate();
          worker.current = null;
        } else {
          setNotice(e.data.message || '实验失败，请重试。');
          setBusy(false);
          w.terminate();
          worker.current = null;
        }
      };
      w.onerror = () => {
        if (worker.current !== w) return;
        setBusy(false);
        setNotice('统计模块未能运行，请重试。');
        w.terminate();
        worker.current = null;
      };
      w.postMessage({ count: trials });
    } catch {
      setBusy(false);
      setNotice('浏览器无法启动统计模块，请换用现代浏览器重试。');
    }
  }
  const option = useMemo(() => {
    if (!batch) return {};
    const base = {
      tooltip: { trigger: 'axis' },
      grid: { left: 45, right: 20, top: 42, bottom: 35 },
      legend: { textStyle: { color: '#a7b5be' }, top: 0, itemWidth: 14 },
      xAxis: {
        ...chartAxis,
        type: 'category',
        data:
          view === 'mean'
            ? Array.from({ length: 13 }, (_, i) => i)
            : Array.from({ length: 52 }, (_, i) => i + 1),
        name: view === 'mean' ? '次数' : '链数',
        nameTextStyle: { color: '#788c99' },
      },
      yAxis: {
        ...chartAxis,
        type: 'value',
        name: view === 'mean' ? '平均链数' : '样本数',
        nameTextStyle: { color: '#788c99' },
      },
    };
    return {
      ...base,
      series:
        view === 'mean'
          ? [
              {
                name: 'GSR 交错洗牌',
                type: 'line',
                smooth: true,
                symbolSize: 5,
                data: batch.gsr.map((x) => +x.meanRising.toFixed(3)),
                itemStyle: { color: '#9de7cf' },
                areaStyle: { color: '#9de7cf', opacity: 0.06 },
              },
              {
                name: 'Fisher–Yates 基准',
                type: 'line',
                symbol: 'none',
                lineStyle: { type: 'dashed', width: 1.5 },
                data: batch.gsr.map(() => +batch.baseline.meanRising.toFixed(3)),
                itemStyle: { color: '#ad9deb' },
              },
            ]
          : [
              {
                name: `GSR / ${count} 次`,
                type: 'bar',
                data: batch.gsr[count].histogram.slice(1),
                itemStyle: { color: '#9de7cf' },
              },
              {
                name: 'Fisher–Yates 基准',
                type: 'bar',
                data: batch.baseline.histogram.slice(1),
                itemStyle: { color: '#ad9deb' },
              },
            ],
    };
  }, [batch, view, count]);
  return (
    <CaseLayout id="case001">
      <div className="experiment-grid">
        <section className="panel deck-panel">
          <div className="panel-heading">
            <h2>
              <Layers3 size={17} /> 牌序观察台
            </h2>
            <span className="tiny-label">GSR RIFFLE SHUFFLE</span>
          </div>
          <div className={`deck-stage ${pending ? 'gsr-splitting' : ''}`}>
            <Deck deck={deck} rainbow cut={pending?.cut} />
            <span className="stage-caption">
              {pending
                ? `本次随机切牌：左叠 ${pending.cut} 张 / 右叠 ${52 - pending.cut} 张`
                : '按原始编号着色 · 同色牌属于同一条顺序链'}
            </span>
          </div>
          <div className="metrics-row">
            <div>
              <span>已洗牌</span>
              <strong>
                {count}
                <small> 次</small>
              </strong>
            </div>
            <div>
              <span>顺序链</span>
              <strong>
                {metrics.risingSequences}
                <small> / 52</small>
              </strong>
            </div>
            <div>
              <span>相邻保留</span>
              <strong>
                {(metrics.adjacencyRetention * 100).toFixed(1)}
                <small> %</small>
              </strong>
            </div>
          </div>
          <div className="chain-legend">
            {Array.from({ length: metrics.risingSequences }, (_, i) => (
              <span key={i}>
                <i style={{ background: chainColor(i) }} />
                {i + 1}
              </span>
            ))}
          </div>
          <div className="controls">
            <button
              className="button primary"
              disabled={auto || !!pending || count >= 12}
              onClick={once}
            >
              <Shuffle size={16} /> 洗牌一次
            </button>
            <button
              className="button secondary"
              disabled={!!pending && !auto}
              onClick={() => (auto ? setAuto(false) : runTarget())}
            >
              {auto ? <Pause size={15} /> : <Play size={15} />} {auto ? '暂停' : '自动演示'}
            </button>
            <button
              className="icon-button"
              aria-label="重置 GSR 牌序"
              onClick={() => {
                setAuto(false);
                setPending(null);
                setState((s) => ({ ...s, riffle: { ...s.riffle, deck: orderedDeck(), count: 0 } }));
              }}
            >
              <RotateCcw size={17} />
            </button>
          </div>
          <div className="range-control">
            <label htmlFor="target">
              目标洗牌次数 <b>{target}</b>
            </label>
            <input
              id="target"
              aria-label="目标洗牌次数"
              type="range"
              min="0"
              max="12"
              value={target}
              disabled={auto}
              onChange={(e) => setTarget(+e.target.value)}
            />
            <div>
              <span>0 次</span>
              <span>经典观察点：7 次</span>
              <span>12 次</span>
            </div>
          </div>
        </section>
        <aside className="insights">
          <section className="panel">
            <div className="eyebrow">THE HYPOTHESIS</div>
            <h3>原有顺序，还留下多少？</h3>
            <p>
              交错洗牌保持每叠牌的内部顺序。一轮最多形成两条顺序链，连续 k 轮最多形成 2ᵏ 条，上限为
              52。
            </p>
            <div className="formula">
              R ≤ min(52, 2<sup>k</sup>)
            </div>
            <p className="small muted">
              顺序链允许被其他链隔开，不是直接按屏幕上相邻牌的升降分段。
            </p>
          </section>
          <section className="finding">
            <span className="eyebrow">R-52 / 现场观察</span>
            <p>
              {count === 0
                ? '初始牌序有一条顺序链，全部原始相邻牌对得到保留。开始洗牌，观察结构如何变化。'
                : count < 7
                  ? '牌已经发生明显变化，但仍可找到原来的顺序结构。用批量实验区分单次现象和总体特征。'
                  : '随着次数增加，若干统计特征会接近均匀基准。但七次不是“100% 随机”的开关。'}
            </p>
          </section>
        </aside>
      </div>
      <section className="panel batch-panel">
        <div className="panel-heading">
          <div>
            <div className="eyebrow">REPEAT. MEASURE. COMPARE.</div>
            <h2>
              <BarChart3 size={18} /> 批量实验室
            </h2>
          </div>
          <div className="batch-actions">
            <label>
              独立轨迹{' '}
              <select
                aria-label="批量实验次数"
                value={trials}
                disabled={busy}
                onChange={(e) => setTrials(+e.target.value)}
              >
                <option value={1000}>1,000</option>
                <option value={10000}>10,000</option>
                <option value={50000}>50,000</option>
              </select>
            </label>
            <button className="button primary" onClick={busy ? cancel : simulate}>
              {busy ? <Square size={14} /> : <Play size={14} />} {busy ? '取消实验' : '运行实验'}
            </button>
          </div>
        </div>
        <p className="small muted">
          每条轨迹从有序牌运行到第 12 次；另生成相同数量的 Fisher–Yates 基准样本。
        </p>
        {busy && (
          <div
            className="batch-progress"
            role="progressbar"
            aria-valuenow={Math.round(progress * 100)}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="批量实验进度"
          >
            <i style={{ width: `${progress * 100}%` }} />
            <span>{Math.round(progress * 100)}% · 后台计算中</span>
          </div>
        )}
        <p role="status" className="notice">
          {notice}
        </p>
        {batch ? (
          <>
            <div className="chart-tabs">
              <button className={view === 'mean' ? 'active' : ''} onClick={() => setView('mean')}>
                平均顺序链
              </button>
              <button
                className={view === 'histogram' ? 'active' : ''}
                onClick={() => setView('histogram')}
              >
                当前次数的分布
              </button>
              <span>已完成 {batch.simulationCount.toLocaleString()} 条轨迹</span>
            </div>
            <ChartPanel option={option} label="GSR 顺序链统计与 Fisher–Yates 基准对比" />
            <div className="table-wrap">
              <table>
                <caption>第 {count} 次统计对比</caption>
                <thead>
                  <tr>
                    <th>生成机制</th>
                    <th>平均顺序链</th>
                    <th>平均相邻保留率</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>GSR · {count} 次</td>
                    <td>{batch.gsr[count].meanRising.toFixed(3)}</td>
                    <td>{(batch.gsr[count].meanAdjacency * 100).toFixed(2)}%</td>
                  </tr>
                  <tr>
                    <td>Fisher–Yates</td>
                    <td>{batch.baseline.meanRising.toFixed(3)}</td>
                    <td>{(batch.baseline.meanAdjacency * 100).toFixed(2)}%</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </>
        ) : (
          <div className="empty-chart">
            <BarChart3 size={34} />
            <h3>一次观察是线索，重复实验才有比较。</h3>
            <p>运行后，在这里查看真实计算出的曲线与分布。</p>
          </div>
        )}
        <div className="method-note">
          <span>方法说明</span>
          <p>
            这些指标帮助观察混合过程，不能单独证明整个排列分布均匀。七次是特定 GSR
            模型下的经典近似混合结论。
            <a
              href="https://www2.stat.duke.edu/~scs/Courses/Stat376/Papers/ConvergeRates/Shuffling/BayerDiaconis1992.pdf"
              target="_blank"
              rel="noreferrer"
            >
              阅读 Bayer–Diaconis 原论文 ↗
            </a>
          </p>
        </div>
      </section>
      <CaptureEvidence
        id="case001"
        ready={!!batch && !busy && !pending && !auto}
        hint="完成批量实验后，收录当前牌序与整轮统计结果。"
        next="/case002"
      />
    </CaseLayout>
  );
}
