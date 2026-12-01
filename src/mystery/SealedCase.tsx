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
import { matches, operations, prediction, type Operation } from './machine';
import { cardLabel } from '../components/cardData';
import { Clues, collectedClues } from './Clues';
import { Prologue, type Opening } from './Prologue';
import './mystery.css';

type Actor = 'lin' | 'xiaohe';
type Face = 'calm' | 'think' | 'react';
const scenes = [
  'envelope',
  'deal',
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
type Choice = { title: string; action: () => void; done?: string };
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
    [repeatNotice, notifyRepeat] = useState(''),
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
  let actor: Actor = 'xiaohe',
    face: Face = 'calm',
    line = '',
    speaker = '小禾',
    choices: Choice[] = [];
  const clues = collectedClues(s);
  const latest = s.entries.at(-1);
  function choice(title: string, action: () => void, done?: string) {
    choices.push({ title, action, done });
  }
  function to(title: string, where: Scene) {
    choice(title, () => {
      notifyRepeat('');
      go(where);
    });
  }
  function known(fact: string) {
    return s.entries.some((e) => e.fact === fact) ? '已核实' : undefined;
  }
  function testMachine(title: string, op: Operation) {
    choice(title, () => run(op), s.entries.some((e) => e.operation === op) ? '已实验' : undefined);
  }
  function verdictTest(title: string, op: Operation) {
    const tried = s.entries.some((e) => e.question === '结案验证 · ' + operations[op]);
    choice(title, () => verify(op), tried ? '已验证' : undefined);
  }
  function inspectPrintout() {
    talk(
      '能让我看看那张纸吗？',
      '林先生',
      '给。看右上角，日期是上周。第一列是出牌次序，第二列是花色和点数。你拿我的信从头往下对，一行都没差。',
      topics[3].fact,
    );
    go('reply');
  }
  function talk(q: string, a: string, text: string, fact: string) {
    set((st) => log(st, q, { label: a, text, fact }));
  }
  function question(q: string) {
    const next = ask(s, q);
    const answer = next.entries.at(-1);
    if (
      answer &&
      ((answer.fact && known(answer.fact)) ||
        (answer.operation && s.entries.some((e) => e.operation === answer.operation)))
    ) {
      notifyRepeat('这件事已经查过了。可以在调查手记里查看结果，或换个问题。');
      return;
    }
    notifyRepeat('');
    set(next);
    write('');
    go('reply');
  }
  function run(op: Operation) {
    set((st) => experiment(st, op));
    go('reply');
  }
  function submit(explanation: string) {
    set((st) => ({ ...st, explanation, deductionStep: 3, stage: 'prediction' }));
    go('predict');
  }
  function failed(q: string, reason: string) {
    set((st) => log(st, q, { label: '核查解释', text: reason }));
    go('reply');
  }
  function verify(op: Operation) {
    const next = experiment(s, op, '结案验证 · ' + operations[op]);
    if (matches(next.machine.deck) === 52) {
      set({ ...next, stage: 'closed', verified: next.entries.at(-1)!.text });
      go('ending');
    } else {
      set(
        log(next, '核查预测', {
          label: '重新预测',
          text:
            next.entries.at(-1)!.text + ' 再试一次。要让 52 张牌都回到信里写的位置，你会怎么做？',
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
    notifyRepeat('');
  }
  if (scene === 'envelope') {
    actor = 'lin';
    speaker = '林先生';
    line = '我把这台机器待会儿要发的牌，一张一张写在信里了。你替我收着。等它发完，再拆。';
    to('接过密封的信。', 'deal');
  } else if (scene === 'deal') {
    line = '最后一张牌滑出来了。我把出牌顺序记在了这张纸上。你手里的信还封着，现在拆开看看？';
    choice('拆信，从第一行开始核对。', () => {
      set((st) => ({ ...st, opened: true }));
      go('open');
    });
  } else if (scene === 'open') {
    face = 'react';
    line =
      '你念信，我看牌。第一张对，第二张也对……最后一张还是对的。信一直在你手上。他怎么能提前写对整副牌？';
    to('望向林先生。', 'lin');
    to('先问小禾当时的情况。', 'hub');
    choice('亲手核对这 52 张牌。', () => show('cards'));
  } else if (scene === 'hub') {
    line = '林先生为什么敢提前写下这副牌？他还在黄线外。发牌机也在，你想先查哪边？';
    to('去黄线边找林先生。', 'lin');
    to('和小禾去看发牌机。', 'machine');
    to('“我还有一个问题……”', 'custom');
    to('“我想解释这封信。”', 'deduce');
  } else if (scene === 'lin') {
    actor = 'lin';
    speaker = '林先生';
    face = 'think';
    line = '我把信递给你之后，就一直站在黄线外。你想问当时的事，还是问我怎么写的信？';
    choice(
      '“今天，是你第一次来这里吗？”',
      () => {
        talk(
          '今天是你第一次来吗？',
          '林先生',
          '上周我也坐在这里。你可以查签到簿。',
          topics[2].fact,
        );
        go('receipt');
      },
      known(topics[2].fact),
    );
    choice(
      '“当时你离牌桌有多近？”',
      () => {
        talk('你离牌桌有多近？', '林先生', '我一直站在黄线外。', topics[1].fact);
        go('contact');
      },
      known(topics[1].fact),
    );
    if (known(topics[2].fact))
      choice('“请给我看上周的清单。”', inspectPrintout, known(topics[3].fact));
    to('转身去查机器。', 'machine');
    to('说出我的推理。', 'deduce');
  } else if (scene === 'receipt') {
    actor = 'lin';
    speaker = '林先生';
    line = '上周我也坐在这里。散场时，大家都从打印机旁边拿走了一张纸。我那张一直留着。';
    choice('“能让我看看那张纸吗？”', inspectPrintout, known(topics[3].fact));
    choice('查两场演示的开机记录。', () => question(topics[5].question), known(topics[5].fact));
    to('回到调查现场。', 'hub');
  } else if (scene === 'contact') {
    actor = 'lin';
    speaker = '林先生';
    face = 'react';
    line = '从这道黄线走到牌桌，要经过你和两台摄像机。你看录像，我一步也没有迈出去。';
    choice(
      '“我查的是信。有人换过它吗？”',
      () => question(topics[0].question),
      known(topics[0].fact),
    );
    choice(
      '“那你以前来过这里吗？”',
      () => {
        talk('那你以前来过这里吗？', '林先生', '上周我也来过。', topics[2].fact);
        go('receipt');
      },
      known(topics[2].fact),
    );
    to('去检查发牌机。', 'machine');
  } else if (scene === 'machine') {
    line =
      '我们用演示结束时的记录做个对照。假如当时接着发第二轮，或者关机后重新发第一轮，哪一次还能对上这封信？';
    testMachine('按发牌键，让它再发一轮。', 'advance');
    testMachine('转动旋钮，完整重启。', 'restart');
    choice('查两场演示的开机记录。', () => question(topics[5].question), known(topics[5].fact));
    to('去副机上试试不同的设置。', 'lab');
    to('回到调查现场。', 'hub');
  } else if (scene === 'lab') {
    face = 'think';
    line =
      '这台副机和台上的一样。放好牌，再给程序一个起始数字，它就按这个数字决定每一步怎么换牌。我们只改一样，再跟信比比？';
    testMachine('只把放进去的头两张牌对调。', 'input');
    testMachine('只换程序起步时的数字。', 'program');
    testMachine('照演示时的牌序和数字再洗一次。', 'restore');
    to('回到发牌机旁。', 'machine');
    to('回到调查现场。', 'hub');
  } else if (scene === 'custom') {
    line = repeatNotice || '你想核实什么？可以问我“他碰过牌吗”，也可以让我“试试重启机器”。';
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
    if (latest?.choices?.length)
      latest.choices.forEach((q) => {
        const topic = topics.find((t) => t.question === q);
        choice(q, () => question(q), topic && known(topic.fact));
      });
    else if (latest?.label === '实验记录') {
      choice('翻开预测，逐张对照。', () => show('cards'));
      to('回到发牌机旁。', 'machine');
      to('“再换一个条件。”', 'lab');
    } else if (s.entries.some((e) => e.fact === topics[3].fact))
      to('去发牌机旁做个对照。', 'machine');
    if (!latest?.choices?.length) to('“我还有个问题。”', 'custom');
    to('回到调查现场。', 'hub');
  } else if (scene === 'deduce') {
    face = 'think';
    line =
      '我有两个疑问。他写信时参考了什么？他凭什么知道今天还会发出同样的牌？你可以先说第一件，也可以把整个经过写给我。';
    if (s.deductionStep >= 3) choice('去验证我的推理。', () => submit(s.explanation));
    else
      to(
        s.deductionStep ? '接着说刚才的推理。' : '“我从那封信说起。”',
        (['origin', 'cards', 'program'] as const)[s.deductionStep],
      );
    to('我想再查一查。', 'hub');
  } else if (scene === 'origin' || scene === 'cards' || scene === 'program') {
    const rejection =
      latest?.label === '核查解释' && answers[scene].includes(latest.question)
        ? latest.text + ' '
        : '';
    line =
      rejection +
      (scene === 'origin'
        ? '先说林先生。发牌还没开始，他依据什么写下五十二张牌？'
        : scene === 'cards'
          ? '好。他手里有上周的清单。可到了今天，机器开始洗牌前，两副牌的顺序有什么关系？'
          : '进牌顺序对上了。洗牌时的每一步，又为什么会重演？');
    const correct = { origin: 0, cards: 1, program: 2 }[scene];
    answers[scene].forEach((label, i) =>
      choice(
        label,
        () => {
          if (i !== correct)
            set((st) =>
              log(st, label, {
                label: '核查解释',
                text: {
                  origin: '信是在装牌前封好的。想想林先生以前看过什么。',
                  cards: '信上写了整副牌。只知道一张的位置，还解释不了其余的牌。',
                  program: '再看开机记录：机器里没有读信的装置，两次启动时程序读到的是同一个数字。',
                }[scene],
              }),
            );
          else if (scene === 'origin' || scene === 'cards') {
            set((st) => ({ ...st, deductionStep: scene === 'origin' ? 1 : 2 }));
            go(scene === 'origin' ? 'cards' : 'program');
          } else submit([answers.origin[0], answers.cards[1], answers.program[2]].join(''));
        },
        s.entries.some((e) => e.label === '核查解释' && e.question === label)
          ? '已排除'
          : undefined,
      ),
    );
    to('返回现场核实。', 'hub');
  } else if (scene === 'predict') {
    line =
      latest?.label === '重新预测'
        ? latest.text
        : '假设机器刚发完信里的那副牌。现在由你来操作：怎么让它把这 52 张牌照原样再发一遍？';
    verdictTest('接着发第二轮。', 'advance');
    verdictTest('只调换两张进牌。', 'input');
    verdictTest('完整重启，再发第一轮。', 'restart');
    choice('暂缓结案。', () => {
      set((st) => ({ ...st, stage: 'inquiry' }));
      go('hub');
    });
  } else {
    actor = 'lin';
    speaker = '林先生';
    face = 'react';
    line =
      '上周散场时，我拿走了出牌清单。今天写信，我照着它抄了 52 行。你刚刚让机器又发了一遍，这就是我的秘密。';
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
          saved={s.opened || scene !== 'envelope'}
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
            src={art + actor + '-' + face + '.svg'}
            alt={speaker + '的立绘'}
          />
          <div className="vn-play">
            <div className="vn-options" key={scene + '-' + s.entries.length}>
              {choices.map(({ title, action, done }) => (
                <button key={title} onClick={action} disabled={Boolean(done)}>
                  <span>{title}</span>
                  {done ? <small>{done}</small> : <ChevronRight size={16} />}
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
                    onChange={(e) => {
                      if (scene === 'custom') {
                        write(e.target.value);
                        notifyRepeat('');
                      } else set({ ...s, draft: e.target.value });
                    }}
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
            <p>人物插画　Pablo Stanley</p>
            <a href="https://www.dicebear.com/styles/avataaars/">Avataaars · 人物素材与许可 ↗</a>
            <p>林先生和小禾的造型选自同一套免费插画，按角色搭配了服装、配色和表情。</p>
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
            <p>
              每格是一次出牌。上面是信里写的牌，下面是机器实际发的牌。52 个位置中有{' '}
              {matches(s.machine.deck)} 个对上了。
            </p>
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
                  两次开机时，牌按同样的顺序放好，程序也读到了同一个起始数字。于是每一步交换的都是同样两个位置，最后发出来的整副牌也一样。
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
