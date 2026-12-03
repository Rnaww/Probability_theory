import { useState } from 'react';
import { PERMUTATIONS } from '../analysis/permutationAnalysis';

const age = 13_800_000_000;
const people = 8_000_000_000n;
const secondsInYear = 31_557_600n;
export const maxAttempts = BigInt(age) * people * secondsInYear;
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
        <span style={{ width: `${(value / max) * 100}%` }} />
      </div>
    </div>
  );
}

export function exactInteger(n: bigint) {
  return n.toLocaleString('en-US');
}

export function FullNumbers({ values }: { values: { label: string; value: bigint }[] }) {
  return (
    <details className="math-note full-numbers">
      <summary>展开完整数字</summary>
      {values.map(({ label, value }) => (
        <p key={label}>
          <strong>{label}</strong>
          <code>{exactInteger(value)}</code>
        </p>
      ))}
    </details>
  );
}

const displayChance = (p: number) => p.toExponential(2).replace('e', ' × 10^');

export function OddsExperiment({ record }: { record: (evidence: string) => void }) {
  const [slider, setSlider] = useState(0);
  const [mode, setMode] = useState<'specific' | 'history'>('specific');
  const years = slider === 100 ? age : Math.round(age ** (slider / 100));
  const attempts = BigInt(years) * people * secondsInYear;
  const history = mode === 'history';
  const oneTry = 1 / Number(PERMUTATIONS);
  const limit = Number(attempts) * oneTry;
  // Compute the complement without rounding 1 - oneTry to 1. In this experiment
  // M * oneTry stays tiny, so the first overlap term estimates the gap.
  const repeatedChance = -Math.expm1(Number(attempts) * Math.log1p(-oneTry));
  const gap = (limit * (Number(attempts - 1n) * oneTry)) / 2;
  return (
    <>
      <div className="lab-controls">
        <button className="chip" aria-pressed={!history} onClick={() => setMode('specific')}>
          反复洗，找这张照片
        </button>
        <button className="chip" aria-pressed={history} onClick={() => setMode('history')}>
          现在洗一次，比对历史
        </button>
      </div>
      <div className="shuffle-rule">
        {history ? (
          <p>
            先把历史洗出的牌序存起来，再均匀洗出一副新牌。只要新牌序出现在这些记录中，就算命中。重复的旧牌序合并成一条。
          </p>
        ) : (
          <>
            <p>
              照片固定了 <strong>一种目标牌序</strong>
              。每次独立、均匀地洗出一副，只看它是否和照片一模一样。洗很多次时，计算的是
              <strong>至少命中一次</strong>的概率。
            </p>
            <p>
              单次命中率为 1 / 52!。按这个模型一直洗，平均要等 52!
              次才第一次命中，实际可能早得多，也可能晚得多。
            </p>
          </>
        )}
      </div>
      <label className="year-slider">
        假设 80 亿人每人每秒洗一副，持续 <strong>{years.toLocaleString('en-US')} 年</strong>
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
      <p className="deck-caption">
        第一张有 52 种选法，第二张有 51 种，一直乘到最后只剩 1 种，乘起来就是 52! 种牌序。
      </p>
      <div className="scale-comparison" role="group" aria-label="洗牌次数与排列总数的对数对比">
        <ScaleBar
          label={history ? '不同旧牌序数的上限 M' : '独立洗牌次数 M'}
          value={Math.log10(Number(attempts))}
          amount={`${attempts.toString().length} 位数`}
          max={70}
        />
        <ScaleBar
          label="全部牌序 52!"
          value={logPermutations}
          amount={`${PERMUTATIONS.toString().length} 位数`}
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
        <span>{history ? '再洗一次，比对历史' : '独立洗 M 次，至少一次洗回照片'}</span>
        <strong>
          {history
            ? `实际概率为 K / 52!，上限约为 ${displayChance(limit)}`
            : `1 − (1 − 1 / 52!)ᴹ ≈ ${displayChance(repeatedChance)}`}
        </strong>
        {history && <p>K 是去重后的旧牌序数。M 是总尝试次数。</p>}
      </div>
      <div className="shuffle-rule probability-compare">
        <h3>为什么显示的数字一样？</h3>
        <p>
          同样用 M 次尝试来比较，
          <strong>反复洗中照片的概率，比 M / 52! 小约 {displayChance(gap)}</strong>
          。这个差距太小，显示到三位有效数字时看不出来。比对历史时，实际概率还取决于去重后有多少种旧牌序。
        </p>
        <details>
          <summary>拿三张牌试算一次</summary>
          <p>
            三张牌共有 6 种排法。独立洗 3 次，至少一次命中同一个目标的概率是 1 − (5/6)³，约为{' '}
            <strong>42.13%</strong>。要是手里恰好有 3
            种不同的旧牌序，现在只洗一次，命中其中任意一种的概率是 3/6，也就是 <strong>50%</strong>
            。
          </p>
          <p>
            把多次尝试的单次命中概率直接相加，会把同时命中两次的情况多算一遍。在 52
            张牌的实验里，这部分重叠极小。
          </p>
        </details>
      </div>
      <FullNumbers
        values={[
          { label: '假想洗牌总次数 M', value: attempts },
          { label: '全部牌序数 52!', value: PERMUTATIONS },
        ]}
      />
      <details className="math-note">
        <summary>概率是怎么算出来的？</summary>
        {history ? (
          <p>
            假如旧记录中有 K 种不同的牌序，均匀洗一次命中的概率是 K / 52!。M 次尝试最多留下 M
            种，所以用 M / 52! 给出上限。
          </p>
        ) : (
          <p>
            一次没洗回去的概率是 1 − 1 / 52!。假设每次洗牌相互独立，连续 M
            次全都没洗回去的概率就是它的 M 次方。用 1
            减去这个结果，就得到至少一次洗回去的概率。魔术里八次必定复位，依靠的是每轮完全相同的外洗规则。
          </p>
        )}
      </details>
      <button
        className="primary-action"
        disabled={years !== age || !history}
        onClick={() =>
          record(
            `138 亿年内，假想共洗 ${exactInteger(attempts)} 次。再均匀洗出一副新牌，撞上任一旧记录的概率上限约为 ${displayChance(limit)}。`,
          )
        }
      >
        记录概率发现
      </button>
    </>
  );
}
