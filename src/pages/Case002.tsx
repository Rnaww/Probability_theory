import { useEffect, useMemo, useState } from 'react';
import { Check, Layers3, Pause, Play, RotateCcw, Shuffle } from 'lucide-react';
import { useStore } from '../state/store';
import { perfectOutShuffle, outPosition } from '../algorithms/perfectOutShuffle';
import { orderedDeck, sameDeck } from '../analysis/sequenceAnalysis';
import { Deck, cardLabel } from '../components/Deck';
import { CaseLayout, CaptureEvidence } from '../components/CaseLayout';
export function Case002() {
  const { state, setState } = useStore(),
    { deck, count, selected, history } = state.perfect;
  const [auto, setAuto] = useState(false),
    [splitting, setSplitting] = useState(false);
  const step = count === 0 ? 0 : ((count - 1) % 8) + 1,
    restored = count > 0 && sameDeck(deck, orderedDeck());
  const trajectory = useMemo(() => {
    let pos = selected;
    return Array.from({ length: 9 }, (_, i) => {
      if (i) pos = outPosition(pos);
      return pos + 1;
    });
  }, [selected]);
  useEffect(() => {
    if (!splitting) return;
    const timer = setTimeout(() => {
      setState((s) => {
        const d = perfectOutShuffle(s.perfect.deck);
        return {
          ...s,
          perfect: {
            ...s.perfect,
            deck: d,
            count: s.perfect.count + 1,
            history: [...s.perfect.history, d],
          },
        };
      });
      setSplitting(false);
    }, 450);
    return () => clearTimeout(timer);
  }, [splitting, setState]);
  useEffect(() => {
    if (!auto || splitting) return;
    if (count > 0 && count % 8 === 0) {
      setAuto(false);
      return;
    }
    const timer = setTimeout(() => setSplitting(true), 650);
    return () => clearTimeout(timer);
  }, [auto, splitting, count]);
  function reset() {
    setAuto(false);
    setSplitting(false);
    setState((s) => ({
      ...s,
      perfect: {
        deck: orderedDeck(),
        count: 0,
        history: [orderedDeck()],
        selected: s.perfect.selected,
      },
    }));
  }
  return (
    <CaseLayout id="case002">
      <div className="experiment-grid">
        <section className="panel deck-panel">
          <div className="panel-heading">
            <h2>
              <Layers3 size={17} /> 精密交错观察台
            </h2>
            <span className="tiny-label">PERFECT OUT-SHUFFLE</span>
          </div>
          <div className={`deck-stage perfect-stage ${splitting ? 'split-deck' : ''}`}>
            <div className="packet-labels">
              <span>左叠 · 先出 · 26 张</span>
              <span>右叠 · 26 张</span>
            </div>
            <Deck
              deck={deck}
              selected={selected}
              onSelect={(id) =>
                setState((s) => ({ ...s, perfect: { ...s.perfect, selected: id } }))
              }
            />
            <span className="stage-caption">点击任意一张牌，追踪它的八次位置变化</span>
          </div>
          <div className="controls">
            <button
              className="button primary"
              disabled={auto || splitting}
              onClick={() => setSplitting(true)}
            >
              <Shuffle size={16} /> 洗牌一次
            </button>
            <button
              className="button secondary"
              disabled={!auto && count > 0 && count % 8 === 0}
              onClick={() => setAuto((v) => !v)}
            >
              {auto ? <Pause size={15} /> : <Play size={15} />} {auto ? '暂停' : '自动演示'}
            </button>
            <button className="icon-button" aria-label="重置完美外洗" onClick={reset}>
              <RotateCcw size={17} />
            </button>
            <span className="muted small">累计 {count} 次</span>
          </div>
          {restored && (
            <div className="restored-banner" role="status">
              <Check size={21} />
              <div>
                <strong>调查发现：牌序已经回到起点。</strong>
                <p>这是一个固定周期为 8 的排列变换。</p>
              </div>
            </div>
          )}
        </section>
        <aside className="insights">
          <section className="panel cycle-panel">
            <div className="eyebrow">CYCLE DETECTED</div>
            <div
              className="cycle-ring"
              style={{ '--progress': `${(step / 8) * 360}deg` } as React.CSSProperties}
            >
              <div>
                <strong>
                  {step}
                  <small> / 8</small>
                </strong>
                <span>本轮循环</span>
              </div>
            </div>
            <p>
              {restored ? '完整牌序与初始牌序一致。' : '首尾牌始终固定，其他牌按同一规则移动。'}
            </p>
          </section>
          <section className="finding purple-finding">
            <div className="eyebrow">R-52 / 关键区别</div>
            <p>牌序发生变化，不意味着随机性增加。这里每一步的结果，都已被规则唯一决定。</p>
          </section>
        </aside>
      </div>
      <section className="panel trajectory-panel">
        <div className="panel-heading">
          <div>
            <div className="eyebrow">FOLLOW THE EVIDENCE</div>
            <h2>
              单牌追踪{' '}
              <span className="selected-card-label">
                {cardLabel(selected)} · 原始编号 {selected + 1}
              </span>
            </h2>
          </div>
          <span className="tiny-label">当前位于第 {deck.indexOf(selected) + 1} 位</span>
        </div>
        <div className="trajectory">
          {trajectory.map((pos, i) => (
            <div key={i} className={step === i ? 'active' : ''}>
              <span>{i === 0 ? '起点' : `第 ${i} 次`}</span>
              <strong>{String(pos).padStart(2, '0')}</strong>
              <small>位置</small>
            </div>
          ))}
        </div>
        <p className="small muted">
          这是从原始牌序出发的完整八步轨迹。单张牌可能提前回到原位，不能据此判断整副牌复原。
        </p>
      </section>
      <div className="explanation-grid">
        <section className="panel">
          <div className="eyebrow">THE RULE</div>
          <h3>严格一致，才会循环。</h3>
          <p>
            每次将牌等分为两叠，从左叠顶部开始，一左一右交替取牌。不会随机切牌，也不会随机决定出牌来源。
          </p>
          <div className="formula">
            i′ = 2i mod 51 <small>（0 ≤ i &lt; 51）</small>
          </div>
          <p className="small muted">使用 0～51 编号的位置；最后一张保持在 51。</p>
        </section>
        <section className="panel">
          <div className="eyebrow">WHY EIGHT?</div>
          <h3>变化之中，藏着同一个规则。</h3>
          <p>
            因为 2⁸ ≡ 1（mod 51），八次变换后，每个位置都回到起点。对整副 52
            张牌，八次是最短完整周期。
          </p>
          <details>
            <summary>查看已执行的牌序记录（{history.length} 组）</summary>
            <div className="history-list">
              {history.map((d, i) => (
                <p key={i}>
                  <b>{i} 次：</b>
                  {d.map((n) => n + 1).join(' · ')}
                </p>
              ))}
            </div>
          </details>
        </section>
      </div>
      <CaptureEvidence
        id="case002"
        ready={history.length >= 9 && sameDeck(history[8], orderedDeck()) && !splitting}
        hint="实际完成八次洗牌并验证复原后，收录完整操作记录。"
        next="/case003"
      />
    </CaseLayout>
  );
}
