import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  ChevronDown,
  ChevronRight,
  Fingerprint,
  Menu,
  ClipboardList,
  X,
} from 'lucide-react';
import { ask, experiment, fresh, hint, key, loadSession, log, type Session } from './session';
import { assess, topics } from './host';
import { firstDeal, matches, operate, operations, type Operation } from './machine';
import { CardComparison } from './CardComparison';
import { CaseDocuments, StartupRecords } from './CaseDocuments';
import { DemoStage } from './DemoStage';
import { bootLogs, caseProgress, checkedLetter, oldPrintout, tasks } from './evidence';
import { Clues, collectedClues } from './Clues';
import { Prologue, type Opening } from './Prologue';
import './mystery.css';
import './evidence.css';

type Actor = 'lin' | 'xiaohe';
type Face = 'calm' | 'think' | 'react';
const scenes = [
  'envelope',
  'deal',
  'open',
  'lin',
  'records',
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
type Overlay =
  | 'menu'
  | 'notes'
  | 'credits'
  | 'cards'
  | 'files'
  | 'printout'
  | 'boot'
  | 'task'
  | 'new-task'
  | 'reset'
  | 'clues'
  | null;
type Choice = { title: string; action: () => void; done?: string };
const art = import.meta.env.BASE_URL + 'stage/';
const answers = {
  origin: ['上周的出牌清单', '今天的出牌记录', '两场演示的启动记录'],
  cards: ['两次都随便放入一副牌。', '启动时，牌都归回同样的顺序。', '只有顶牌被放回原位。'],
  program: [
    '每一轮都换了新的随机来源。',
    '机器读到了信里的预测。',
    '同一套程序，从同一个数字开始。',
  ],
};
function resume(s: Session): Scene {
  if (s.stage === 'closed') return 'ending';
  const progress = caseProgress(s);
  let saved: Scene | undefined;
  try {
    saved = JSON.parse(localStorage.getItem(key) ?? '{}')?.scene;
  } catch {
    /* Continue at the first unfinished task. */
  }
  if (!s.opened) return saved === 'deal' ? 'deal' : 'envelope';
  if (!progress.compared || saved === 'open') return 'open';
  if (!progress.printout) return saved === 'records' ? 'records' : 'lin';
  if (saved === 'records') return 'records';
  if (!progress.logs) return 'machine';
  if (s.stage === 'prediction') return 'predict';
  return saved &&
    scenes.includes(saved) &&
    !['deal', 'envelope', 'open', 'lin', 'records', 'ending', 'predict'].includes(saved)
    ? saved
    : 'deduce';
}
function emphasize(line: string) {
  // Brackets mark clues in scene dialogue; names and other copy stay unstyled.
  return line
    .split(/(【[^】]+】)/g)
    .map((part, index) =>
      part.startsWith('【') ? <mark key={index}>{part.slice(1, -1)}</mark> : part,
    );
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
        {emphasize(text)}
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
    [comparisonOp, compareOperation] = useState<Operation | null>(null),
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
  const progress = caseProgress(s);
  const task =
    !s.opened || s.stage === 'closed'
      ? undefined
      : scene === 'open'
        ? tasks.compare
        : scene === 'records' || !progress.printout
          ? tasks.records
          : scene === 'machine' || !progress.logs
            ? tasks.machine
            : tasks.conclusion;
  const inspected = s.entries
    .filter((entry) => entry.label === '已查看')
    .map((entry) => entry.question);
  const mainTestComplete = progress.advanced && progress.restarted;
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
  function unlock(where: Scene) {
    go(where);
    show('new-task');
  }
  function fileEvidence(title: string, finding: string) {
    set((st) => log(st, title, { label: '已收录', text: finding }));
    show(null);
  }
  function viewCards(op: Operation | null) {
    compareOperation(op);
    show('cards');
  }
  function runMainTest(op: 'advance' | 'restart') {
    set((st) => experiment(st, op));
    viewCards(op);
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
    line = '我一直站在这道黄线外。等机器发完，你再开信。里面写了它待会儿要发的每一张牌。';
    to('接过密封的信。', 'deal');
  } else if (scene === 'deal') {
    line =
      '工作人员刚发完。林先生在发牌前就把信交给你，而且【从头到尾没碰过牌】。拆开信，拿我的出牌记录去对。';
    choice('拆开信封。', () => {
      set((st) => ({ ...st, opened: true }));
      unlock('open');
    });
  } else if (scene === 'open') {
    face = 'react';
    line = progress.compared
      ? '第 1、26、52 张都对，整张清单也是【52 张全中】。可他发牌前就写好了。这副牌的顺序，他从哪儿知道的？'
      : '信上列了 52 张牌，连顺序都写了。我们拿今天的出牌记录并排看看。';
    choice(
      '核对信和今天的出牌记录。',
      () => viewCards(null),
      progress.compared ? '已核对' : undefined,
    );
    if (progress.compared) to('拿着信去问林先生。', 'lin');
  } else if (scene === 'lin') {
    actor = 'lin';
    speaker = '林先生';
    face = 'think';
    line =
      '你们宣传说这台机器【每次开机都会洗出新的顺序】。上周我也来看过，散场时带走了一袋资料。你们找找看。';
    choice('接过上周的资料袋。', () => unlock('records'));
  } else if (scene === 'records') {
    line = progress.printout
      ? '上周的清单和信【一行都没差】。他有东西可以抄了。可机器今天为什么又发了同一副？'
      : '袋子里有三样东西。找一份能告诉我们上周每一张牌是什么的记录。';
    choice('翻查上周的资料袋。', () => show('files'), progress.printout ? '已收录' : undefined);
    if (progress.printout) choice('去台上验证发牌机。', () => unlock('machine'));
  } else if (scene === 'machine') {
    line = progress.logs
      ? '这台机器每次通电都会【把牌归回原序】，程序也【从同一个数字开始】。只接着发，机器会沿用上轮结束时的状态。上周和今天恰好都是开机后的第一轮。'
      : mainTestComplete
        ? '只接着发，牌序就变了。关机再开却【整副牌又对上了】。开机到底恢复了什么？去查两场演示的启动记录。'
        : '林先生听到的是“每次开机都不同”。我们分别试【保持通电】和【关机再开】，看看哪种会重现信里的顺序。';
    choice(
      '保持通电，接着发第二轮。',
      () => runMainTest('advance'),
      progress.advanced ? '已实验' : undefined,
    );
    choice(
      '关机重开，再发第一轮。',
      () => runMainTest('restart'),
      progress.restarted ? '已实验' : undefined,
    );
    if (mainTestComplete) {
      choice('查两场演示的启动记录。', () => show('boot'), progress.logs ? '已收录' : undefined);
      choice('重看两次发牌结果。', () => viewCards('advance'));
    }
    if (progress.logs) choice('把证据拼起来。', () => unlock('deduce'));
  } else if (scene === 'lab') {
    face = 'think';
    line =
      '这台副机和台上的一样。放好牌，再给程序一个起始数字，它就按这个数字决定每一步怎么换牌。我们只改一样，再跟信比比？';
    testMachine('只把放进去的头两张牌对调。', 'input');
    testMachine('只换程序起步时的数字。', 'program');
    testMachine('照演示时的牌序和数字再洗一次。', 'restore');
    to('回到发牌机旁。', 'machine');
    to('回到推理。', 'deduce');
  } else if (scene === 'custom') {
    line = repeatNotice || '你想核实什么？可以问我“他碰过牌吗”，也可以让我“试试重启机器”。';
    if (s.hintsUsed < 3)
      choice('“给我一点提示。”', () => {
        set(hint);
        go('reply');
      });
    to('回到推理。', 'deduce');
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
      choice('翻开预测，逐张对照。', () => viewCards(null));
      to('回到发牌机旁。', 'machine');
      to('“再换一个条件。”', 'lab');
    }
    if (!latest?.choices?.length) to('“我还有个问题。”', 'custom');
    to('回到推理。', 'deduce');
  } else if (scene === 'deduce') {
    face = 'think';
    line =
      '林先生说他没碰过牌。手记里现在有证据，能说明【他从哪儿知道顺序】，也能说明【机器为什么照样发出来】。你先说哪份证据能解释信的来源。';
    if (s.deductionStep >= 3) choice('去验证我的推理。', () => submit(s.explanation));
    else
      to(
        s.deductionStep ? '接着说刚才的推理。' : '“我从那封信说起。”',
        (['origin', 'cards', 'program'] as const)[s.deductionStep],
      );
    to('向小禾提问。', 'custom');
    to('在副机上单独改一项设置。', 'lab');
  } else if (scene === 'origin' || scene === 'cards' || scene === 'program') {
    const rejection =
      latest?.label === '核查解释' && answers[scene].includes(latest.question)
        ? latest.text + ' '
        : '';
    line =
      rejection +
      (scene === 'origin'
        ? '哪份证据能证明林先生在今天发牌前，就能查到这 52 张牌的顺序？'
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
                  origin: '这份资料解释不了他在今天发牌前从哪儿知道牌序。想想他上周带走了什么。',
                  cards: '信上写了整副牌。只知道一张的位置，还解释不了其余的牌。',
                  program: '再看开机记录：机器里没有读信的装置，两次启动时程序读到的是同一个数字。',
                }[scene],
              }),
            );
          else if (scene === 'origin' || scene === 'cards') {
            set((st) => ({ ...st, deductionStep: scene === 'origin' ? 1 : 2 }));
            go(scene === 'origin' ? 'cards' : 'program');
          } else
            submit(
              '林先生抄了上周的出牌清单。两场演示开机时，机器收到了同样的牌序，程序也从同一个数字开始。',
            );
        },
        s.entries.some((e) => e.label === '核查解释' && e.question === label)
          ? '已排除'
          : undefined,
      ),
    );
    to('回到推理。', 'deduce');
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
      go('deduce');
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
    <main className={'novel ' + (opening ? 'show-opening' : 'mode-' + scene)}>
      <DemoStage />
      <div className="vn-light" />
      <header className="vn-hud">
        <span className="bureau-brand">
          <Fingerprint size={20} />
          <span>随机性调查局</span>
        </span>
        <div>
          {!opening && task && (
            <button className="task-toggle" onClick={() => show('task')}>
              <ClipboardList size={16} />
              <span>当前任务</span>
            </button>
          )}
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
      <dialog
        className={
          'vn-overlay' +
          (overlay === 'cards' || overlay === 'printout'
            ? ' comparison-overlay'
            : overlay === 'new-task'
              ? ' task-intro'
              : '')
        }
        ref={dialog}
        onCancel={() => show(null)}
        aria-labelledby={
          overlay === 'task' || overlay === 'new-task'
            ? 'task-heading'
            : ['cards', 'files', 'printout', 'boot'].includes(overlay ?? '')
              ? 'evidence-title'
              : undefined
        }
      >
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
          </>
        )}
        {(overlay === 'new-task' || overlay === 'task') && task && (
          <section className="task-briefing">
            <small>
              {overlay === 'new-task' ? '新任务' : '当前任务'} · {task.number} / 04
            </small>
            <h2 id="task-heading">{task.title}</h2>
            <p>{task.goal}</p>
            <button onClick={() => show(null)}>
              {overlay === 'new-task' ? '开始调查' : '返回现场'}
            </button>
          </section>
        )}
        {overlay === 'cards' && (
          <>
            <CardComparison
              deck={
                comparisonOp
                  ? operate(comparisonOp, firstDeal()).deck
                  : scene === 'reply'
                    ? s.machine.deck
                    : firstDeal().deck
              }
              source={
                comparisonOp === 'advance'
                  ? '接着发第二轮'
                  : comparisonOp === 'restart'
                    ? '重开后的第一轮'
                    : '机器发的牌'
              }
              checked={scene === 'open' ? s.checkedCards : undefined}
              onCheck={
                scene === 'open' && !progress.compared
                  ? (position) =>
                      set((st) =>
                        st.checkedCards.includes(position)
                          ? st
                          : { ...st, checkedCards: [...st.checkedCards, position] },
                      )
                  : undefined
              }
              onComplete={
                scene === 'open' && !progress.compared
                  ? () =>
                      fileEvidence(checkedLetter, '发牌前交到手里的信，与今天的出牌顺序完全相同。')
                  : undefined
              }
            />
            {scene === 'machine' && mainTestComplete && (
              <div className="comparison-switch">
                <button
                  onClick={() => compareOperation('advance')}
                  aria-pressed={comparisonOp === 'advance'}
                >
                  接着发第二轮
                </button>
                <button
                  onClick={() => compareOperation('restart')}
                  aria-pressed={comparisonOp === 'restart'}
                >
                  重开后的第一轮
                </button>
              </div>
            )}
          </>
        )}
        {overlay === 'files' && (
          <CaseDocuments
            inspected={inspected}
            open={(id) => {
              if (id === 'printout') show('printout');
              else set((st) => log(st, id, { label: '已查看', text: '这份资料没有出牌顺序。' }));
            }}
          />
        )}
        {overlay === 'printout' && (
          <CardComparison
            deck={firstDeal().deck}
            source="上周清单"
            submitLabel="收录清单"
            onComplete={() => fileEvidence(oldPrintout, '上周的出牌清单与这封信逐张相同。')}
          />
        )}
        {overlay === 'boot' && (
          <StartupRecords
            submit={() =>
              fileEvidence(bootLogs, '两场演示的第一轮都从同一副初始牌序和同一个程序数字开始。')
            }
          />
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
            {s.entries
              .filter((e) => e.label !== '已查看')
              .map((e, i) => (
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
