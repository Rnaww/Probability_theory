import { useLayoutEffect, useRef, useState } from 'react';
import { ArrowRight, Camera, Shuffle } from 'lucide-react';
import { fisherYates } from '../algorithms/fisherYates';
import { cryptoRandom } from '../algorithms/randomGenerator';
import { factorial, PERMUTATIONS } from '../analysis/permutationAnalysis';
import {
  compareDraws,
  pairHalf,
  pairProbability,
  simulateGroups,
  space,
  targetHalf,
  targetProbability,
} from '../analysis/repetition';
import { cardLabel } from '../components/cardData';
import { Face } from './cards';
import { age, exactInteger, FullNumbers, ScaleBar, yearlyAttempts } from './Numbers';
import './odds.css';

const scientific = (value: number) =>
  value.toExponential(2).replace('e+', ' × 10^').replace('e-', ' × 10^-');
function chance(p: number) {
  if (p === 0 || p === 1) return p * 100 + '%';
  if (p > 0.99995) return '> 99.99%';
  return p < 0.0001 ? scientific(p) : (100 * p).toFixed(2) + '%';
}

function Photo({ cards }: { cards: number[] }) {
  return (
    <div className="odds-photo" aria-label={cards.map(cardLabel).join('、')}>
      {cards.map((id) => (
        <Face key={id} id={id} />
      ))}
    </div>
  );
}

function World({ record, trial }: { record: (note: string) => void; trial: string }) {
  const [slider, setSlider] = useState(100);
  const years = slider === 100 ? age : Math.round(age ** (slider / 100));
  const attempts = BigInt(years) * yearlyAttempts;
  const m = Number(attempts);

  const [focus, setFocus] = useState<'world' | 'pair' | 'target'>('world');
  const current = focus === 'world' ? m : focus === 'pair' ? pairHalf : targetHalf;
  return (
    <div className="odds-world">
      <h3>换回 52 张，请全世界帮忙呢？</h3>
      <p>
        第一位有 52 种选法，第二位有 51 种，直到最后只剩 1 种。乘起来就是 52!
        种牌序。一次命中照片的概率只有 {scientific(1 / space)}。
      </p>
      <label className="year-slider">
        假设 80 亿人各自每秒独立均匀洗一副，持续 {years.toLocaleString('en-US')} 年
        <input
          type="range"
          aria-label="假想连续洗牌年数"
          min={0}
          max={100}
          value={slider}
          onChange={(e) => {
            setSlider(Number(e.target.value));
            setFocus('world');
          }}
        />
      </label>
      <div className="lab-controls">
        <button
          className="chip"
          aria-pressed={focus === 'world' && slider === 100}
          onClick={() => {
            setSlider(100);
            setFocus('world');
          }}
        >
          拉到 138 亿年
        </button>
        <button className="chip" aria-pressed={focus === 'pair'} onClick={() => setFocus('pair')}>
          五成把握找到一对
        </button>
        <button
          className="chip"
          aria-pressed={focus === 'target'}
          onClick={() => setFocus('target')}
        >
          五成把握命中照片
        </button>
      </div>
      <p>
        {focus === 'world' ? '按上方时间，全世界共洗约' : '跳出时间轴，假设一共洗了约'}{' '}
        <strong>{scientific(current)} 次</strong>
        {focus !== 'world' && (
          <>
            ，照这个速度约需 <strong>{scientific(current / Number(yearlyAttempts))} 年</strong>
          </>
        )}
      </p>
      <div className="odds-two" aria-live="polite">
        <div>
          至少一次命中照片<b>{chance(targetProbability(space, current))}</b>
        </div>
        <div>
          至少出现一对相同牌序
          <b>{current === targetHalf ? '≈ 100%' : chance(pairProbability(space, current))}</b>
        </div>
      </div>
      <div className="shuffle-rule">
        <h3>同样想有一半的把握，要洗几次？</h3>
        <div className="scale-comparison" role="group" aria-label="五成概率所需次数的对数对比">
          <ScaleBar
            label="任意一对相同"
            amount={'约 ' + scientific(pairHalf) + ' 次'}
            value={Math.log10(pairHalf)}
            max={70}
          />
          <ScaleBar
            label="命中指定照片"
            amount={'约 ' + scientific(targetHalf) + ' 次'}
            value={Math.log10(targetHalf)}
            max={70}
            muted
          />
        </div>
        <p>
          条形长度按洗牌次数的对数绘制。找回指定照片需要的次数约为找任意一对的{' '}
          <strong>{scientific(targetHalf / pairHalf)} 倍</strong>。
        </p>
        <p>
          如果一直洗到命中指定照片才停，平均要洗 52!
          次。五成把握说的是有一半的实验能在这个次数内成功。
        </p>
      </div>
      <FullNumbers
        values={[
          { label: '时间轴上的洗牌总次数', value: attempts },
          { label: '全部牌序数 52!', value: PERMUTATIONS },
        ]}
      />
      <details className="math-note">
        <summary>为什么相差这么多？展开计算</summary>
        <p>
          设 N = 52!，M 是独立均匀洗牌次数。指定照片每次只有一个目标。用 1
          减去每次都没中的概率，得到 1 − (1 − 1/N)ᴹ。令它等于 50%，解得 M ≈ N × ln 2。
        </p>
        <p>
          任意一对相同的概率是 1 − (1 − 1/N)(1 − 2/N)…(1 − (M − 1)/N)。当 M 远小于 N 时，可用 1 −
          exp(−M(M − 1)/(2N)) 估算。五成机会大约需要 √(2N × ln 2) 次。接近 100% 仍有可能不重复。
        </p>
      </details>
      <button
        className="primary-action"
        onClick={() =>
          record(
            trial +
              (focus === 'world'
                ? ` 52 张牌，${years.toLocaleString('en-US')} 年共洗 ${exactInteger(attempts)} 次，命中照片约 ${chance(targetProbability(space, m))}，任意一对相同约 ${chance(pairProbability(space, m))}。`
                : ` 52 张牌，五成把握找到任意一对约需 ${scientific(pairHalf)} 次，命中照片约需 ${scientific(targetHalf)} 次。`),
          )
        }
      >
        记录概率发现
      </button>
    </div>
  );
}

const steps = ['洗一次', '找照片', '找一对', '全世界'];
export function OddsExperiment({
  original,
  record,
}: {
  original: number[];
  record: (note: string) => void;
}) {
  const [size, setSize] = useState(3);
  const [rows, setRows] = useState<number[][]>([]);
  const [step, go] = useState(0);
  const panel = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    panel.current?.closest('dialog')?.scrollTo(0, 0);
  }, [step, size]);
  const [stats, setStats] = useState<ReturnType<typeof simulateGroups>>();
  const photo = original.slice(0, size);
  const n = Number(factorial(size));
  const m = rows.length;
  const goal = size === 3 ? 4 : 14;
  const { matches, pair } = compareDraws(photo, rows);
  const fixed = targetProbability(n, m);
  const collision = pairProbability(n, m);
  const trial =
    size +
    ' 张牌，每组洗 ' +
    m +
    ' 次。' +
    (stats ? `1,000 组中，${stats.photos} 组命中照片，${stats.pairs} 组出现重复。` : '');
  function draw(times: number) {
    const rng = cryptoRandom();
    setRows([...rows, ...Array.from({ length: times }, () => fisherYates(photo, rng))]);
    setStats(undefined);
  }
  function restart(next: number) {
    setSize(next);
    setRows([]);
    go(0);
    setStats(undefined);
  }
  return (
    <div ref={panel} className="odds">
      <div className="odds-steps">
        {steps.map((title, i) => (
          <button
            key={title}
            disabled={i > step}
            aria-current={i === step ? 'step' : undefined}
            onClick={() => {
              if (i === step) return;
              if (i === 0) restart(size);
              else go(i);
            }}
          >
            0{i + 1}　{title}
          </button>
        ))}
      </div>
      {step === 3 ? (
        <World trial={trial} record={record} />
      ) : (
        <>
          <div className="lab-controls">
            <h3>
              {
                ['只洗一次，能还原照片吗？', '再给我几次机会呢？', '不看照片，两次结果能一样吗？'][
                  step
                ]
              }
            </h3>
            {[3, 5].map((k) => (
              <button
                key={k}
                className="chip"
                aria-pressed={size === k}
                onClick={() => {
                  if (k !== size) restart(k);
                }}
              >
                {k} 张
              </button>
            ))}
          </div>
          <p>
            {step === 0
              ? `从起点照片取前 ${size} 张。每次独立、均匀打乱，连顺序也要相同才算命中。换牌数会重新开始。`
              : step === 1
                ? '保留第一次的结果。每次都跟左边同一张照片比，命中一次就算成功。'
                : '保留刚才的全部结果，起点照片退出比较。找找看，有没有两次洗出了完全相同的牌序？'}
          </p>
          <div className="odds-felt">
            <div>
              <span>
                <Camera size={15} /> {step === 2 ? '最早重复的一对' : '起点照片'}
              </span>
              {step !== 2 ? (
                <Photo cards={photo} />
              ) : pair.length ? (
                <>
                  <Photo cards={rows[pair[0]]} />
                  <Photo cards={rows[pair[1]]} />
                </>
              ) : (
                <strong>暂时没有重复</strong>
              )}
            </div>
            {step === 0 ? (
              <div>
                <span>
                  <Shuffle size={15} /> 第一次洗牌
                </span>
                {m ? (
                  <Photo cards={rows[0]} />
                ) : (
                  <button className="primary-action" onClick={() => draw(1)}>
                    洗一次试试
                  </button>
                )}
              </div>
            ) : (
              <div className="odds-log">
                {rows.map((cards, i) => (
                  <div key={i} className={(step === 1 ? matches : pair).includes(i) ? 'hit' : ''}>
                    <small>#{i + 1}</small>
                    {cards.map((id) => (
                      <b key={id} className={Math.floor(id / 13) % 2 ? 'red' : ''}>
                        {cardLabel(id)}
                      </b>
                    ))}
                  </div>
                ))}
              </div>
            )}
          </div>
          <div role="status">
            {step === 0 ? (
              <p>
                共有{' '}
                <strong>
                  {Array.from({ length: size }, (_, i) => size - i).join(' × ')} = {n}
                </strong>{' '}
                种排法。单次命中率{' '}
                <strong>
                  1 / {n} ≈ {chance(1 / n)}
                </strong>
                。{m > 0 && (matches.length ? '这次命中了！' : '这次没洗回来。')}
              </p>
            ) : step === 1 ? (
              <p>
                已洗 {m} 次，命中 {matches.length} 次。理论上，至少命中一次的概率为{' '}
                <strong>{chance(fixed)}</strong>。先算每次都没中的概率，再用 1 减去它，即 1 − (
                {n - 1}/{n})<sup>{m}</sup>。
              </p>
            ) : (
              <p>
                {pair.length
                  ? `第 ${pair[0] + 1} 次和第 ${pair[1] + 1} 次相同！`
                  : '这组刚好没有重复。'}
                {m} 次结果能两两比较{' '}
                <strong>
                  {m} × {m - 1} ÷ 2 = {(m * (m - 1)) / 2} 对
                </strong>
                。
              </p>
            )}
          </div>
          {step === 2 && (
            <>
              <div className="odds-two">
                <div>
                  至少一次命中照片<b>{chance(fixed)}</b>
                  {stats && (
                    <small>
                      实测 {stats.photos} / {stats.groups} 组
                    </small>
                  )}
                </div>
                <div>
                  至少出现一对相同牌序<b>{chance(collision)}</b>
                  {stats && (
                    <small>
                      实测 {stats.pairs} / {stats.groups} 组
                    </small>
                  )}
                </div>
              </div>
              <details className="math-note">
                <summary>这跟生日悖论有什么关系？</summary>
                <p>
                  问全班有没有人和指定日期同一天生日，只需逐个与指定日期比。问班上任意两人是否同一天生日，每个新同学都能和之前所有人比。比较的对数增长得很快。
                </p>
                <p>
                  第一副随便洗。要保持互不重复，第二副需要避开第一副，第三副需要避开前两副……所以至少有一对相同的概率为
                  1 − (1 − 1/{n})(1 − 2/{n})…(1 − {m - 1}/{n})。若次数超过牌序总数，就必然重复。
                </p>
              </details>
              <p>
                这就是生日悖论里的比较方法。每组重新洗 {m}{' '}
                次，同时检查这两个条件。同一组可以两项都中。试试做 1,000
                组，看看实测频率和理论概率有多近。
              </p>
            </>
          )}
          <div className="lab-controls">
            {step === 0 && m > 0 && (
              <button className="primary-action" onClick={() => go(1)}>
                再多洗几次呢？ <ArrowRight size={16} />
              </button>
            )}
            {step === 1 && m < goal && (
              <>
                <button className="minor" onClick={() => draw(1)}>
                  再洗一次
                </button>
                <button className="primary-action" onClick={() => draw(goal - m)}>
                  洗到第 {goal} 次
                </button>
              </>
            )}
            {step === 1 && m === goal && (
              <button className="primary-action" onClick={() => go(2)}>
                如果只要任意两次相同呢？
              </button>
            )}
            {step === 2 && (
              <button
                className={stats ? 'minor' : 'primary-action'}
                onClick={() => setStats(simulateGroups(photo, m, cryptoRandom()))}
              >
                {stats ? '重跑' : '模拟'} 1,000 组
              </button>
            )}
            {step === 2 && stats && (
              <button className="primary-action" onClick={() => go(3)}>
                换回 52 张牌 <ArrowRight size={16} />
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
}
