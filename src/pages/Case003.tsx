import { useMemo, useState } from 'react';
import { Check, Cpu, Dice5, Play, Repeat2 } from 'lucide-react';
import { useStore } from '../state/store';
import {
  BIT_OPTIONS,
  PERMUTATIONS,
  REQUIRED_BITS,
  capacity,
  scientific,
} from '../analysis/permutationAnalysis';
import { cryptoRandom, mulberry32, parseSeed } from '../algorithms/randomGenerator';
import { fisherYates } from '../algorithms/fisherYates';
import { orderedDeck, sameDeck } from '../analysis/sequenceAnalysis';
import { Deck } from '../components/Deck';
import { ChartPanel, chartAxis } from '../components/ChartPanel';
import { CaseLayout, CaptureEvidence } from '../components/CaseLayout';
export function Case003() {
  const { state, setState } = useStore(),
    { bits, visited, input, deck, lastSeed, verifiedSeed } = state.seed,
    [notice, setNotice] = useState('');
  const c = capacity(bits),
    valid = parseSeed(input) !== null;
  const option = useMemo(
    () => ({
      grid: { left: 100, right: 30, top: 20, bottom: 40 },
      tooltip: { trigger: 'axis' },
      xAxis: {
        ...chartAxis,
        type: 'value',
        max: 80,
        name: 'log₁₀',
        nameTextStyle: { color: '#9aabb5' },
      },
      yAxis: { ...chartAxis, type: 'category', data: ['牌序总数 52!', `状态数 2^${bits}`] },
      series: [
        {
          type: 'bar',
          barWidth: 28,
          data: [
            { value: c.logPermutations, itemStyle: { color: '#b2a1e9' } },
            { value: c.logStates, itemStyle: { color: '#9de7cf' } },
          ],
          label: { show: true, position: 'insideRight', color: '#132127', formatter: '{c}' },
        },
      ],
    }),
    [bits, c.logPermutations, c.logStates],
  );
  function selectBits(b: number) {
    setState((s) => ({
      ...s,
      seed: { ...s.seed, bits: b, visited: Array.from(new Set([...s.seed.visited, b])) },
    }));
  }
  function generate(replay = false) {
    const seed = replay ? lastSeed : parseSeed(input);
    if (seed === null) {
      setNotice('请输入 0～4,294,967,295 范围内的整数种子。');
      return;
    }
    const result = fisherYates(orderedDeck(), mulberry32(seed));
    const verified = lastSeed === seed && sameDeck(deck, result);
    setState((s) => ({
      ...s,
      seed: {
        ...s.seed,
        input: String(seed),
        deck: result,
        lastSeed: seed,
        verifiedSeed: verified ? seed : s.seed.verifiedSeed,
      },
    }));
    setNotice(
      verified
        ? '验证通过：相同种子、相同算法，得到完全相同的 52 张牌序。'
        : '牌序已生成。现在点击「相同种子重放」，检验确定性。',
    );
  }
  function randomSeed() {
    const seed = cryptoRandom().nextUint32();
    setState((s) => ({ ...s, seed: { ...s.seed, input: String(seed) } }));
    setNotice('新种子已填入，点击「生成牌序」运行。');
  }
  const ready = visited.includes(32) && visited.includes(226) && verifiedSeed !== null;
  return (
    <CaseLayout id="case003">
      <section className="panel capacity-panel">
        <div className="panel-heading">
          <h2>
            <Cpu size={18} /> 状态空间观察台
          </h2>
          <span className="tiny-label">CAPACITY ≠ UNIFORMITY</span>
        </div>
        <p className="muted">如果完整输出只由 b bit 的有效初始状态决定，它最多能生成多少种牌序？</p>
        <div className="bit-options" role="group" aria-label="状态空间位数">
          {BIT_OPTIONS.map((b) => (
            <button
              key={b}
              aria-pressed={bits === b}
              className={bits === b ? 'active' : ''}
              onClick={() => selectBits(b)}
            >
              {b}
              <span> bit</span>
              {visited.includes(b) && <i />}
            </button>
          ))}
        </div>
        <div className="capacity-values">
          <div>
            <span>有效初始状态空间</span>
            <strong>
              2<sup>{bits}</sup>
            </strong>
            <code>{c.states.toLocaleString('en-US')}</code>
          </div>
          <div className="versus">VS</div>
          <div>
            <span>52 张牌的排列空间</span>
            <strong>52!</strong>
            <code>{scientific(PERMUTATIONS)}</code>
          </div>
        </div>
        <ChartPanel
          option={option}
          label={`${bits} bit 状态空间与 52! 的对数比较，分别为 ${c.logStates.toFixed(2)} 和 ${c.logPermutations.toFixed(2)}`}
        />
        <p className="chart-caption">条形长度表示 log₁₀(数量)，并非真实数量比例。</p>
        <div className={`capacity-verdict ${c.sufficient ? 'sufficient' : ''}`}>
          <span>{c.sufficient ? <Check size={21} /> : <Cpu size={21} />}</span>
          <div>
            <h3>
              {c.sufficient ? '理论容量足够，均匀性仍待调查。' : '容量不足，无法覆盖全部排列。'}
            </h3>
            <p>
              {c.sufficient
                ? `${bits === 226 ? '226 bit 是最小整数门槛。' : ''}数量足够并不保证全部牌序可达，也不保证等概率生成。`
                : `状态数只相当于 52! 的 ${c.ratio.toExponential(3)} 倍，少约 ${(c.logPermutations - c.logStates).toFixed(2)} 个数量级。`}
            </p>
          </div>
        </div>
      </section>
      <div className="explanation-grid">
        <section className="panel">
          <div className="eyebrow">THE THRESHOLD</div>
          <h3>为什么是 {REQUIRED_BITS} bit？</h3>
          <div className="formula">2²²⁵ &lt; 52! ≤ 2²²⁶</div>
          <p>用整数精确比较找到最小门槛，不靠浮点四舍五入。状态空间大小只是必要的容量条件。</p>
          <details>
            <summary>展开 52! 的精确整数</summary>
            <code className="big-integer">{PERMUTATIONS.toString()}</code>
          </details>
        </section>
        <section className="finding orange-finding">
          <div className="eyebrow">R-52 / 注意前提</div>
          <p>
            这里讨论由有限初始状态决定完整输出的程序。实际生成器可能拥有更大的状态，或在运行中引入新熵。不能把
            32 bit 的示例推广到所有计算机随机数。
          </p>
        </section>
      </div>
      <section className="panel seed-panel">
        <div className="panel-heading">
          <div>
            <div className="eyebrow">REPLAY THE SAME RANDOMNESS</div>
            <h2>同一个种子，同一副牌？</h2>
          </div>
          <span className="tiny-label">MULBERRY32 + FISHER–YATES</span>
        </div>
        <p className="muted">输入一个 32 位整数作为种子，亲手检验伪随机程序的确定性。</p>
        <div className="seed-controls">
          <label htmlFor="seed">
            32 bit 种子
            <input
              id="seed"
              inputMode="numeric"
              value={input}
              maxLength={30}
              aria-invalid={!valid}
              onChange={(e) =>
                setState((s) => ({ ...s, seed: { ...s.seed, input: e.target.value } }))
              }
            />
          </label>
          <button className="button secondary" onClick={randomSeed}>
            <Dice5 size={16} /> 换一个种子
          </button>
          <button className="button primary" disabled={!valid} onClick={() => generate()}>
            <Play size={15} /> 生成牌序
          </button>
          <button
            className="button secondary"
            disabled={lastSeed === null}
            onClick={() => generate(true)}
          >
            <Repeat2 size={16} /> 相同种子重放
          </button>
        </div>
        {!valid && <p className="input-error">请输入 0～4,294,967,295 范围内的整数。</p>}
        <p className="notice" role="status">
          {notice}
        </p>
        <div className="deck-stage">
          <Deck deck={deck} />
          <span className="stage-caption">
            {lastSeed === null
              ? '尚未生成 · 当前显示初始牌序'
              : `最近生成种子：${lastSeed} · ${verifiedSeed === lastSeed ? '已验证重放一致' : '等待重放验证'}`}
          </span>
        </div>
        <p className="small muted">
          教学用生成器，不适用于安全用途。种子复现演示与上方 bit 容量选择相互独立。
        </p>
      </section>
      <CaptureEvidence
        id="case003"
        ready={ready}
        hint={`对比 32 与 226 bit，并完成相同种子重放。当前：${visited.includes(226) ? '容量对比已完成' : '待查看 226 bit'}；${verifiedSeed !== null ? '重放已验证' : '待验证重放'}。`}
        next="/report"
      />
    </CaseLayout>
  );
}
