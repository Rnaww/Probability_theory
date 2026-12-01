import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  ChevronRight,
  Feather,
  FileText,
  Fingerprint,
  FlaskConical,
  Lightbulb,
  MailOpen,
  MessageCircle,
  NotebookPen,
  Printer,
  Send,
  Stamp,
} from 'lucide-react';
import { cardLabel } from '../components/cardData';
import { ask, experiment, fresh, hint, key, loadSession } from './session';
import { assess, topics } from './host';
import { matches, operations, prediction, type Operation } from './machine';
import './mystery.css';

// Reveal a follow-up only after the player discovers the preceding fact.
const leads = [
  [
    { label: '调查林先生', topic: 2 },
    { label: '追查演示清单', topic: 3 },
  ],
  [
    { label: '检查封存', topic: 0 },
    { label: '核实现场接触', topic: 1 },
    { label: '调查同伙', topic: 9 },
  ],
  [
    { label: '查看录像', topic: 8 },
    { label: '查阅电源日志', topic: 5 },
    { label: '核对进牌清单', topic: 6 },
    { label: '对照程序日志', topic: 7 },
  ],
];
const claims = [
  [
    '预测来自哪里？',
    '林先生照抄了旧演示的完整清单',
    '林先生只看见了今天的第一张牌',
    '调查员在开封后填写了预测',
  ],
  [
    '发牌前的牌是什么状态？',
    '每次随手拿进不同顺序的牌',
    '启动分拣使进牌顺序恢复一致',
    '只固定了第一张和最后一张',
  ],
  [
    '程序怎样决定洗牌动作？',
    '每轮都重新抽取外部随机数',
    '只按今天的日期选动作',
    '从相同初值执行同一套洗牌规则',
  ],
];
type Tab = '问答' | '现场' | '笔记';
function DeckStrip({ deck }: { deck: number[] }) {
  return (
    <div className="strip">
      {deck.slice(0, 5).map((v) => (
        <span key={v} className={Math.floor(v / 13) % 2 ? 'rouge' : ''}>
          {cardLabel(v)}
        </span>
      ))}
      <em>…</em>
    </div>
  );
}
function Paper() {
  return (
    <div className="paper-scene" aria-hidden="true">
      <div className="paper-slip">
        <small>现场证物登记</small>
        <b>林先生的预测</b>
        <i />
        <i />
        <i />
      </div>
      <div className="envelope">
        <span>调查员亲启</span>
        <div className="wax">林</div>
      </div>
      <em>物证 A · 原件封存</em>
    </div>
  );
}
function Compare({ deck, opening = false }: { deck: number[]; opening?: boolean }) {
  return (
    <div className={'comparison ' + (opening ? 'opening' : '')}>
      <div className="compare-grid">
        {deck.map((v, i) => (
          <div
            key={i}
            style={{ animationDelay: `${i * 20}ms` }}
            className={v === prediction[i] ? 'match' : 'miss'}
            title={`第 ${i + 1} 位，预测 ${cardLabel(prediction[i])}，实发 ${cardLabel(v)}`}
          >
            <small>{i + 1}</small>
            <b>{cardLabel(prediction[i])}</b>
            <b>{cardLabel(v)}</b>
          </div>
        ))}
      </div>
      <small>每格依次显示位置、信中预测、实际出牌。金色表示吻合。</small>
    </div>
  );
}
export default function SealedCase() {
  const [s, set] = useState(loadSession),
    [tab, setTab] = useState<Tab>('问答'),
    [input, setInput] = useState(''),
    [note, setNote] = useState(''),
    [submit, setSubmit] = useState(false),
    [guide, setGuide] = useState(false),
    [picks, setPicks] = useState(['', '', '']),
    [feedback, setFeedback] = useState(''),
    [controls, setControls] = useState(false),
    [unfold, setUnfold] = useState(false),
    [reset, setReset] = useState(false),
    [storage, setStorage] = useState(true);
  const questions = leads.flatMap((path) => {
    const lead = path.find((item) => !s.entries.some((e) => e.fact === topics[item.topic].fact));
    return lead ? [[lead.label, topics[lead.topic].question]] : [];
  });
  const wall = useRef<HTMLDivElement>(null);
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(s));
    } catch {
      setStorage(false);
    }
  }, [s]);
  useEffect(() => {
    if (wall.current) wall.current.scrollTop = wall.current.scrollHeight;
  }, [s.entries.length, tab]);
  function say(q: string) {
    if (!q.trim()) return;
    set((st) => ask(st, q.trim()));
    setInput('');
    setTab('问答');
  }
  function run(op: Operation) {
    set((st) => experiment(st, op));
    setUnfold(true);
    setTab('现场');
  }
  function jump(i: number) {
    setTab('问答');
    requestAnimationFrame(() => {
      const el = document.getElementById('turn-' + i);
      el?.focus();
      el?.scrollIntoView({ block: 'nearest' });
    });
  }
  function check() {
    const explanation = guide
      ? picks.map((p, i) => claims[i][Number(p)]).join('。')
      : s.draft.trim();
    if (guide ? picks.join(',') !== '1,2,3' : !assess(explanation).complete) {
      setFeedback(
        guide ? '这三项目前不能同时解释案情。试试用实验排除一项。' : assess(explanation).feedback,
      );
      return;
    }
    set((st) => ({ ...st, stage: 'prediction', explanation }));
    setFeedback('');
  }
  function verify(op: Operation) {
    // All counterfactuals start from the same observed round, independent of sandbox history.
    const outcome = experiment(
      { ...s, machine: fresh().machine },
      op,
      '结案预测 · ' + operations[op],
    );
    if (matches(outcome.machine.deck) === 52) {
      set({ ...outcome, stage: 'closed', verified: outcome.entries.at(-1)!.text });
      setSubmit(false);
    } else {
      set(outcome);
      setFeedback(outcome.entries.at(-1)!.text + ' 请修正预测，或返回调查。');
    }
  }
  const facts = s.entries
    .map((e, i) => ({ fact: e.fact, i }))
    .filter((e, i, all) => e.fact && all.findIndex((x) => x.fact === e.fact) === i);
  const notebook = (
    <>
      <h2>
        <NotebookPen />
        调查笔记
      </h2>
      <h3>已确认事实</h3>
      {facts.length ? (
        facts.map((e) => (
          <button key={e.i} className="fact" onClick={() => jump(e.i)}>
            {e.fact}
            <small>查看第 {e.i + 1} 条笔录 ↗</small>
          </button>
        ))
      ) : (
        <p>问答和实验中确认的事实会记在这里。</p>
      )}
      <h3>我的猜想</h3>
      {s.guesses.map((n, i) => (
        <p className="guess" key={i}>
          {n}
        </p>
      ))}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (note.trim()) {
            set((st) => ({ ...st, guesses: [...st.guesses, note.trim()] }));
            setNote('');
          }
        }}
      >
        <input
          aria-label="我的猜想"
          value={note}
          maxLength={350}
          onChange={(e) => setNote(e.target.value)}
          placeholder="写下一个待验证的想法"
        />
        <button disabled={!note.trim()}>记下猜想</button>
      </form>
    </>
  );
  return (
    <div className="mystery">
      <header className="bureau">
        <Link to="/">
          <Fingerprint />
          随机性调查局
        </Link>
        <span>案件档案室</span>
        <Link to="/archive">
          数学实验档案 <BookOpen size={15} />
        </Link>
      </header>
      <main>
        {!storage && <p role="alert">当前浏览器无法保存进度，离开页面后可能需要重新调查。</p>}
        {!s.opened ? (
          <section className="dossier">
            <div>
              <small className="file-no">秘密案卷　/　CASE 052</small>
              <h1>未拆封的预言</h1>
              <p>
                发牌之前，林先生交出了一封信。
                <br />
                最后一张牌落下，调查员才拆开封口。
              </p>
              <blockquote>
                信里写着全部 52 张牌。
                <br />
                <strong>一张都没错。</strong>
              </blockquote>
              <p>
                林先生没有碰过牌，没有偷看机器，也没有换过信。
                <br />
                他说：“我没有预知未来。”
              </p>
              <button className="gold" onClick={() => set((st) => ({ ...st, opened: true }))}>
                <MailOpen size={18} />
                开封核对，开始调查 <ArrowRight size={17} />
              </button>
            </div>
            <Paper />
          </section>
        ) : s.stage === 'closed' ? (
          <section className="recap">
            <Stamp />
            <small className="file-no">CASE 052　/　已结案</small>
            <h1>那封信写的是过去。</h1>
            <p>
              林先生在上周演示后领到完整清单。这次启动，分拣槽把牌排回原序，软件也从同一个初值出发。相同的洗牌动作再走一遍，旧清单就成了今天的“预言”。
            </p>
            <h2>你的结案陈述</h2>
            <blockquote>{s.explanation}</blockquote>
            <h3>破案证据</h3>
            {facts
              .filter((f) => f.fact !== s.verified)
              .slice(0, 5)
              .map((f) => (
                <p key={f.i}>{f.fact}</p>
              ))}
            <p>本次使用 {s.hintsUsed} 级提示。</p>
            <h3>验证记录</h3>
            <p>{s.verified}</p>
            <DeckStrip deck={s.machine.deck} />
            <details>
              <summary>关键证据与提示记录（使用 {s.hintsUsed} 级提示）</summary>
              {facts.map((f) => (
                <p key={f.i}>{f.fact}</p>
              ))}
              {s.entries
                .filter((e) => e.label === '提示')
                .map((e, i) => (
                  <p key={i}>{e.text}</p>
                ))}
            </details>
            <details>
              <summary>打开机器原理</summary>
              <p>
                程序从一个整数种子生成确定的数字序列，用这些数决定 Fisher–Yates
                洗牌的交换位置。同样的交换作用在不同的起始牌序上，输出也会不同。
              </p>
              <p>
                独立均匀洗牌命中预先指定顺序的概率是
                1/52!。本案的两场演示共享起点，不能按独立抽样计算。32 位初值至多对应 2³²
                种输出，这个限制针对本案的生成方式。
              </p>
              <Link to="/case003">探索种子与状态空间 →</Link>
            </details>
            <div className="actions">
              <button onClick={() => window.print()}>
                <Printer size={16} />
                打印复盘
              </button>
              <button onClick={() => setReset(true)}>重新调查</button>
            </div>
            {reset && (
              <div>
                清除本案笔录并重新开始？{' '}
                <button
                  onClick={() => {
                    set(fresh());
                    setReset(false);
                    setFeedback('');
                    setPicks(['', '', '']);
                    setGuide(false);
                    setTab('问答');
                    setControls(false);
                    setUnfold(false);
                    setInput('');
                    setNote('');
                  }}
                >
                  确认重开
                </button>
                <button onClick={() => setReset(false)}>取消</button>
              </div>
            )}
          </section>
        ) : (
          <>
            <div className="case-title">
              <div>
                <small className="file-no">CASE 052　/　现场调查</small>
                <h1>未拆封的预言</h1>
              </div>
              <button
                onClick={() => {
                  setSubmit(true);
                  setFeedback('');
                }}
              >
                <Feather size={16} />
                提交我的解释
              </button>
            </div>
            <nav className="mobile-tabs">
              {(['问答', '现场', '笔记'] as const).map((t) => (
                <button key={t} aria-pressed={t === tab} onClick={() => setTab(t)}>
                  {t}
                </button>
              ))}
            </nav>
            <div className="workbench" data-tab={tab}>
              <aside className="site-evidence">
                <h2>
                  <FileText />
                  案发现场
                </h2>
                <h3>物证 A · 已拆封的信</h3>
                <DeckStrip deck={prediction} />
                <p>案发首轮逐位核对，{matches(fresh().machine.deck)} / 52 张吻合。</p>
                <details open={!s.entries.length || undefined}>
                  <summary>核对案发首轮</summary>
                  <Compare deck={fresh().machine.deck} opening />
                </details>
                <h3>物证 B · 发牌机</h3>
                <p>在现场副机上复现操作。每轮都会保存核对结果。</p>
                <div className="lab-buttons">
                  {(['advance', 'restart'] as const).map((op) => (
                    <button key={op} onClick={() => run(op)}>
                      {operations[op]}
                      <ChevronRight size={14} />
                    </button>
                  ))}
                </div>
                <button className="link-btn" onClick={() => setControls((v) => !v)}>
                  <FlaskConical size={14} />
                  申请对照实验
                </button>
                {controls && (
                  <div className="lab-buttons">
                    <p>每次从案发启动条件出发，单独改变一项。</p>
                    {(['input', 'program', 'restore'] as const).map((op) => (
                      <button key={op} onClick={() => run(op)}>
                        {operations[op]}
                      </button>
                    ))}
                  </div>
                )}
                {(unfold || s.entries.some((e) => e.label === '实验记录')) && (
                  <section aria-live="polite">
                    <h3>最新副机结果 · {matches(s.machine.deck)} / 52</h3>
                    <Compare deck={s.machine.deck} />
                  </section>
                )}
              </aside>
              <section className="interview">
                <h2>
                  <MessageCircle />
                  询问 R-52 <small>本案主持人</small>
                </h2>
                <div className="transcript" ref={wall}>
                  <div className="host-note">
                    “我刚核对完信里的 52 个位置，全中。你想先查什么？”
                  </div>
                  {s.entries.map((e, i) => (
                    <article key={i} id={'turn-' + i} tabIndex={-1}>
                      <small>调查员 · {String(i + 1).padStart(2, '0')}</small>
                      <p>{e.question}</p>
                      <div>
                        <b>R-52　{e.label}</b>
                        <p>{e.text}</p>
                        {e.choices?.map((c) => (
                          <button key={c} onClick={() => say(c)}>
                            {c}
                          </button>
                        ))}
                        {e.lab && (
                          <button
                            onClick={() => {
                              setTab('现场');
                              setControls(true);
                              document
                                .querySelector('.site-evidence')
                                ?.scrollIntoView({ block: 'nearest' });
                            }}
                          >
                            查看现场操作 ↗
                          </button>
                        )}
                      </div>
                    </article>
                  ))}
                </div>
                <div className="ask-box">
                  <div className="prompt-chips">
                    {questions.map(([label, q]) => (
                      <button key={q} onClick={() => say(q)}>
                        {label}
                      </button>
                    ))}
                    <button disabled={s.hintsUsed === 3} onClick={() => set(hint)}>
                      <Lightbulb size={13} />
                      提示 {s.hintsUsed}/3
                    </button>
                  </div>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      say(input);
                    }}
                  >
                    <input
                      aria-label="向主持人提问"
                      value={input}
                      maxLength={400}
                      onChange={(e) => setInput(e.target.value)}
                      placeholder="输入你想核实的问题…"
                    />
                    <button className="gold" disabled={!input.trim()} aria-label="发送提问">
                      <Send size={17} />
                    </button>
                  </form>
                </div>
              </section>
              <aside className="notebook">{notebook}</aside>
            </div>
          </>
        )}
        {(submit || s.stage === 'prediction') && s.stage !== 'closed' && (
          <dialog
            aria-label="结案陈述"
            className="statement"
            ref={(d) => {
              if (d && !d.open) d.showModal();
            }}
            onCancel={(e) => {
              e.preventDefault();
              setSubmit(false);
              set((st) => ({ ...st, stage: 'inquiry' }));
            }}
          >
            <small className="file-no">结案陈述</small>
            <h2>{s.stage === 'prediction' ? '验证你的预测' : '林先生究竟知道了什么？'}</h2>
            {s.stage === 'prediction' ? (
              <>
                <p>副机已回到案发首轮刚结束时。接下来哪项操作会再次命中信中全部 52 张牌？</p>
                {(['advance', 'input', 'restart'] as const).map((op) => (
                  <button key={op} onClick={() => verify(op)}>
                    {operations[op]}
                  </button>
                ))}
              </>
            ) : (
              <>
                <p>解释那封信的来源，以及机器为什么能重现结果。</p>
                <button
                  onClick={() => {
                    setGuide(!guide);
                    setFeedback('');
                  }}
                >
                  {guide ? '用自己的话解释' : '用三项判断组织解释'}
                </button>
                {guide ? (
                  claims.map(([label, ...opts], i) => (
                    <label key={label}>
                      {label}
                      <select
                        value={picks[i]}
                        onChange={(e) =>
                          setPicks((p) => p.map((v, j) => (i === j ? e.target.value : v)))
                        }
                      >
                        <option value="">请选择</option>
                        {opts.map((v, j) => (
                          <option value={j + 1} key={v}>
                            {v}
                          </option>
                        ))}
                      </select>
                    </label>
                  ))
                ) : (
                  <textarea
                    aria-label="我的解释"
                    maxLength={1200}
                    value={s.draft}
                    onChange={(e) => set((st) => ({ ...st, draft: e.target.value }))}
                  />
                )}
                <button
                  className="gold"
                  disabled={guide ? picks.includes('') : !s.draft.trim()}
                  onClick={check}
                >
                  提交解释并预测
                </button>
              </>
            )}
            {feedback && <p role="status">{feedback}</p>}
            <button
              onClick={() => {
                setSubmit(false);
                setFeedback('');
                set((st) => ({ ...st, stage: 'inquiry' }));
              }}
            >
              返回调查
            </button>
          </dialog>
        )}
      </main>
    </div>
  );
}
