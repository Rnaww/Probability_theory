import { useState } from 'react';
import { capacity, PERMUTATIONS, REQUIRED_BITS } from '../analysis/permutationAnalysis';
import { FullNumbers, ScaleBar, exactInteger } from './Numbers';

const options = [8, 16, 32, 64, 128, 225, REQUIRED_BITS, 256];
const required = [32, 225, REQUIRED_BITS];
const arrangements = ['A · 2 · 3', 'A · 3 · 2', '2 · A · 3', '2 · 3 · A', '3 · A · 2', '3 · 2 · A'];
export const capacityEvidence = `32 bit 只能提供 ${exactInteger(1n << 32n)} 个不同编号。225 bit 仍少于 52!，226 bit 第一次能给每种牌序分到一个编号。`;

export function CapacityExperiment({ record }: { record: (evidence: string) => void }) {
  const [demoBits, setDemoBits] = useState(2);
  const [bits, setBits] = useState(32);
  const [visited, setVisited] = useState([32]);
  const states = capacity(bits);
  const demoSlots = 1 << demoBits;
  return (
    <>
      <div className="shuffle-rule">
        <h3>给每一种牌序发一个编号</h3>
        <p>
          想象电脑只存一个二进制编号，靠一套规则把编号还原成牌序。每一位都有 0、1 两种写法，所以{' '}
          <strong>b 位能写出 2ᵇ 个不同的编号</strong>。
        </p>
      </div>
      <section className="capacity-demo" aria-label="三张牌的编号练习">
        <header>
          <h3>拿 A、2、3 三张牌试试</h3>
          <p>三张牌有 6 种排法。切换位数，看看能给几种排法发到编号。</p>
        </header>
        <div className="lab-controls">
          {[2, 3].map((n) => (
            <button
              className="chip"
              key={n}
              aria-pressed={demoBits === n}
              onClick={() => setDemoBits(n)}
            >
              {n} bit 编号
            </button>
          ))}
        </div>
        <ul className="capacity-slots">
          {Array.from({ length: Math.max(demoSlots, arrangements.length) }, (_, i) => (
            <li
              key={i}
              className={
                i >= demoSlots ? 'no-code' : i >= arrangements.length ? 'spare-code' : undefined
              }
            >
              <code>{i < demoSlots ? i.toString(2).padStart(demoBits, '0') : '分不到编号'}</code>
              <strong>{arrangements[i] ?? '空余编号'}</strong>
            </li>
          ))}
        </ul>
        <p role="status">
          {demoBits === 2
            ? '只有 4 个编号，两种排法分不到。'
            : '有 8 个编号，六种排法都分得到，还空出两个。'}
        </p>
      </section>
      <div className="batch-section">
        <h3>换成整副 52 张牌</h3>
        <div className="lab-controls bits-control" aria-label="牌序编号位数">
          {options.map((n) => (
            <button
              className="chip"
              key={n}
              aria-pressed={bits === n}
              onClick={() => {
                setBits(n);
                setVisited((values) => (values.includes(n) ? values : [...values, n]));
              }}
            >
              {n} bit
            </button>
          ))}
        </div>
        <div className="scale-comparison">
          <ScaleBar
            label={`${bits} 位能写出的编号（2^${bits}）`}
            value={states.logStates}
            amount={
              bits <= 64 ? exactInteger(states.states) : `${states.states.toString().length} 位数`
            }
          />
          <ScaleBar label="所有牌序 52!" value={states.logPermutations} amount="68 位数" muted />
          <div className="scale-axis">
            <span>10⁰</span>
            <span>10²⁰</span>
            <span>10⁴⁰</span>
            <span>10⁶⁰</span>
            <span>10⁸⁰</span>
          </div>
        </div>
        <div className="lab-result" aria-live="polite">
          <span>每种牌序都能分到一个编号吗？</span>
          <strong>
            {states.sufficient
              ? bits === REQUIRED_BITS
                ? '226 bit 第一次达到全覆盖所需的数量'
                : '编号足够，并且还有空余'
              : '编号数量不足，必然有牌序分不到'}
          </strong>
        </div>
        <FullNumbers
          values={[
            { label: `2^${bits} 个编号`, value: states.states },
            { label: '52! 种牌序', value: PERMUTATIONS },
          ]}
        />
        <details className="math-note">
          <summary>能编码全部牌序，与均匀洗牌有什么关系？</summary>
          <p>
            如果电脑用固定规则把一个编号变成一副牌，编号数量决定了最多可能出现多少种牌序。2²²⁵ &lt;
            52! ≤ 2²²⁶，所以最低需要 226 bit。
          </p>
          <p>
            给全部牌序分完编号后，还得让每个牌序等可能。就像三张牌练习里的 8
            个编号，可以抽到两个空号时重抽，让六个有效编号机会相等。
          </p>
        </details>
      </div>
      <p className="deck-caption">
        试过 3 bit 的小练习，并比较整副牌的 32、225、226 bit 后，就能记录发现。
      </p>
      <button
        className="primary-action"
        disabled={demoBits !== 3 || !required.every((n) => visited.includes(n))}
        onClick={() => record(capacityEvidence)}
      >
        记录容量发现
      </button>
    </>
  );
}
