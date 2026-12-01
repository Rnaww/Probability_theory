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
        <h1 id="opening-title">{cover ? '未拆封的预言' : '他没碰过这副牌'}</h1>
        {cover ? (
          <p>他没碰过牌，却提前写对了机器发出的全部 52 张牌。</p>
        ) : (
          <p>
            自动发牌机的公开演示开始前，你和小禾就在牌桌旁。整副牌都由工作人员装入机器，林先生一直站在黄线外。
          </p>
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
