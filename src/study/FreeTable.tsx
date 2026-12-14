import { useEffect, useState } from 'react';
import { ArrowLeft, Award, Check, Layers2, RotateCcw, Shuffle, Target } from 'lucide-react';
import { motion, useReducedMotion } from 'framer-motion';
import { perfectOutShuffle } from '../algorithms/perfectOutShuffle';
import { fisherYates } from '../algorithms/fisherYates';
import { cryptoRandom } from '../algorithms/randomGenerator';
import { cardLabel } from '../components/cardData';
import { Face } from './cards';
import './free.css';

const medals = [
  ['八次归位', '用 52 张牌连续外洗 8 次，整副复原'],
  ['各走各路', '找到一张先于整副牌回到原位的移动牌'],
  ['大数观察员', '累计观察 1,000 次随机打乱'],
];
// Preserve the original storage IDs of the three standard-deck awards.
const medalIds = [0, 3, 4];
const medalKey = 'deck-study-awards';
function readMedals(): number[] {
  try {
    const ids = JSON.parse(localStorage.getItem(medalKey) ?? '[]');
    return medals.flatMap((_, i) => (Array.isArray(ids) && ids.includes(medalIds[i]) ? [i] : []));
  } catch {
    return [];
  }
}

const percent = (fraction: number) => (fraction * 100).toFixed(2) + '%';

function newSeries(deck: number[]) {
  return { baseline: deck, deck, count: 0, history: [deck] };
}

function Workbench({
  initial,
  marker,
  badges,
  unlock,
}: {
  initial: number[];
  marker: number;
  badges: number[];
  unlock: (ids: number[]) => void;
}) {
  const [selected, select] = useState(marker);
  const [series, setSeries] = useState(() => newSeries(initial));
  const { baseline, deck, count, history } = series;
  const n = deck.length;
  const reduce = useReducedMotion();
  const [samples, setSamples] = useState(() => ({
    total: 0,
    previous: initial,
    hits: Array.from({ length: n }, () => Array<number>(n).fill(0)),
  }));
  const [notice, setNotice] = useState('');
  const [slot, setSlot] = useState(0);
  const start = baseline.indexOf(selected);
  const position = deck.indexOf(selected);
  const matches = deck.filter((id, i) => baseline[i] === id).length;
  const path = history.map((cards) => cards.indexOf(selected) + 1);
  const hits = samples.hits[selected];
  const max = Math.max(1, ...hits, samples.total / n);
  const early = matches < n && start === position && path.some((p) => p !== start + 1);

  useEffect(() => {
    const earned = [n === 52 && count === 8 && matches === n, early, samples.total >= 1000].flatMap(
      (ok, i) => (ok && !badges.includes(i) ? [i] : []),
    );
    if (earned.length) {
      unlock(earned);
      setNotice('解锁成就 · ' + earned.map((i) => medals[i][0]).join('、'));
    }
  }, [badges, count, matches, early, samples.total, n, unlock]);

  function randomize(times: number) {
    const rng = cryptoRandom();
    const hits = samples.hits.map((row) => row.slice());
    let last = deck;
    let previous = deck;
    for (let i = 0; i < times; i++) {
      previous = last;
      last = fisherYates(last, rng);
      last.forEach((id, j) => hits[id][j]++);
    }
    setSamples({ total: samples.total + times, hits, previous });
    setSeries(newSeries(last));
    setNotice('');
  }
  function out() {
    const next = perfectOutShuffle(deck);
    setSeries({ baseline, deck: next, count: count + 1, history: [...history.slice(-20), next] });
    setNotice('');
  }
  return (
    <>
      <section className="free-felt">
        <div className="lab-controls">
          <button className="primary-action" onClick={out}>
            <Layers2 size={17} />
            完美外洗 1 次
          </button>
          <button className="minor" onClick={() => randomize(1)}>
            <Shuffle size={16} />
            随机打乱 1 次
          </button>
          <button
            className="minor"
            disabled={count === 0}
            onClick={() => {
              setSeries(newSeries(baseline));
              setNotice('');
            }}
          >
            <RotateCcw size={15} />
            回到本轮起点
          </button>
        </div>
        <p>从开场照片里的 52 张牌出发。试试先随机打乱，再连续外洗八次。</p>
        <div className={'study-deck free-grid size-' + n} aria-label={'完整牌组，共 ' + n + ' 张'}>
          {deck.map((id, i) => (
            <motion.button
              key={id}
              layout={reduce ? false : 'position'}
              transition={{ duration: 0.32 }}
              aria-label={`追踪${cardLabel(id)}，第 ${i + 1} 位`}
              aria-pressed={id === selected}
              className={count && baseline[i] === id ? 'home-slot' : ''}
              onClick={() => {
                select(id);
                setNotice('');
              }}
            >
              <Face id={id} />
              <span className="card-position">{i + 1}</span>
            </motion.button>
          ))}
        </div>
        <div className="free-score" aria-live="polite">
          <b>连续外洗 {count} 次</b>
          <span>
            原位 {matches} / {n} 张
          </span>
          <strong>
            {count === 0
              ? '点任意牌追踪'
              : matches === n
                ? '整副复原！'
                : '还有 ' + (n - matches) + ' 张没回来'}
          </strong>
        </div>
        <p>每次随机打乱都会设定新的外洗起点。金框是追踪牌，绿色位置号表示该牌已在原位。</p>
      </section>
      <aside className="free-side">
        <h2>
          <Target size={19} />
          追踪 {cardLabel(selected)}
        </h2>
        <div className="free-position">
          {count === 0 && samples.total
            ? '打乱前 ' + (samples.previous.indexOf(selected) + 1)
            : '起点 ' + (start + 1)}{' '}
          <span>→</span> 现在第 {position + 1} 位
        </div>
        {count === 0 && samples.total > 0 ? (
          <p>刚才最后一次随机打乱的位置变化。现在从第 {start + 1} 位开始追踪外洗。</p>
        ) : (
          <div className="free-path" aria-label="外洗位置轨迹">
            {path.map((p, i) => (
              <span key={i} title={'第 ' + (count - path.length + i + 1) + ' 次'}>
                {p}
              </span>
            ))}
          </div>
        )}
        <p>
          {count > 20 && '仅显示最近 21 个位置。'}
          {count && matches === n
            ? `2 的 ${count} 次方除以 ${n - 1} 余 1，每个位置都回来了。`
            : start === 0 || start === n - 1
              ? '首尾两张始终不动。换张中间的牌试试。'
              : early
                ? '它先回来了！一张牌复位，整副牌仍可能没复原。'
                : '猜猜下一步？从第 1 位开始数，上半叠去奇数位，下半叠去偶数位。'}
        </p>
        <h2>
          <Award size={20} />
          成就 {badges.length} / {medals.length}
        </h2>
        <div className="free-unlock" role="status">
          {notice}
        </div>
        {medals.map(([title, goal], i) => (
          <div className={'free-award' + (badges.includes(i) ? ' won' : '')} key={title}>
            <span>{badges.includes(i) ? <Check size={15} /> : i + 1}</span>
            <div>
              <b>{title}</b>
              <p>{goal}</p>
            </div>
          </div>
        ))}
      </aside>
      <section className="free-stats">
        <div className="lab-controls">
          <h2>{cardLabel(selected)} 最常落在哪一位？</h2>
          <button className="minor" onClick={() => randomize(1000)}>
            随机打乱 1,000 次
          </button>
        </div>
        <p>
          每根柱子代表一个位置，虚线是均匀打乱的理论概率 1 / {n} ≈ {percent(1 / n)}
          。只统计随机打乱，外洗不计入。点柱子查次数，换牌查看同一批实验。
        </p>
        <div className="free-bars">
          <i style={{ bottom: (samples.total / n / max) * 100 + '%' }} />
          {hits.map((value, i) => (
            <button
              key={i}
              aria-label={`第 ${i + 1} 位，${value} 次`}
              aria-pressed={slot === i}
              onClick={() => setSlot(i)}
            >
              <span style={{ height: (value / max) * 100 + '%' }} />
              {(!i || (i + 1) % 10 === 0) && <small>{i + 1}</small>}
            </button>
          ))}
        </div>
        <p>
          第 {slot + 1} 位 ·{' '}
          {samples.total
            ? `${hits[slot]} / ${samples.total.toLocaleString()} 次，实测频率 ${percent(hits[slot] / samples.total)}。即使各位置等可能，实际次数也会有起伏。`
            : '还没有样本。先打乱一次，再试一千次。'}
        </p>
      </section>
    </>
  );
}

export function FreeTable({
  photo,
  marker,
  leave,
}: {
  photo: number[];
  marker: number;
  leave: () => void;
}) {
  const [badges, setBadges] = useState(readMedals);
  function unlock(ids: number[]) {
    const next = [...badges, ...ids];
    setBadges(next);
    try {
      localStorage.setItem(medalKey, JSON.stringify(next.map((i) => medalIds[i])));
    } catch {
      /* Keep session awards. */
    }
  }
  return (
    <section className="free-table">
      <div className="lab-controls free-title">
        <button className="minor" onClick={leave}>
          <ArrowLeft size={16} />
          返回通关页
        </button>
        <h1>自由实验台</h1>
      </div>
      <Workbench initial={photo} marker={marker} badges={badges} unlock={unlock} />
      <p>离开会清空本轮实验，已解锁的成就保留在本机。</p>
    </section>
  );
}
