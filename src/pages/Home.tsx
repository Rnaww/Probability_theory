import {
  ArrowDown,
  ArrowRight,
  Check,
  Fingerprint,
  Play,
  ScanLine,
  ShieldCheck,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useStore } from '../state/store';
import { caseInfo } from '../components/CaseLayout';
import { ranks, suits } from '../components/cardData';
export function CaseList() {
  const { state } = useStore();
  return (
    <div className="case-list">
      {caseInfo.map((c, i) => (
        <Link to={`/${c.id}`} className={`case-tile ${c.color}`} key={c.id}>
          <div className="tile-top">
            <span className="eyebrow">CASE 0{c.number}</span>
            <span className={`tile-status ${state.evidence[c.id] ? 'complete' : ''}`}>
              {state.evidence[c.id] ? (
                <>
                  <Check size={12} /> 已归档
                </>
              ) : (
                <>
                  待调查 <span>↗</span>
                </>
              )}
            </span>
          </div>
          <div className={`tile-art art-${i}`} aria-hidden="true">
            {i === 0 ? (
              <div className="mini-bars">
                {Array.from({ length: 24 }, (_, n) => (
                  <i
                    key={n}
                    style={{
                      height: `${28 + ((n * 17) % 61)}px`,
                      background: `hsl(${155 + n * 6} 57% 64%)`,
                    }}
                  />
                ))}
              </div>
            ) : i === 1 ? (
              <div className="orbit">
                <span>8</span>
                <i />
                <i />
                <i />
              </div>
            ) : (
              <div className="binary-art">
                <span>01001010</span>
                <strong>
                  2<sup>32</sup> <small>↔</small> 52!
                </strong>
                <span>10110100</span>
              </div>
            )}
          </div>
          <span className="tile-category">{c.tag}</span>
          <h3>{c.title}</h3>
          <p>{c.description}</p>
          <div className="tile-footer">
            进入调查 <ArrowRight size={17} />
          </div>
        </Link>
      ))}
    </div>
  );
}
export function Home({ onIntro }: { onIntro: () => void }) {
  const { state } = useStore(),
    completed = Object.values(state.evidence).filter(Boolean).length;
  return (
    <main className="home-page">
      <section className="hero">
        <div className="hero-copy">
          <div className="hero-kicker">
            <span className="pulse-dot" /> CASE 052 · 调查已启动
          </div>
          <h1>
            看似随机，
            <br />
            真的<span>没有规律？</span>
          </h1>
          <p className="hero-description">
            一副扑克牌，52 张证据。
            <br />
            潜入洗牌背后的数学世界，找出隐藏的秩序。
          </p>
          <div className="hero-actions">
            <Link className="button primary large" to="/hall">
              开始调查 <ArrowRight size={18} />
            </Link>
            <button className="text-button" onClick={onIntro}>
              <span className="play-circle">
                <Play size={12} />
              </span>{' '}
              观看案件序章
            </button>
          </div>
          <div className="hero-facts">
            <span>
              <i /> 3 个交互实验
            </span>
            <span>
              <ShieldCheck size={14} /> 本地运算
            </span>
            <span>无需数学基础</span>
          </div>
        </div>
        <div className="hero-visual" aria-label="扑克牌排列空间插画">
          <div className="visual-grid" />
          <div className="scan-corner top-left" />
          <div className="scan-corner bottom-right" />
          <div className="visual-label">
            <ScanLine size={15} /> DECK ANALYSIS / 052
          </div>
          <div className="card-fan">
            {Array.from({ length: 9 }, (_, i) => (
              <div
                key={i}
                className={`hero-card hc-${i}`}
                style={{ '--i': i } as React.CSSProperties}
              >
                <span>
                  {ranks[[0, 12, 11, 9, 6, 3, 1, 10, 0][i]]}
                  <small>{suits[i % 4]}</small>
                </span>
                <strong className={i % 2 ? 'red' : ''}>{suits[i % 4]}</strong>
                <span className="bottom-rank">{ranks[[0, 12, 11, 9, 6, 3, 1, 10, 0][i]]}</span>
              </div>
            ))}
          </div>
          <div className="formula-float">
            <span>可能的排列总数</span>
            <strong>
              52!{' '}
              <small>
                ≈ 8.0658 × 10<sup>67</sup>
              </small>
            </strong>
          </div>
          <div className="visual-foot">
            <span>
              <i /> 追踪隐藏的秩序
            </span>
            <span>EXHIBIT A — 52 CARDS</span>
          </div>
        </div>
      </section>
      <div className="question-strip">
        <span>本次调查</span>
        <p>牌序改变，是否就意味着随机性增加？</p>
        <a href="#cases" aria-label="查看案件">
          <ArrowDown size={18} />
        </a>
      </div>
      <section className="hall-section" id="cases">
        <div className="section-title">
          <div>
            <div className="eyebrow">THE CASE FILES</div>
            <h2>三个案件，一层层接近真相。</h2>
          </div>
          <span className="progress-label">
            调查进度 <b>{completed}</b> / 3{' '}
            <span className="progress-track">
              <i style={{ width: `${(completed / 3) * 100}%` }} />
            </span>
          </span>
        </div>
        <CaseList />
      </section>
      <section className="home-note">
        <Fingerprint size={28} />
        <div>
          <h3>你的判断，需要证据。</h3>
          <p>亲自洗牌、追踪轨迹、运行模拟。R-52 会协助解读，最终结论由你发现。</p>
        </div>
        <Link to="/report">
          查看调查档案 <ArrowRight size={17} />
        </Link>
      </section>
      <footer className="page-footer">
        <span>RANDOMNESS INVESTIGATION BUREAU</span>
        <span>虚构调查 · 真实数学</span>
        <span>CASE 052 / EST. 2026</span>
      </footer>
    </main>
  );
}
export function Hall() {
  return (
    <main className="hall-page">
      <div className="eyebrow">INVESTIGATION DESK / CASE 052</div>
      <h1>选择你的下一条线索。</h1>
      <p className="lead">案件可以自由进入。完成实验后，记得收录证据。</p>
      <CaseList />
      <div className="method-note">
        <ShieldCheck size={20} />
        <p>
          所有实验均在浏览器中计算。这里不为单副牌打“随机性分数”，而是调查生成机制、观察统计特征。
        </p>
      </div>
      <Link className="button secondary" to="/report">
        前往最终裁决 <ArrowRight size={16} />
      </Link>
    </main>
  );
}
