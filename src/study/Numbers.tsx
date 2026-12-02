import { useState } from 'react';
import { cardLabel } from '../components/cardData';
import { factorial, PERMUTATIONS, scientific } from '../analysis/permutationAnalysis';
import { Face } from './cards';

const age = 13_800_000_000;
const people = 8_000_000_000n;
const secondsInYear = 31_557_600n;
const logPermutations = Math.log10(Number(PERMUTATIONS));

export function CountExperiment({ record }: { record: (evidence: string) => void }) {
  const [picked, setPicked] = useState<number[]>([]);
  const [size, setSize] = useState(3);
  const remaining = size - picked.length;
  const cards = [0, 13, 26, 39, 12, 24, 33, 48, 7].slice(0, size);
  const completed = picked.length === size;
  const steps = Array.from({ length: size }, (_, i) => size - i);
  return (
    <>
      <div className="lab-controls" aria-label="用多少张牌做实验">
        {[2, 3, 5, 9].map((n) => (
          <button
            key={n}
            className="chip"
            aria-pressed={size === n}
            onClick={() => {
              setSize(n);
              setPicked([]);
            }}
          >
            {n} 张牌
          </button>
        ))}
      </div>
      <div className="placement" aria-label="按顺序填牌">
        {steps.map((options, index) => (
          <div key={options} className={picked[index] === undefined ? 'empty-slot' : 'filled-slot'}>
            {picked[index] === undefined ? <span>{index + 1}</span> : <Face id={picked[index]} />}
            <small>{options} 种选择</small>
          </div>
        ))}
      </div>
      <div className="pick-hand" aria-label="可以放入的牌">
        {cards.map((id) => (
          <button
            key={id}
            disabled={picked.includes(id)}
            onClick={() => setPicked([...picked, id])}
            aria-label={`放入 ${cardLabel(id)}`}
          >
            <Face id={id} />
          </button>
        ))}
      </div>
      <div className="lab-result" aria-live="polite">
        <span>{completed ? '把每个位置的选法相乘' : `下一格还有 ${remaining} 种选法`}</span>
        <strong>
          {completed
            ? `${steps.join(' × ')} = ${factorial(size).toLocaleString('en-US')}`
            : `${factorial(remaining).toLocaleString('en-US')} 种方式填完剩余位置`}
        </strong>
      </div>
      <details className="math-note" open={completed || undefined}>
        <summary>从小牌组到 52 张</summary>
        <p>
          2 张有 2 种，3 张有 6 种，5 张有 120 种，9 张已有 362,880 种。52 张的第一格有 52
          种选法，第二格有 51 种，最后一格只有 1 种。
        </p>
        <strong>52! ≈ {scientific(PERMUTATIONS)}</strong>
        <code className="long-number">{PERMUTATIONS.toLocaleString('en-US')}</code>
      </details>
      <div className="lab-controls">
        <button
          className="minor"
          disabled={!picked.length}
          onClick={() => setPicked(picked.slice(0, -1))}
        >
          撤回一张
        </button>
        <button
          className="primary-action"
          disabled={!completed}
          onClick={() =>
            record(
              `亲手排了 ${size} 张牌，推得 ${size}! = ${factorial(size).toLocaleString('en-US')}。完整牌组有 52! 种排列，共 68 位。`,
            )
          }
        >
          记录排列发现
        </button>
      </div>
    </>
  );
}

export function ScaleBar({
  label,
  value,
  amount,
  max = 80,
  muted = false,
}: {
  label: string;
  value: number;
  amount: string;
  max?: number;
  muted?: boolean;
}) {
  return (
    <div className={`scale-row${muted ? ' reference' : ''}`}>
      <div>
        <span>{label}</span>
        <strong>{amount}</strong>
      </div>
      <div className="scale-track">
        {value === 0 ? (
          <span className="scale-origin" />
        ) : (
          <span style={{ width: `${(value / max) * 100}%` }} />
        )}
      </div>
    </div>
  );
}

export function OddsExperiment({ record }: { record: (evidence: string) => void }) {
  const [slider, setSlider] = useState(0);
  const years = slider === 100 ? age : Math.round(age ** (slider / 100));
  const [mode, setMode] = useState<'specific' | 'history'>('specific');
  const attempts = BigInt(years) * people * secondsInYear;
  const history = mode === 'history';
  const possibleMatches = history ? attempts : 1n;
  const logMatches = Math.log10(Number(possibleMatches));
  const chance = Number(possibleMatches) / Number(PERMUTATIONS);
  return (
    <>
      <div className="lab-controls">
        <button
          className="chip"
          aria-pressed={mode === 'specific'}
          onClick={() => setMode('specific')}
        >
          命中指定牌序
        </button>
        <button
          className="chip"
          aria-pressed={mode === 'history'}
          onClick={() => setMode('history')}
        >
          撞上任一旧牌序
        </button>
      </div>
      {history && (
        <>
          <label className="year-slider">
            让 80 亿人每人每秒洗一副，连续洗 <strong>{years.toLocaleString('zh-CN')} 年</strong>
            <input
              type="range"
              aria-label="假想连续洗牌年数"
              min={0}
              max={100}
              value={slider}
              onChange={(e) => setSlider(Number(e.target.value))}
            />
          </label>
          <div className="lab-controls">
            <button className="minor" onClick={() => setSlider(0)}>
              从 1 年算起
            </button>
            <button className="minor" onClick={() => setSlider(100)}>
              拉到 138 亿年
            </button>
          </div>
        </>
      )}
      <div
        className="scale-comparison"
        role="group"
        aria-label="可命中的牌序数与排列总数的对数对比"
      >
        <ScaleBar
          label={history ? '可命中的旧牌序数（最多 M 种）' : '可命中的指定牌序数'}
          value={logMatches}
          amount={history ? `约 ${scientific(attempts)} 种` : '1 种'}
          max={70}
        />
        <ScaleBar
          label="所有牌序 52!"
          value={logPermutations}
          amount={scientific(PERMUTATIONS)}
          max={70}
          muted
        />
        <div className="scale-axis">
          <span>10⁰</span>
          <span>10¹⁰</span>
          <span>10²⁰</span>
          <span>10³⁰</span>
          <span>10⁴⁰</span>
          <span>10⁵⁰</span>
          <span>10⁶⁰</span>
          <span>10⁷⁰</span>
        </div>
      </div>
      <div className="lab-result" aria-live="polite">
        <span>{history ? '命中任一旧记录的概率上限' : '命中一份指定记录的概率'}</span>
        <strong>
          {history ? 'M / 52!' : '1 / 52!'} ≈ {chance.toExponential(2).replace('e', ' × 10^')}
        </strong>
      </div>
      <p className="deck-caption">
        {history
          ? '每次尝试至多增加一种旧牌序。重复的旧牌序只算一种，所以上条标出的是上限。'
          : '指定的照片只对应一种排列。这一种就标在对数尺的起点。'}
      </p>
      <details className="math-note">
        <summary>这个估计依赖什么？</summary>
        <p>
          把旧记录视为固定，且新牌序相对它们是均匀抽取的。如果旧记录中有 K
          种不同牌序，命中其中任一份的概率正好是 K / 52!。因为 K 不会超过尝试次数 M，所以用 M
          给出上限。这与「所有历史样本两两之间有没有碰撞」是两个问题。
        </p>
      </details>
      <button
        className="primary-action"
        disabled={years !== age || !history}
        onClick={() =>
          record(
            `138 亿年内，假想尝试共约 ${scientific(attempts)} 次。均匀洗出的一副新牌命中任一旧牌序的上限约 ${chance.toExponential(2)}。`,
          )
        }
      >
        记录概率发现
      </button>
    </>
  );
}
