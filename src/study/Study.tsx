import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Check,
  Layers2,
  NotebookPen,
  RotateCcw,
  Shuffle,
  X,
} from 'lucide-react';
import { fisherYates } from '../algorithms/fisherYates';
import { cryptoRandom } from '../algorithms/randomGenerator';
import { orderedDeck } from '../analysis/sequenceAnalysis';
import { cardLabel } from '../components/cardData';
import { chapters, quiz } from './chapters';
import { CardFan, DeckStrip, Face } from './cards';
import { CountExperiment, OddsExperiment } from './Numbers';
import { CycleExperiment, RiffleExperiment } from './Shuffles';
import { SeedExperiment } from './Seeds';
import './study.css';

const experiments = [
  CountExperiment,
  OddsExperiment,
  RiffleExperiment,
  CycleExperiment,
  SeedExperiment,
];
const videoTimes = ['00:06–00:29', '00:30–00:46', '00:46–01:06', '01:06–01:29', '01:30–01:55'];
const studyKey = 'deck-study-v1';
type Notebook = { deck: number[]; evidence: string[]; index: number; passed: boolean };
const blank: Notebook = { deck: [], evidence: [], index: -1, passed: false };
type Overlay = 'task' | 'new-task' | 'notes' | 'deck' | 'reset' | null;

function load(): Notebook {
  try {
    const saved = JSON.parse(localStorage.getItem(studyKey) ?? 'null');
    if (
      !Array.isArray(saved?.deck) ||
      saved.deck.length !== 52 ||
      new Set(saved.deck).size !== 52 ||
      !saved.deck.every((id: number) => Number.isInteger(id) && id >= 0 && id < 52) ||
      !Array.isArray(saved.evidence) ||
      saved.evidence.length > chapters.length ||
      !saved.evidence.every((entry: unknown) => typeof entry === 'string') ||
      !Number.isInteger(saved.index) ||
      saved.index < 0 ||
      saved.index > saved.evidence.length
    )
      return blank;
    return { ...saved, passed: Boolean(saved.passed) && saved.evidence.length === chapters.length };
  } catch {
    return blank;
  }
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
    if (!failed && index === quiz.length - 1) return finish();
    const target = failed ? 0 : index + 1;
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
          <p>{failed ? question.hint : '这条结论与实验相符。'}</p>
          <button className="primary-action" onClick={next}>
            {failed ? '从第一题重试' : index === quiz.length - 1 ? '完成研究' : '下一题'}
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
  const [overlay, setOverlay] = useState<Overlay>(null);
  const [storageAvailable, setStorageAvailable] = useState(true);
  const [revisiting, setRevisiting] = useState(false);
  const [copyState, setCopyState] = useState('');
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const { deck, evidence, index, passed } = notebook;
  const chapter = chapters[index];
  const Experiment = experiments[index];
  const isOpening = index < 0;
  const review = index === chapters.length;
  const recorded = evidence[index];
  const completed = passed && review;
  const strip = isOpening ? orderedDeck() : deck;

  useEffect(() => {
    try {
      localStorage.setItem(studyKey, JSON.stringify(notebook));
    } catch {
      setStorageAvailable(false);
    }
  }, [notebook]);
  useEffect(() => {
    if (overlay && !dialog.current?.open) dialog.current?.showModal();
    else if (!overlay) dialog.current?.close();
  }, [overlay]);

  function go(to: number, announce = false) {
    setNotebook((previous) => ({ ...previous, index: to }));
    setOverlay(announce ? 'new-task' : null);
    setRevisiting(false);
    window.scrollTo({ top: 0, behavior: 'instant' });
    requestAnimationFrame(() => heading.current?.focus({ preventScroll: true }));
  }
  function start() {
    setNotebook({ ...blank, deck: fisherYates(orderedDeck(), cryptoRandom()), index: 0 });
    setOverlay('new-task');
    window.scrollTo({ top: 0, behavior: 'instant' });
  }
  function record(note: string) {
    if (revisiting) {
      setRevisiting(false);
      return;
    }
    setNotebook((previous) =>
      previous.index === previous.evidence.length
        ? { ...previous, evidence: [...previous.evidence, note] }
        : previous,
    );
  }
  function reset() {
    setNotebook(blank);
    setOverlay(null);
    setCopyState('');
    setRevisiting(false);
    window.scrollTo({ top: 0, behavior: 'instant' });
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(
        ['一副牌的宇宙 · 研究笔记', ...evidence, '开场牌序 ' + deck.map(cardLabel).join(' ')].join(
          '\n\n',
        ),
      );
      setCopyState('已复制研究笔记。');
    } catch {
      setCopyState('浏览器未允许复制。可以打印研究笔记。');
    }
  }
  const guideLine = review
    ? passed
      ? '下次洗牌时，可以先问两个问题。它有多少种可能？用什么机制从中挑选？'
      : '笔记在你手边。选能被实验支持的解释。'
    : chapter && (recorded ? chapter.after : chapter.guide);
  const taskTitle = review ? '用证据回答五个问题' : chapter?.title;
  const taskGoal = review
    ? '答题时可以翻看笔记。五道单选全部答对才完成。答错从第一题重试。'
    : chapter?.objective;

  return (
    <main
      className={`deck-study${isOpening ? ' study-opening' : ''}${completed ? ' study-complete' : ''}`}
    >
      <header className="study-header">
        <div className="study-brand">
          <span>
            <Layers2 size={20} strokeWidth={1.55} />
          </span>
          一副牌的宇宙
        </div>
        <div className="study-tools">
          {!isOpening && !completed && (
            <button onClick={() => setOverlay('task')}>
              <span className="task-dot" /> 当前任务
            </button>
          )}
          <button onClick={() => setOverlay('notes')}>
            <NotebookPen size={18} /> 研究笔记 <span className="note-count">{evidence.length}</span>
          </button>
        </div>
      </header>
      <div className="study-container">
        <nav className="study-nav" aria-label="研究章节">
          {chapters.map((item, i) => (
            <button
              key={item.nav}
              aria-current={index === i ? 'step' : undefined}
              disabled={isOpening || i > evidence.length}
              onClick={() => go(i)}
            >
              <span>{i < evidence.length ? <Check size={14} /> : `0${i + 1}`}</span>
              {item.nav}
            </button>
          ))}
          <button
            aria-current={review ? 'step' : undefined}
            disabled={evidence.length !== chapters.length}
            onClick={() => go(chapters.length)}
          >
            <span>{passed ? <Check size={14} /> : '06'}</span>结论
          </button>
        </nav>
        {isOpening ? (
          <div className="study-hero">
            <div className="opening-texture" />
            <div className="study-hero-copy">
              <p className="study-kicker">
                <span /> 从一副普通的 52 张牌开始
              </p>
              <h1 ref={heading} tabIndex={-1}>
                一副牌的
                <br />
                <em>宇宙</em>
              </h1>
              <p className="study-lead">
                你刚洗出的这一副牌，
                <br className="hero-break" />
                也许是宇宙里的第一次。
              </p>
              <button className="primary-action" onClick={start}>
                <Shuffle size={20} /> 洗一副牌 <ArrowRight size={18} />
              </button>
            </div>
            <div className="hero-fan">
              <CardFan deck={strip} faceUp={false} />
            </div>
            <div className="felt-edge" />
          </div>
        ) : (
          <>
            <div className="research-heading">
              <div>
                <p className="study-kicker">
                  <span />{' '}
                  {review
                    ? passed
                      ? '研究完成'
                      : '结论验证'
                    : `实验 0${index + 1} / 05 · ${chapter.nav}`}
                </p>
                <h1 ref={heading} tabIndex={-1}>
                  {review ? (passed ? '回到你的第一副牌' : '这些证据能说明什么？') : chapter.title}
                </h1>
              </div>
              <button className="minor original-deck" onClick={() => setOverlay('deck')}>
                <span className="opening-preview" aria-hidden="true">
                  {deck.slice(0, 5).map((id) => (
                    <i key={id}>{cardLabel(id)}</i>
                  ))}
                </span>
                我的开场牌序
              </button>
            </div>
            <div className="research-grid">
              <section
                className="experiment-surface"
                aria-label={review ? '研究结论' : chapter.title}
              >
                {Experiment && (!recorded || revisiting) && (
                  <Experiment key={index} record={record} />
                )}
                {revisiting && (
                  <button className="minor" onClick={() => setRevisiting(false)}>
                    结束重做，查看已记录结果
                  </button>
                )}
                {chapter && recorded && !revisiting && (
                  <>
                    <div className="recorded-result">
                      <Check size={28} />
                      <h2>发现已收录</h2>
                      <p>{recorded}</p>
                    </div>
                    <div className="lab-controls">
                      <button className="minor" disabled>
                        <Check size={16} /> 已记录
                      </button>
                      <button className="minor" onClick={() => setRevisiting(true)}>
                        重做实验
                      </button>
                      <button className="primary-action" onClick={() => go(index + 1, true)}>
                        {index + 1 === chapters.length
                          ? '开始结论验证'
                          : `继续研究 · ${chapters[index + 1].nav}`}
                        <ArrowRight size={17} />
                      </button>
                    </div>
                  </>
                )}
                {review && !passed && (
                  <Review
                    finish={() => setNotebook((previous) => ({ ...previous, passed: true }))}
                  />
                )}
                {completed && (
                  <section className="end-report">
                    <h2>你能解释这副牌为什么特别了。</h2>
                    <p>
                      牌序新颖、洗牌充分、机制可预测，是三个可以分别检验的问题。这副牌在开场由浏览器随机源和
                      Fisher–Yates 抽出。一旦改用别的机制，关于它的概率结论也要重新检查。
                    </p>
                    <div className="last-cards">
                      {deck.slice(0, 7).map((id) => (
                        <Face key={id} id={id} />
                      ))}
                    </div>
                    <EvidenceList evidence={evidence} />
                    <div className="lab-controls">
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
              </section>
              <aside className="story-column">
                <section className="guide-scene">
                  <div className="guide-portrait">
                    <img
                      src={
                        import.meta.env.BASE_URL +
                        `stage/xiaohe-${recorded || passed ? 'react' : 'calm'}.svg`
                      }
                      alt=""
                    />
                    <span>小禾</span>
                  </div>
                  <div className="guide-speech">
                    {chapter && index === 0 && !recorded && (
                      <p className="guide-intro">桌灯晃了一下。桌边多了一个人。</p>
                    )}
                    <p>
                      {guideLine
                        ?.split(/(【[^】]+】)/g)
                        .map((part, i) =>
                          part.startsWith('【') ? <mark key={i}>{part.slice(1, -1)}</mark> : part,
                        )}
                    </p>
                    {chapter && <span className="film-time">对应《洗乱》 {videoTimes[index]}</span>}
                  </div>
                </section>
                <section className="compact-notebook">
                  <h2>
                    <BookOpen size={18} /> 当前记录
                  </h2>
                  {evidence.length ? (
                    <EvidenceList evidence={evidence} />
                  ) : (
                    <p>完成实验后，发现会记在这里。</p>
                  )}
                </section>
              </aside>
            </div>
          </>
        )}
        {!storageAvailable && (
          <p role="status" className="study-storage">
            本机存储暂不可用，刷新后可能丢失当前进度。
          </p>
        )}
        <footer className="study-footer">
          <span>《洗乱》互动研究手记</span>
          <div>
            <Link to="/archive">
              延伸实验 <ArrowUpRight size={14} />
            </Link>
            {!isOpening && (
              <button onClick={() => setOverlay('reset')}>
                <RotateCcw size={14} /> 重新开始
              </button>
            )}
          </div>
        </footer>
      </div>
      <dialog
        ref={dialog}
        className={`study-dialog${overlay === 'new-task' ? ' wide-briefing' : overlay === 'deck' ? ' full-deck-dialog' : ''}`}
        aria-labelledby="study-dialog-title"
        onCancel={() => setOverlay(null)}
      >
        <button className="close-study" aria-label="关闭窗口" onClick={() => setOverlay(null)}>
          <X size={22} />
        </button>
        {(overlay === 'task' || overlay === 'new-task') && (
          <>
            <div className="task-card-mark">
              <Layers2 size={26} />
            </div>
            <small>
              {overlay === 'new-task' ? '新任务' : '当前任务'} · {review ? '06' : `0${index + 1}`}
            </small>
            <h2 id="study-dialog-title">{taskTitle}</h2>
            <p>{recorded ? '这一章已经收录。可以继续下一章，或翻看研究笔记。' : taskGoal}</p>
            <button className="primary-action" onClick={() => setOverlay(null)}>
              {overlay === 'new-task' ? '回到牌桌' : '继续研究'}
              <ArrowRight size={17} />
            </button>
          </>
        )}
        {overlay === 'notes' && (
          <>
            <h2 id="study-dialog-title">研究笔记</h2>
            {evidence.length ? (
              <EvidenceList evidence={evidence} />
            ) : (
              <p>洗出你的第一副牌后，实验发现会依次记在这里。</p>
            )}
          </>
        )}
        {overlay === 'deck' && (
          <>
            <h2 id="study-dialog-title">我的第一副牌</h2>
            <p>这份顺序在开场保存，用来贯穿整段研究。</p>
            <DeckStrip deck={deck} />
          </>
        )}
        {overlay === 'reset' && (
          <>
            <h2 id="study-dialog-title">重新洗一副？</h2>
            <p>当前牌序和五项实验发现将从这份笔记清除。</p>
            <button className="primary-action" onClick={reset}>
              确认重新开始
            </button>
            <button className="minor" onClick={() => setOverlay(null)}>
              保留进度
            </button>
          </>
        )}
      </dialog>
    </main>
  );
}
