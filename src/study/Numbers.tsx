import { useState } from 'react';
import { PERMUTATIONS, scientific } from '../analysis/permutationAnalysis';

const age = 13_800_000_000;
const people = 8_000_000_000n;
const secondsInYear = 31_557_600n;
const logPermutations = Math.log10(Number(PERMUTATIONS));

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
      <p className="deck-caption">
        排出一副牌，第一位有 52 种选法，第二位有 51 种，一直到最后只剩 1 种。乘起来就是 52! 种牌序。
      </p>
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
