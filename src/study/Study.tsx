import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Camera,
  Check,
  Layers2,
  NotebookPen,
  RotateCcw,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';
import { fisherYates } from '../algorithms/fisherYates';
import { cryptoRandom } from '../algorithms/randomGenerator';
import { orderedDeck } from '../analysis/sequenceAnalysis';
import { cardLabel } from '../components/cardData';
import { chapters, quiz } from './chapters';
import { CardFan, Face } from './cards';
import { OddsExperiment } from './OddsExperiment';
import { exactInteger, maxAttempts } from './Numbers';
import { CycleExperiment, PeriodProof, RiffleExperiment } from './Shuffles';
import { CapacityExperiment, capacityEvidence } from './Capacity';
import {
  Dialogue,
  MagicShow,
  NextReply,
  PhotoComparison,
  Reply,
  showScenes,
  type ShowScene,
} from './MagicShow';
import './study.css';
import './story.css';
import { FreeTable } from './FreeTable';

const experiments = [CycleExperiment, RiffleExperiment, OddsExperiment, CapacityExperiment];
const studyKey = 'deck-study-v2';
const title = '玩转扑克牌';
type Notebook = {
  version: 3;
  discussedPeriod: boolean;
  deck: number[];
  evidence: string[];
  scene: 'cover' | ShowScene;
  index: number;
  marked: number[];
  doubt: number;
  passed: boolean;
};
const blank: Notebook = {
  version: 3,
  discussedPeriod: false,
  deck: [],
  evidence: [],
  scene: 'cover',
  index: 0,
  marked: [],
  doubt: -1,
  passed: false,
};
type Overlay =
  | 'task'
  | 'new-task'
  | 'notes'
  | 'photo'
  | 'period'
  | 'experiment'
  | 'review'
  | 'recap'
  | 'birthday'
  | 'reset'
  | null;

function validCard(id: unknown): id is number {
  return typeof id === 'number' && Number.isInteger(id) && id >= 0 && id < 52;
}

function load(): Notebook {
  try {
    const saved = JSON.parse(localStorage.getItem(studyKey) ?? 'null');
    const old = saved?.version === undefined;
    if (
      (!old && saved?.version !== 3) ||
      !showScenes.includes(saved?.scene) ||
      !Array.isArray(saved.deck) ||
      saved.deck.length !== 52 ||
      !saved.deck.every(validCard) ||
      new Set(saved.deck).size !== 52 ||
      !Array.isArray(saved.marked) ||
      saved.marked.length !== (saved.scene === 'choose' ? 0 : 2) ||
      !saved.marked.every(validCard) ||
      new Set(saved.marked).size !== saved.marked.length ||
      !Array.isArray(saved.evidence) ||
      saved.evidence.length > chapters.length + Number(old) ||
      !saved.evidence.every((entry: unknown) => typeof entry === 'string') ||
      !Number.isInteger(saved.index) ||
      saved.index < 0 ||
      saved.index > saved.evidence.length
    )
      return blank;
    const entries: string[] = saved.evidence;
    const evidence = (old ? entries.filter((_, index) => index !== 2) : entries).map(
      (note, index) => {
        if (index === 3 && /^同一个种子 /.test(note)) return capacityEvidence;
        if (index === 2 && note.startsWith('138 亿年内，假想尝试共约 ')) {
          return note.replace(
            /假想尝试共约 .*? 次。/,
            `假想共洗 ${exactInteger(maxAttempts)} 次。`,
          );
        }
        return note;
      },
    );
    return {
      ...saved,
      version: 3,
      evidence,
      index: old && saved.index > 2 ? saved.index - 1 : saved.index,
      discussedPeriod: old ? evidence.length >= 2 : Boolean(saved.discussedPeriod),
      passed: Boolean(saved.passed) && evidence.length === chapters.length,
    };
  } catch {
    return blank;
  }
}

function highlight(line: string) {
  return line
    .split(/(【[^】]+】)/g)
    .map((part, i) => (part.startsWith('【') ? <mark key={i}>{part.slice(1, -1)}</mark> : part));
}

function shuffleChoices(index: number) {
  return fisherYates(orderedDeck(3), cryptoRandom()).map(
    (i) => [quiz[index].answer, ...quiz[index].distractors][i],
  );
}

function Review({ finish }: { finish: () => void }) {
  const [index, setIndex] = useState(0);
  const [choices, setChoices] = useState(() => shuffleChoices(0));
  const [selected, select] = useState<string>();
  const question = quiz[index];
  const failed = selected !== undefined && selected !== question.answer;
  function next() {
    if (failed) {
      select(undefined);
      return;
    }
    if (index === quiz.length - 1) return finish();
    const target = index + 1;
    setChoices(shuffleChoices(target));
    setIndex(target);
    select(undefined);
  }
  return (
    <section className="review-study">
      <div className="quiz-progress" aria-label={`第 ${index + 1} 题，共 ${quiz.length} 题`}>
        {quiz.map((item, i) => (
          <span
            key={item.question}
            className={i === index ? 'current' : i < index ? 'answered' : ''}
          >
            {i < index ? <Check size={16} /> : i + 1}
          </span>
        ))}
      </div>
      <h2>{question.question}</h2>
      <div className="review-options">
        {choices.map((option, i) => (
          <button
            key={option}
            disabled={selected !== undefined}
            className={selected === option ? (failed ? 'wrong' : 'right') : ''}
            onClick={() => select(option)}
          >
            <span>{'ABC'[i]}</span>
            {option}
          </button>
        ))}
      </div>
      {selected && (
        <div className={`quiz-feedback ${failed ? 'wrong' : 'right'}`} role="status">
          <strong>{failed ? '这题再试一次' : '答对了'}</strong>
          <p>{question.explanation}</p>
          <button className="primary-action" onClick={next}>
            {failed ? '重答这一题' : index === quiz.length - 1 ? '完成研究' : '下一题'}
            <ArrowRight size={16} />
          </button>
        </div>
      )}
    </section>
  );
}

function EvidenceList({ evidence }: { evidence: string[] }) {
  return (
    <ol className="study-evidence">
      {evidence.map((note, index) => (
        <li key={chapters[index].nav}>
          <span>
            {String(index + 1).padStart(2, '0')}　{chapters[index].nav}
          </span>
          <p>{note}</p>
        </li>
      ))}
    </ol>
  );
}

export default function Study() {
  const [notebook, setNotebook] = useState(load);
  const [exploring, explore] = useState(false);
  const [overlay, show] = useState<Overlay>(null);
  const [experimentOpen, setExperimentOpen] = useState(false);
  const [storageAvailable, setStorageAvailable] = useState(true);
  const [copyState, setCopyState] = useState('');
  const dialog = useRef<HTMLDialogElement>(null);
  const { deck, scene, marked, doubt, index, evidence, passed, discussedPeriod } = notebook;
  const cover = scene === 'cover';
  const research = scene === 'research';
  const review = research && index === chapters.length;
  const finished = review && passed;
  const magicSeen = scene !== 'cover' && showScenes.indexOf(scene) >= showScenes.indexOf('reveal');
  const chapter = chapters[index];
  const Experiment = experiments[index];
  const recorded = evidence[index];

  useEffect(() => {
    try {
      localStorage.setItem(studyKey, JSON.stringify(notebook));
    } catch {
      setStorageAvailable(false);
    }
  }, [notebook]);

  useEffect(() => {
    const node = dialog.current;
    if (overlay && !node?.open) node?.showModal();
    else if (!overlay) node?.close();
    if (node) node.scrollTop = 0;
  }, [overlay]);

  function start() {
    setNotebook({ ...blank, deck: fisherYates(orderedDeck(), cryptoRandom()), scene: 'choose' });
  }
  function swap([left, right]: [number, number]) {
    setNotebook((previous) => {
      const next = [...previous.deck];
      [next[left], next[right]] = [next[right], next[left]];
      return { ...previous, deck: next, marked: [next[left], next[right]], scene: 'ready' };
    });
  }
  function go(scene: ShowScene) {
    setNotebook((previous) => ({ ...previous, scene }));
  }
  function chapterTo(next: number, announce = false) {
    setNotebook((previous) => ({ ...previous, scene: 'research', index: next }));
    setExperimentOpen(false);
    show(announce ? 'new-task' : null);
  }
  function openExperiment() {
    setExperimentOpen(true);
    show('experiment');
  }
  function record(note: string) {
    setNotebook((previous) => {
      const evidence = [...previous.evidence];
      evidence[overlay === 'birthday' ? 2 : previous.index] = note;
      return { ...previous, evidence };
    });
    setCopyState('');
    setExperimentOpen(false);
    show(overlay === 'birthday' ? 'recap' : null);
  }
  function reset() {
    explore(false);
    setNotebook(blank);
    window.scrollTo(0, 0);
    setExperimentOpen(false);
    setCopyState('');
    show(null);
  }
  function finish() {
    setNotebook((previous) => ({ ...previous, passed: true }));
    show(null);
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(
        [`${title} · 研究笔记`, '照片牌序 ' + deck.map(cardLabel).join(' '), ...evidence].join(
          '\n\n',
        ),
      );
      setCopyState('已复制研究笔记。');
    } catch {
      setCopyState('请在总结中选中文字复制，或打印成 PDF。');
    }
  }

  const task = review
    ? {
        title: '把魔术讲清楚',
        objective: '用四道单选还原经过。四题全部选对即完成，答错可重答当前题。',
      }
    : chapter;
  const playerIsThinking = Boolean(recorded) && (index === 2 || (index === 0 && !discussedPeriod));
  const guideLine = review
    ? '把照片放在桌上。先说清这场魔术是怎么做到的，再想想普通洗牌和电脑洗牌有什么不同。'
    : index === 0 && recorded && discussedPeriod
      ? '起点第二张，第四次在第 17 位，第十次在第 5 位，第一次回原位是在第八次。其它牌也按同一条规则移动。每轮把从 0 开始的位置编号乘 2 后取模 51，而 2⁸ 除以 51 余 1，所以【八次后所有位置同时复原】。'
      : recorded
        ? chapter?.after
        : chapter?.guide;

  return (
    <main className={`deck-study magic-study${cover ? ' magic-cover' : ''}`}>
      <header className="study-header">
        <div className="study-brand">
          <span>
            <Layers2 size={20} strokeWidth={1.55} />
          </span>
          {title}
        </div>
        <div className="study-tools">
          {research && !finished && (
            <button onClick={() => show('task')}>
              <span className="task-dot" /> 当前任务
            </button>
          )}
          {marked.length === 2 && (
            <button onClick={() => show('photo')} aria-label="查看起点照片">
              <Camera size={17} />
            </button>
          )}
          <button className="story-notes-toggle" onClick={() => show('notes')}>
            <NotebookPen size={17} /> 手记{' '}
            <span className="note-count">{evidence.length + Number(magicSeen)}</span>
          </button>
        </div>
      </header>
      {cover ? (
        <div className="study-container magic-intro">
          <div className="study-hero">
            <div className="opening-texture" />
            <div className="study-hero-copy">
              <p className="study-kicker">
                <span /> 小剧场 · 纸牌魔术
              </p>
              <h1>
                玩转
                <br />
                <em>扑克牌</em>
              </h1>
              <p className="study-lead">
                灯亮了。魔术师把 52 张牌摊开，
                <br className="hero-break" />
                示意你到桌边来。
              </p>
              <button className="primary-action" onClick={start}>
                坐到牌桌旁 <ArrowRight size={18} />
              </button>
            </div>
            <div className="hero-fan">
              <CardFan deck={orderedDeck()} faceUp={false} />
            </div>
            <div className="felt-edge" />
          </div>
        </div>
      ) : finished && exploring ? (
        <FreeTable photo={deck} marker={marked[0]} leave={() => explore(false)} />
      ) : finished ? (
        <section className="victory" aria-labelledby="victory-title">
          <div className="victory-cards" aria-hidden="true">
            {deck.slice(0, 5).map((id) => (
              <Face key={id} id={id} />
            ))}
          </div>
          <div className="victory-medal" aria-hidden="true">
            <Trophy size={31} />
          </div>
          <h1 id="victory-title">恭喜通关！</h1>
          <p>四道推理题全部答对。现在你能解释这场纸牌魔术了。</p>
          <div className="lab-controls">
            <button className="primary-action" onClick={() => explore(true)}>
              自由实验台 <ArrowRight size={17} />
            </button>
            <button className="minor" onClick={() => show('recap')}>
              翻看研究结论 <ArrowRight size={17} />
            </button>
            <button className="minor" onClick={reset}>
              再来一次
            </button>
          </div>
        </section>
      ) : (
        <div className="magic-layout">
          <section className={`magic-stage scene-${scene}`} aria-label="牌桌故事">
            <div className="theatre-curtain" aria-hidden="true" />
            <div className="theatre-felt" aria-hidden="true" />
            {!research ? (
              <MagicShow
                scene={scene}
                deck={deck}
                marked={marked}
                doubt={doubt}
                go={go}
                swap={swap}
                compare={() => show('photo')}
                chooseDoubt={(next) =>
                  setNotebook((previous) => ({ ...previous, doubt: next, scene: 'visitor' }))
                }
                begin={() => chapterTo(0, true)}
              />
            ) : (
              <>
                <div className="show-setting">
                  <span>散场后 · 牌桌旁</span>
                  <h1>{review ? '这场魔术怎么做到的？' : chapter?.title}</h1>
                </div>
                <img
                  className="show-actor"
                  src={
                    import.meta.env.BASE_URL +
                    `stage/xiaohe-${recorded || passed ? 'react' : 'calm'}.svg`
                  }
                  alt="小禾"
                />
                <div className="show-spread research-hand" aria-label="照片里的牌">
                  <div className="show-round">
                    <Camera size={15} /> 起点照片 · 第 2～8 位
                  </div>
                  <div className="show-hand">
                    {deck.slice(1, 8).map((id) => (
                      <div key={id} className={marked.includes(id) ? 'marked-card' : undefined}>
                        <Face id={id} />
                      </div>
                    ))}
                  </div>
                </div>
                <Dialogue
                  speaker={playerIsThinking ? '我心里想' : '小禾'}
                  options={
                    review ? (
                      <NextReply action={() => show('review')}>开始推理</NextReply>
                    ) : recorded ? (
                      <>
                        <Reply disabled action={() => {}}>
                          已记录这条发现
                        </Reply>
                        <Reply action={openExperiment}>再做一次实验</Reply>
                        {index === 0 && (
                          <Reply
                            disabled={discussedPeriod}
                            action={() =>
                              setNotebook((previous) => ({ ...previous, discussedPeriod: true }))
                            }
                          >
                            {discussedPeriod
                              ? '已讨论第 4、8、10 次'
                              : '为什么恰好是第八次？第四次和第十次呢？'}
                          </Reply>
                        )}
                        {index === 0 && discussedPeriod && (
                          <Reply action={() => show('period')}>查看第 4、8、10 次的对照</Reply>
                        )}
                        {(index !== 0 || discussedPeriod) && (
                          <NextReply action={() => chapterTo(index + 1, index !== 2)}>
                            {index === 2
                              ? '那电脑洗牌就是完全随机的吗？'
                              : index + 1 === chapters.length
                                ? '回到魔术，开始推理'
                                : `继续追问 · ${chapters[index + 1].nav}`}
                          </NextReply>
                        )}
                      </>
                    ) : (
                      <NextReply action={openExperiment}>
                        {index === 0 ? '打开慢动作回放' : '打开实验台'}
                      </NextReply>
                    )
                  }
                >
                  {highlight(guideLine ?? '')}
                </Dialogue>
              </>
            )}
          </section>
          <aside className="stage-notebook" aria-label="手记">
            <h2>
              <NotebookPen size={21} /> 手记
            </h2>
            {magicSeen ? (
              <>
                <div className="magic-observation">
                  <strong>开场观察</strong>
                  <p>
                    洗前我换了 {marked.map(cardLabel).join(' 和 ')}。第七次和照片不同，第八次{' '}
                    {deck.length} 张全部复原。
                  </p>
                  <button onClick={() => show('photo')}>
                    查看照片 <ArrowUpRight size={13} />
                  </button>
                </div>
                <EvidenceList evidence={evidence} />
              </>
            ) : (
              <p>先看表演。有值得记下的地方，手记会留住它。</p>
            )}
            {research && (
              <nav className="story-chapters" aria-label="已解锁的调查">
                {chapters.map((item, i) => (
                  <button
                    key={item.nav}
                    aria-current={i === index ? 'step' : undefined}
                    disabled={i > evidence.length || (i > 0 && !discussedPeriod)}
                    onClick={() => chapterTo(i)}
                  >
                    {i < evidence.length ? <Check size={13} /> : <span>{i + 1}</span>}
                    {item.nav}
                  </button>
                ))}
                <button
                  aria-current={review ? 'step' : undefined}
                  disabled={evidence.length !== chapters.length}
                  onClick={() => chapterTo(chapters.length)}
                >
                  推理
                </button>
              </nav>
            )}
          </aside>
        </div>
      )}
      {!storageAvailable && (
        <p role="status" className="study-storage">
          本机保存不可用，刷新前请保留当前页面。
        </p>
      )}
      <footer className="magic-footer">
        <span>纸牌实验与调查手记</span>
        <div>
          {!cover && (
            <button onClick={() => show('reset')}>
              <RotateCcw size={14} /> 重新开始
            </button>
          )}
        </div>
      </footer>
      <dialog
        ref={dialog}
        className={`study-dialog${overlay === 'new-task' ? ' wide-briefing' : overlay === 'photo' ? ' photo-dialog' : ['experiment', 'period', 'review', 'recap', 'birthday'].includes(overlay ?? '') ? ' wide-story-dialog' : ''}`}
        aria-labelledby="study-dialog-title"
        onCancel={() => show(null)}
      >
        <button className="close-study" aria-label="关闭窗口" onClick={() => show(null)}>
          <X size={22} />
        </button>
        {(overlay === 'task' || overlay === 'new-task') && task && (
          <>
            <div className="task-card-mark">
              <Sparkles size={24} />
            </div>
            <small>
              {overlay === 'new-task' ? '新任务' : '当前任务'} · {index + 1} /{' '}
              {String(chapters.length + 1).padStart(2, '0')}
            </small>
            <h2 id="study-dialog-title">{task.title}</h2>
            <p>{task.objective}</p>
            <button className="primary-action" onClick={() => show(null)}>
              回到牌桌 <ArrowRight size={17} />
            </button>
          </>
        )}
        {experimentOpen && chapter && Experiment && (
          <section hidden={overlay !== 'experiment'} className="story-experiment">
            <h2 id={overlay === 'experiment' ? 'study-dialog-title' : undefined}>
              {chapter.title}
            </h2>
            <p className="experiment-description">{chapter.objective}</p>
            <Experiment key={index} record={record} original={deck} marked={marked[0]} />
          </section>
        )}
        {overlay === 'notes' && (
          <>
            <h2 id="study-dialog-title">调查手记</h2>
            {magicSeen && (
              <p>
                我换过的两张牌也回到了照片的位置。
                <button className="minor" onClick={() => show('photo')}>
                  查看照片
                </button>
              </p>
            )}
            {evidence.length ? (
              <EvidenceList evidence={evidence} />
            ) : (
              <p>实验完成后，验证过的发现会留在这里。</p>
            )}
          </>
        )}
        {overlay === 'photo' && (
          <>
            <h2 id="study-dialog-title">起点照片</h2>
            {magicSeen ? (
              <PhotoComparison deck={deck} />
            ) : (
              <div className="first-photo" aria-label="照片里的 52 张牌">
                {deck.map((id) => (
                  <Face key={id} id={id} />
                ))}
              </div>
            )}
          </>
        )}
        {overlay === 'period' && (
          <>
            <h2 id="study-dialog-title">为什么恰好是第八次？</h2>
            <PeriodProof deck={deck} />
          </>
        )}
        {overlay === 'review' && (
          <>
            <h2 id="study-dialog-title">把魔术讲清楚</h2>
            <details className="math-note review-notebook">
              <summary>翻看这场表演的调查手记</summary>
              <p>换过两张的起点照片，和第八次洗牌后的 52 个位置全部相同。</p>
              <EvidenceList evidence={evidence} />
            </details>
            <Review finish={finish} />
          </>
        )}
        {overlay === 'birthday' && (
          <section className="story-experiment">
            <h2 id="study-dialog-title">{chapters[2].title}</h2>
            <OddsExperiment original={deck} record={record} />
          </section>
        )}
        {overlay === 'recap' && (
          <section className="end-report">
            <h2 id="study-dialog-title">通关手记</h2>
            <p>
              魔术师反复执行同一个外洗规则，所以可以保证牌回到照片位置。普通交错是否接近均匀、电脑能覆盖多少牌序，分别要用分布和状态空间来检验。
            </p>
            <EvidenceList evidence={evidence} />
            <div className="lab-controls">
              <button className="minor" onClick={() => show('birthday')}>
                重做生日悖论实验
              </button>
              <button className="primary-action" onClick={copy}>
                复制研究笔记
              </button>
              <button className="minor" onClick={() => window.print()}>
                打印 / 保存 PDF
              </button>
            </div>
            {copyState && <p role="status">{copyState}</p>}
          </section>
        )}
        {overlay === 'reset' && (
          <>
            <h2 id="study-dialog-title">重新看这场魔术？</h2>
            <p>本轮换牌、照片和手记将清空。</p>
            <button className="primary-action" onClick={reset}>
              确认重新开始
            </button>
            <button className="minor" onClick={() => show(null)}>
              保留进度
            </button>
          </>
        )}
      </dialog>
    </main>
  );
}
