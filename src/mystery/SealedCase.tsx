import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  ChevronDown,
  ChevronRight,
  Fingerprint,
  Menu,
  X,
} from 'lucide-react';
import { ask, experiment, fresh, hint, key, loadSession, log, type Session } from './session';
import { assess, topics } from './host';
import { firstDeal, matches, operations, prediction, type Operation } from './machine';
import { cardLabel } from '../components/cardData';
import { Clues, collectedClues } from './Clues';
import { Prologue, type Opening } from './Prologue';
import './mystery.css';

type Actor = 'lin' | 'r52';
type Face = 'calm' | 'think' | 'react';
const scenes = [
  'envelope',
  'open',
  'hub',
  'lin',
  'receipt',
  'contact',
  'machine',
  'lab',
  'custom',
  'reply',
  'deduce',
  'origin',
  'cards',
  'program',
  'predict',
  'ending',
] as const;
type Scene = (typeof scenes)[number];
type Overlay = 'menu' | 'notes' | 'credits' | 'cards' | 'reset' | 'clues' | null;
type Choice = { title: string; action: () => void };
const art = import.meta.env.BASE_URL + 'stage/';
const answers = {
  origin: ['他抄下了旧演示的发牌清单。', '他临场记住了牌背。', '他等到发完牌才写信。'],
  cards: ['两次都随便放入一副牌。', '启动时，牌都归回同样的顺序。', '只有顶牌被放回原位。'],
  program: [
    '每一轮都换了新的随机来源。',
    '机器读到了信里的预测。',
    '同一套程序，从相同的初值运行。',
  ],
};
function resume(s: Session): Scene {
  if (s.stage === 'closed') return 'ending';
  if (s.stage === 'prediction') return 'predict';
  try {
    const node = JSON.parse(localStorage.getItem(key) ?? '{}').scene;
    if (scenes.includes(node) && node !== 'ending' && node !== 'predict') return node;
  } catch {
    /* use progress below */
  }
  return s.opened ? 'hub' : 'envelope';
}
function Dialogue({
  speaker,
  text,
  children,
}: {
  speaker: string;
  text: string;
  children?: ReactNode;
}) {
  return (
    <div className="speech" key={speaker + text}>
      <div className="nametag">
        <i />
        {speaker}
      </div>
      <div className="spoken" aria-live="polite">
        {text}
      </div>
      {children}
    </div>
  );
}
export default function SealedCase() {
  const [s, set] = useState(loadSession),
    [scene, go] = useState<Scene>(() => resume(s)),
    [opening, setOpening] = useState<Opening | null>('cover'),
    [overlay, show] = useState<Overlay>(null),
    [custom, write] = useState(''),
    [note, setNote] = useState(''),
    [storage, setStorage] = useState(true);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify({ ...s, scene }));
    } catch {
      setStorage(false);
    }
  }, [s, scene]);
  useEffect(() => {
    if (overlay && !dialog.current?.open) dialog.current?.showModal();
    else if (!overlay) dialog.current?.close();
  }, [overlay]);
  let actor: Actor = 'r52',
    face: Face = 'calm',
    line = '',
    speaker = 'R-52',
    choices: Choice[] = [];
  const clues = collectedClues(s);
  const latest = s.entries.at(-1);
  function choice(title: string, action: () => void) {
    choices.push({ title, action });
  }
  function to(title: string, where: Scene) {
    choice(title, () => go(where));
  }
  function talk(q: string, a: string, text: string, fact: string) {
    set((st) => log(st, q, { label: a, text, fact }));
  }
  function question(q: string) {
    set((st) => ask(st, q));
    write('');
    go('reply');
  }
  function run(op: Operation) {
    set((st) => experiment(st, op));
    go('reply');
  }
  function submit(explanation: string) {
    set((st) => ({ ...st, explanation, stage: 'prediction' }));
    go('predict');
  }
  function failed(q: string, reason: string) {
    set((st) => log(st, q, { label: '核查解释', text: reason }));
    go('reply');
  }
  function verify(op: Operation) {
    const next = experiment({ ...s, machine: firstDeal() }, op, '结案验证 · ' + operations[op]);
    if (matches(next.machine.deck) === 52) {
      set({ ...next, stage: 'closed', verified: next.entries.at(-1)!.text });
      go('ending');
    } else {
      set(
        log(next, '核查预测', {
          label: '重新预测',
          text: next.entries.at(-1)!.text + ' 还要怎样操作，才能让整封信应验？',
        }),
      );
      go('predict');
    }
  }
  function reopen() {
    set(fresh());
    setOpening('cover');
    go('envelope');
    show(null);
    write('');
    setNote('');
  }
  if (scene === 'envelope') {
    actor = 'lin';
    speaker = '林先生';
    line = '信是我写的。现在交给你。等最后一张牌落下，你再拆开它。';
    choice('接过信，等他发牌。', () => {
      set((st) => ({ ...st, opened: true }));
      go('open');
    });
  } else if (scene === 'open') {
    face = 'react';
    line = '黑桃七、梅花四……最后一张也对。你看，信封一直在你的手里。可他怎么连第五十二张都知道？';
    to('望向林先生。', 'lin');
    to('先问 R-52 当时的情况。', 'hub');
    choice('亲手核对这 52 张牌。', () => show('cards'));
  } else if (scene === 'hub') {
    line = '林先生还在隔离线外，机器也留在原地。调查员，你想先和谁谈？';
    to('“林先生，我想听你亲口说。”', 'lin');
    to('“R-52，带我看发牌机。”', 'machine');
    to('“我还有一个问题……”', 'custom');
    to('“我想解释这封信。”', 'deduce');
  } else if (scene === 'lin') {
    actor = 'lin';
    speaker = '林先生';
    face = 'think';
    line = '你可以搜我的口袋。但今天用的这副牌，我连一张都没摸过。你真正想问我的是什么？';
    choice('“今天，是你第一次来这里吗？”', () => {
      talk('今天是你第一次来吗？', '林先生', '上周我也坐在这里。你可以查签到簿。', topics[2].fact);
      go('receipt');
    });
    choice('“当时你离牌桌有多近？”', () => {
      talk('你离牌桌有多近？', '林先生', '我一直站在黄线外。', topics[1].fact);
      go('contact');
    });
    to('转身去查机器。', 'machine');
    to('说出我的推理。', 'deduce');
  } else if (scene === 'receipt') {
    actor = 'lin';
    speaker = '林先生';
    line = '上周我也坐在这里。散场时，大家都从打印机旁边拿走了一张纸。我那张一直留着。';
    choice('“能让我看看那张纸吗？”', () => {
      talk(
        '能让我看看那张纸吗？',
        '林先生',
        '给你。日期是上周，五十二行全在。你要不要拿它跟信里的顺序比一比？',
        topics[3].fact,
      );
      go('reply');
    });
    to('“两次演示之间，机器动过吗？”', 'machine');
    to('回到调查现场。', 'hub');
  } else if (scene === 'contact') {
    actor = 'lin';
    speaker = '林先生';
    face = 'react';
    line = '从这道黄线走到牌桌，要经过你和两台摄像机。你看录像，我一步也没有迈出去。';
    choice('“我查的是信。有人换过它吗？”', () => question(topics[0].question));
    choice('“那你以前来过这里吗？”', () => {
      talk('那你以前来过这里吗？', '林先生', '上周我也来过。', topics[2].fact);
      go('receipt');
    });
    to('去检查发牌机。', 'machine');
  } else if (scene === 'machine') {
    line =
      '电源灯还亮着。按下发牌键，它会接着刚才那一轮继续；旁边的金属旋钮能让整台机器重新启动。你动哪一个？';
    choice('按发牌键，让它再发一轮。', () => run('advance'));
    choice('转动旋钮，完整重启。', () => run('restart'));
    to('“我想换个条件再试。”', 'lab');
    to('回到调查现场。', 'hub');
  } else if (scene === 'lab') {
    face = 'think';
    line = '用这台副机。每次都从案发时的启动条件做对照，你可以单独改变其中一项。';
    choice('只交换进牌的前两张。', () => run('input'));
    choice('只更改程序的初值。', () => run('program'));
    choice('恢复两项原始条件。', () => run('restore'));
    to('先回去问人。', 'hub');
  } else if (scene === 'custom') {
    line = '你问吧。我会按案卷回答。想亲手试的话，也可以直接说你要机器做什么。';
    if (s.hintsUsed < 3)
      choice('“给我一点提示。”', () => {
        set(hint);
        go('reply');
      });
    to('回现场。', 'hub');
  } else if (scene === 'reply') {
    if (latest?.label === '林先生') {
      actor = 'lin';
      speaker = '林先生';
      face = 'think';
    }
    line = latest?.text ?? '你想核实哪条线索？';
    if (latest?.choices?.length) latest.choices.forEach((q) => choice(q, () => question(q)));
    else if (latest?.label === '实验记录') {
      choice('翻开预测，逐张对照。', () => show('cards'));
      to('“再换一个条件。”', 'lab');
    } else if (s.entries.some((e) => e.fact === topics[3].fact))
      to('“试试机器，看旧记录何时应验。”', 'machine');
    if (!latest?.choices?.length) to('“我还有个问题。”', 'custom');
    to('回到调查现场。', 'hub');
  } else if (scene === 'deduce') {
    face = 'think';
    line = '那就把我当成当时的观众。信从哪里来，为什么会应验？你可以逐句告诉我，也可以一口气讲完。';
    to('“我从那封信说起。”', 'origin');
    to('我想再查一查。', 'hub');
  } else if (scene === 'origin' || scene === 'cards' || scene === 'program') {
    line =
      scene === 'origin'
        ? '先说林先生。发牌还没开始，他依据什么写下五十二张牌？'
        : scene === 'cards'
          ? '好。他手里有上周的清单。可今天换了一副牌，机器拿到的起点怎样才能一样？'
          : '进牌顺序对上了。洗牌时的每一步，又为什么会重演？';
    const correct = { origin: 0, cards: 1, program: 2 }[scene];
    answers[scene].forEach((label, i) =>
      choice(label, () => {
        if (i !== correct)
          failed(
            label,
            {
              origin: '信在装牌前就封好了。你还需要解释写信之前他拥有的信息。',
              cards: '只保证顶牌的位置，解释不了另外五十一张。可以用副机换两张牌做个对照。',
              program: '机器读不到信，也不会因为起始牌相同就必然做相同的交换。查一下启动日志。',
            }[scene],
          );
        else if (scene === 'origin') go('cards');
        else if (scene === 'cards') go('program');
        else submit([answers.origin[0], answers.cards[1], answers.program[2]].join(''));
      }),
    );
    to('返回现场核实。', 'hub');
  } else if (scene === 'predict') {
    line =
      latest?.label === '重新预测'
        ? latest.text
        : '让我检验一下你的推理。把副机放回案发第一轮刚结束的时刻，你能让它再兑现一次预测吗？';
    choice('接着发第二轮。', () => verify('advance'));
    choice('只调换两张进牌。', () => verify('input'));
    choice('完整重启，再发第一轮。', () => verify('restart'));
    choice('暂缓结案。', () => {
      set((st) => ({ ...st, stage: 'inquiry' }));
      go('hub');
    });
  } else {
    actor = 'lin';
    speaker = '林先生';
    face = 'react';
    line = '现在你也能写出那封信了。我只是把上一次发生的事，原样写了下来。';
    choice('翻阅结案笔录。', () => show('notes'));
    choice('重新开始故事。', () => show('reset'));
  }
  const locationName =
    scene === 'machine' || scene === 'lab' || scene === 'predict'
      ? '演示室 · 操作台'
      : actor === 'lin'
        ? '演示室 · 隔离线外'
        : '演示室 · 牌桌旁';
  const inputMode = scene === 'deduce' || scene === 'custom';

  return (
    <main
      className={'novel ' + (opening ? 'show-opening' : 'mode-' + scene)}
      style={{ backgroundImage: 'url(' + art + 'room.webp)' }}
    >
      <div className="vn-light" />
      <header className="vn-hud">
        <span>
          <Fingerprint size={20} />
          随机性调查局
        </span>
        <div>
          {!opening && (
            <button
              className="clue-toggle"
              onClick={() => show('clues')}
              aria-label={'调查手记，' + clues.length + ' 条线索'}
            >
              <BookOpen size={16} />
              线索 {clues.length}
            </button>
          )}
          {!opening && (
            <button onClick={() => show('notes')}>
              <BookOpen size={16} />
              笔录
            </button>
          )}
          <button onClick={() => show('menu')} aria-label="游戏菜单">
            <Menu size={21} />
          </button>
        </div>
      </header>
      {opening ? (
        <Prologue
          page={opening}
          saved={s.opened}
          read={() => setOpening('briefing')}
          enter={() => setOpening(null)}
        />
      ) : (
        <>
          <div className="vn-chapter">
            <small>CASE 052</small>
            <h1>未拆封的预言</h1>
            <span>{scene === 'ending' ? '终幕 · 旧日重现' : locationName}</span>
          </div>
          <img
            key={actor}
            className={'vn-character ' + actor}
            src={art + actor + '-' + face + '.webp'}
            alt={speaker + '的立绘'}
          />
          <div className="vn-play">
            <div className="vn-options" key={scene + '-' + s.entries.length}>
              {choices.map(({ title, action }) => (
                <button key={title} onClick={action}>
                  <span>{title}</span>
                  <ChevronRight size={16} />
                </button>
              ))}
            </div>
            <Dialogue speaker={speaker} text={line}>
              {inputMode && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (scene === 'custom') question(custom.trim());
                    else {
                      const result = assess(s.draft);
                      if (result.complete) submit(s.draft);
                      else failed(s.draft, result.feedback);
                    }
                  }}
                >
                  <input
                    aria-label={scene === 'custom' ? '自由提问' : '我的解释'}
                    maxLength={scene === 'custom' ? 400 : 1200}
                    value={scene === 'custom' ? custom : s.draft}
                    onChange={(e) =>
                      scene === 'custom'
                        ? write(e.target.value)
                        : set({ ...s, draft: e.target.value })
                    }
                    placeholder={scene === 'custom' ? '说出你想问的话…' : '写下你的完整推理…'}
                  />
                  <button
                    aria-label="说完了"
                    disabled={!(scene === 'custom' ? custom : s.draft).trim()}
                  >
                    <ArrowRight size={17} />
                  </button>
                </form>
              )}
              <span className="vn-cue">
                <ChevronDown size={15} />
              </span>
            </Dialogue>
          </div>
          <aside className="desktop-clues">
            <Clues clues={clues} />
          </aside>
        </>
      )}
      {!storage && <p className="vn-storage">本次进度仅在当前页面保留</p>}
      <dialog className="vn-overlay" ref={dialog} onCancel={() => show(null)}>
        <button className="vn-close" aria-label="回到故事" onClick={() => show(null)}>
          <X size={20} />
        </button>
        {overlay === 'clues' && <Clues clues={clues} />}
        {overlay === 'menu' && (
          <>
            <h2>暂停</h2>
            <button onClick={() => show(null)}>继续故事</button>
            <button
              onClick={() => {
                setOpening('cover');
                show(null);
              }}
            >
              返回标题画面
            </button>
            <button onClick={() => show('notes')}>调查笔录</button>
            <button onClick={() => show('credits')}>制作名单</button>
            <Link to="/archive">数学实验档案 ↗</Link>
            <button onClick={() => show('reset')}>重新开始</button>
          </>
        )}
        {overlay === 'reset' && (
          <>
            <h2>重新翻开这份案卷？</h2>
            <p>此次调查的对话与笔记将清空。</p>
            <button onClick={reopen}>确认重开</button>
            <button onClick={() => show(null)}>保留进度</button>
          </>
        )}
        {overlay === 'credits' && (
          <>
            <h2>制作名单</h2>
            <p>人物立绘　LisadiKaprio</p>
            <a href="https://opengameart.org/content/male-sprite-for-visual-novels">
              Mustafa · 林先生 ↗
            </a>
            <a href="https://opengameart.org/content/codel-visual-novel-sprite">Codel · R-52 ↗</a>
            <p>
              两组立绘按 <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>{' '}
              使用，已裁边、缩放并转为 WebP。
            </p>
            <p>演示室背景　DasBilligeAlien</p>
            <a href="https://opengameart.org/content/visual-novel-tutorial-set">
              Visual Novel Tutorial Set ↗
            </a>
            <p>
              背景按 <a href="https://creativecommons.org/publicdomain/zero/1.0/">CC0 1.0</a>{' '}
              使用，已转为 WebP。
            </p>
          </>
        )}
        {overlay === 'cards' && (
          <>
            <h2>信中的五十二张牌</h2>
            <p>同位置吻合 {matches(s.machine.deck)} / 52。每格从上到下为位置、预测、实际出牌。</p>
            <div className="vn-cards">
              {s.machine.deck.map((v, i) => (
                <div key={i} className={v === prediction[i] ? 'hit' : ''}>
                  <small>{i + 1}</small>
                  <b>{cardLabel(prediction[i])}</b>
                  <b>{cardLabel(v)}</b>
                </div>
              ))}
            </div>
          </>
        )}
        {overlay === 'notes' && (
          <>
            <h2>{s.stage === 'closed' ? '结案笔录' : '调查笔录'}</h2>
            {s.stage === 'closed' && (
              <>
                <h3>那封信写的是过去</h3>
                <p>{s.explanation}</p>
                <p>{s.verified}</p>
                <p>
                  同样的进牌顺序、程序和初值，使 Fisher–Yates
                  的交换过程逐步重演。两次输出共享起点，并非两次独立均匀抽样。
                </p>
                <button onClick={() => window.print()}>打印复盘</button>
              </>
            )}
            {s.entries.length === 0 && <p>你核实的证词和实验结果将记在这里。</p>}
            {s.entries.map((e, i) => (
              <details key={i}>
                <summary>{e.question}</summary>
                <p>{e.text}</p>
              </details>
            ))}
            <h3>我的猜想</h3>
            {s.guesses.map((n, i) => (
              <p key={i}>{n}</p>
            ))}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (note.trim()) {
                  set({ ...s, guesses: [...s.guesses, note.trim()] });
                  setNote('');
                }
              }}
            >
              <input
                aria-label="我的猜想"
                placeholder="记下猜想…"
                maxLength={350}
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
              <button disabled={!note.trim()}>记下</button>
            </form>
          </>
        )}
      </dialog>
    </main>
  );
}
