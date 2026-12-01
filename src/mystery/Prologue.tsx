import { ArrowRight, Fingerprint } from 'lucide-react';

export type Opening = 'cover' | 'briefing';

export function Prologue({
  page,
  saved,
  read,
  enter,
}: {
  page: Opening;
  saved: boolean;
  read: () => void;
  enter: () => void;
}) {
  const cover = page === 'cover';
  return (
    <section className="prologue" key={page} aria-labelledby="opening-title">
      <div className="case-prop" aria-hidden="true">
        <div className="prop-card card-back">♣</div>
        <div className="prop-card card-front">♦</div>
        <div className="prop-envelope">
          <div className="prop-flap" />
          <i>
            <Fingerprint />
          </i>
        </div>
      </div>
      <div className="opening-copy">
        <small>{cover ? 'CASE 052' : '序章　／　演示开始前'}</small>
        <h1 id="opening-title">{cover ? '未拆封的预言' : '最后一排的观众'}</h1>
        {cover ? (
          <p>机器还没发牌，林先生已经写下了最后一张。</p>
        ) : (
          <>
            <p>你今天的任务很简单：陪同调查助理 R-52，给一台自动发牌机的公开演示做见证。</p>
            <p>
              电源还没接通。最后一排，一名紫发青年起身，走到黄线前。他手里捏着一封信，封蜡已经干了。
            </p>
          </>
        )}
        <div className="opening-actions">
          <button onClick={cover && !saved ? read : enter}>
            {cover ? (saved ? '继续调查' : '翻开案卷') : saved ? '回到调查进度' : '走近牌桌'}{' '}
            <ArrowRight size={18} />
          </button>
          {cover && saved && (
            <button className="opening-secondary" onClick={read}>
              重读序章
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
