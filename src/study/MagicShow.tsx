import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, Camera, ChevronRight, CircleHelp, Sparkles } from 'lucide-react';
import { outShuffleTimeline } from '../algorithms/perfectOutShuffle';
import { cardLabel } from '../components/cardData';
import { Face } from './cards';

export const showScenes = [
  'choose',
  'ready',
  'seven',
  'reveal',
  'wonder',
  'visitor',
  'research',
] as const;
export type ShowScene = (typeof showScenes)[number];

const doubts = [
  '最后那一下，他偷偷换了一副牌？',
  '他只是碰巧洗回去了？',
  '前七次变了，第八次真的有特殊之处？',
];

const answers = [
  '你亲手换过两张，也保管了照片。我们直接用照片里的牌序重新做一遍，看看需不需要换牌。',
  '好问题。先用同样的动作重来一次，看看结果能不能预先知道。之后我们再算碰巧命中的机会。',
  '次数很可疑。先别数结局，跟住一张牌，看它每一次都被送去了哪里。',
];

export function Dialogue({
  speaker,
  children,
  options,
}: {
  speaker: string;
  children: ReactNode;
  options: ReactNode;
}) {
  return (
    <div className="story-dialogue">
      <div className="story-replies">{options}</div>
      <div className="story-speech">
        <span>{speaker}</span>
        <p aria-live="polite">{children}</p>
      </div>
    </div>
  );
}

export function Reply({
  children,
  action,
  disabled = false,
}: {
  children: ReactNode;
  action: () => void;
  disabled?: boolean;
}) {
  return (
    <button onClick={action} disabled={disabled}>
      <span>{children}</span>
      <ChevronRight size={17} />
    </button>
  );
}

export function MagicShow({
  scene,
  deck,
  marked,
  doubt,
  swap,
  go,
  compare,
  begin,
  chooseDoubt,
}: {
  scene: ShowScene;
  deck: number[];
  marked: number[];
  doubt: number;
  swap: (positions: [number, number]) => void;
  go: (scene: ShowScene) => void;
  compare: () => void;
  begin: () => void;
  chooseDoubt: (i: number) => void;
}) {
  const reduce = useReducedMotion();
  const [pick, setPick] = useState<number>();
  const [animated, setAnimated] = useState(0);
  const [playing, setPlaying] = useState(false);
  const rounds = useMemo(() => outShuffleTimeline(deck), [deck]);
  const round =
    scene === 'ready'
      ? animated
      : scene === 'seven'
        ? 7
        : scene === 'reveal' || scene === 'wonder' || scene === 'visitor'
          ? 8
          : 0;
  const current = rounds[round];
  const matches = current.filter((id, i) => id === deck[i]).length;

  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => setAnimated((n) => Math.min(7, n + 1)), 435);
    return () => window.clearInterval(timer);
  }, [playing]);

  function select(position: number) {
    if (pick === undefined || pick === position) {
      setPick(pick === position ? undefined : position);
      return;
    }
    setPick(undefined);
    swap([pick, position]);
  }

  const actor =
    scene === 'visitor'
      ? 'xiaohe-think'
      : scene === 'wonder'
        ? undefined
        : scene === 'reveal'
          ? 'lin-react'
          : 'lin-calm';
  const speaker = scene === 'visitor' ? '小禾' : scene === 'wonder' ? '我心里想' : '魔术师 · 林';
  let line: ReactNode;
  let options: ReactNode;
  if (scene === 'choose') {
    line = '我说，洗完还能恢复原样。怕我事先排好了牌？你来交换两张，亲自定下我要还原的顺序。';
    options = (
      <span className="show-instruction">
        <Camera size={16} /> {pick === undefined ? '在桌面上先选一张牌' : '再选一张牌，完成交换'}
      </span>
    );
  } else if (scene === 'ready') {
    line = playing ? (
      '你看着他一次次切牌、交错、合拢。桌上的牌跟照片里的位置比，正在发生变化。'
    ) : (
      <>
        只换了 <mark>{marked.map(cardLabel).join(' 和 ')}</mark>，其余 50 张没动。照片拍下的是
        <mark>交换后</mark>的顺序。盯紧这两张，看我能不能送它们回来。
      </>
    );
    options = !playing ? (
      <Reply
        action={() => {
          setAnimated(0);
          setPlaying(true);
        }}
      >
        看他洗前七次
      </Reply>
    ) : animated === 7 ? (
      <Reply
        action={() => {
          setPlaying(false);
          go('seven');
        }}
      >
        看看第七次的牌
      </Reply>
    ) : (
      <span className="show-instruction" role="status">
        正在洗第 {Math.max(animated, 1)} 次，共七次
      </span>
    );
  } else if (scene === 'seven') {
    line = (
      <>
        看，记号牌挪了位置。再洗一次，就回来。
        <mark>全部 52 张都会回到你换好后拍下的位置。</mark>
      </>
    );
    options = <Reply action={() => go('reveal')}>看他洗第八次</Reply>;
  } else if (scene === 'reveal') {
    line = (
      <>
        翻开来吧。从第一张到最后一张，<mark>{matches} 个位置</mark>和你拍的照片对得上。
      </>
    );
    options = (
      <>
        <Reply action={compare}>拿起照片，逐张核对</Reply>
        <Reply action={() => go('wonder')}>等等……他怎么知道会复原？</Reply>
      </>
    );
  } else if (scene === 'wonder') {
    line = '表演结束了。你低头看着那张照片。牌明明动过那么多次，为什么还会回来？';
    options = doubts.map((text, index) => (
      <Reply key={text} action={() => chooseDoubt(index)}>
        {text}
      </Reply>
    ));
  } else {
    line = <>你身边忽然有人说话。「我叫小禾。{answers[doubt] ?? answers[2]}」</>;
    options = <Reply action={begin}>和小禾一起回放魔术</Reply>;
  }

  const showing = current.slice(1, 8);
  return (
    <>
      <div className="show-setting">
        <span>{scene === 'visitor' ? '散场后 · 牌桌旁' : '小剧场 · 晚场'}</span>
        <h1>
          {scene === 'choose'
            ? '请你先换两张'
            : scene === 'wonder'
              ? '照片怎么会一模一样？'
              : scene === 'visitor'
                ? '「你也在想第八次？」'
                : '第八次洗牌'}
        </h1>
      </div>
      {actor && (
        <img
          key={actor.split('-')[0]}
          className="show-actor"
          src={import.meta.env.BASE_URL + 'stage/' + actor + '.svg'}
          alt={scene === 'visitor' ? '突然出现的小禾' : '魔术师林'}
        />
      )}
      <div className="show-spread">
        <div className="show-round">
          {scene === 'choose' ? (
            <>
              <Camera size={15} /> 第 2～8 位 · 选两张做记号
            </>
          ) : scene === 'ready' && !playing ? (
            <>
              <Camera size={15} /> 第 2～8 位 · 换好后已拍照
            </>
          ) : round === 8 ? (
            <>
              <Sparkles size={16} /> 第八次 · {matches} / 52 个位置相同
            </>
          ) : (
            <>
              <CircleHelp size={15} /> 已洗 {round} 次
            </>
          )}
        </div>
        {scene !== 'choose' && (
          <div className="show-markers" aria-label="两张记号牌的位置">
            {marked.map((id, i) => (
              <span key={id}>
                {cardLabel(id)} ·{' '}
                {round === 0 ? deck.indexOf(marked[1 - i]) + 1 : deck.indexOf(id) + 1} → 第{' '}
                {current.indexOf(id) + 1} 位
              </span>
            ))}
          </div>
        )}
        <div
          className="show-hand"
          aria-label={scene === 'choose' ? '可以交换的七张牌' : '当前牌序第 2 到 8 张'}
        >
          {showing.map((id, i) => (
            <motion.button
              key={id}
              layout={reduce ? false : 'position'}
              transition={{ duration: 0.32 }}
              disabled={scene !== 'choose'}
              className={marked.includes(id) ? 'marked-card' : undefined}
              aria-pressed={scene === 'choose' ? pick === i + 1 : undefined}
              aria-label={
                scene === 'choose' ? `交换第 ${i + 2} 位 ${cardLabel(id)}` : cardLabel(id)
              }
              onClick={() => select(i + 1)}
            >
              <Face id={id} />
            </motion.button>
          ))}
        </div>
      </div>
      <Dialogue speaker={speaker} options={options}>
        {line}
      </Dialogue>
    </>
  );
}

export function PhotoComparison({ deck }: { deck: number[] }) {
  const rounds = useMemo(() => outShuffleTimeline(deck), [deck]);
  const [round, selectRound] = useState(8);
  const compared = rounds[round];
  const matches = deck.filter((card, i) => card === compared[i]).length;
  return (
    <>
      <div className="lab-controls">
        {[7, 8].map((n) => (
          <button
            key={n}
            className="chip"
            aria-pressed={n === round}
            onClick={() => selectRound(n)}
          >
            第 {n} 次
          </button>
        ))}
        <strong role="status">{matches} / 52 个位置相同</strong>
      </div>
      <p>每格左边是照片里的牌，右边是第 {round} 次的结果。</p>
      <ol className="photo-pairs" aria-label="全部 52 个出牌位置">
        {deck.map((id, i) => (
          <li key={id} className={id === compared[i] ? 'photo-match' : undefined}>
            <small>{i + 1}</small>
            <span>
              <b className={Math.floor(id / 13) % 2 ? 'photo-red' : undefined}>{cardLabel(id)}</b>
              <b className={Math.floor(compared[i] / 13) % 2 ? 'photo-red' : undefined}>
                {cardLabel(compared[i])}
              </b>
            </span>
          </li>
        ))}
      </ol>
    </>
  );
}

export function NextReply({ action, children }: { action: () => void; children: ReactNode }) {
  return (
    <button className="story-next" onClick={action}>
      {children}
      <ArrowRight size={16} />
    </button>
  );
}
