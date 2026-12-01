import { Check } from 'lucide-react';
import { cardLabel } from '../components/cardData';
import { matches, prediction } from './machine';
import { samplePositions } from './evidence';

export function CardComparison({
  deck,
  source,
  checked = [],
  onCheck,
  onComplete,
  submitLabel = '提交核对结果',
}: {
  deck: number[];
  source: string;
  checked?: number[];
  onCheck?: (position: number) => void;
  onComplete?: () => void;
  submitLabel?: string;
}) {
  const remaining = samplePositions.filter((position) => !checked.includes(position));
  const count = matches(deck);
  return (
    <>
      <h2 id="evidence-title">五十二张牌对照</h2>
      <div className="comparison-summary">
        <p>
          {onCheck
            ? '对照第 1、26、52 张牌，点亮三个标出的位置。'
            : '每格显示出牌次序和两张牌。标出的位置是两份记录出现差异的地方。'}
        </p>
        {!onCheck && <strong>{count} / 52 个位置相同</strong>}
      </div>
      <div className="comparison-legend">
        <span>左　信里写的牌</span>
        <span>右　{source}</span>
      </div>
      <ol className="vn-cards" aria-label="52 个出牌位置">
        {deck.map((actual, position) => {
          const expected = prediction[position];
          const selected = checked.includes(position);
          const target = Boolean(onCheck && samplePositions.includes(position));
          const label = `第 ${position + 1} 张，信里 ${cardLabel(expected)}，${source} ${cardLabel(actual)}`;
          const pair = (
            <>
              <small>
                {String(position + 1).padStart(2, '0')}
                {selected && <Check size={14} />}
              </small>
              <span className="card-pair">
                {[expected, actual].map((id, index) => (
                  <b
                    key={index}
                    className={(id >= 13 && id < 26) || id >= 39 ? 'red-card' : undefined}
                  >
                    {cardLabel(id)}
                  </b>
                ))}
              </span>
            </>
          );
          return (
            <li key={position} className={expected !== actual ? 'card-mismatch' : undefined}>
              {target ? (
                <button
                  aria-label={label + (selected ? '，已核对' : '')}
                  onClick={() => onCheck?.(position)}
                  disabled={selected}
                >
                  {pair}
                </button>
              ) : (
                <div aria-label={label}>{pair}</div>
              )}
            </li>
          );
        })}
      </ol>
      {onComplete && (
        <footer className="comparison-footer">
          {onCheck && (
            <span role="status">
              已核对 {samplePositions.length - remaining.length} / {samplePositions.length} 处
            </span>
          )}
          <button onClick={onComplete} disabled={Boolean(onCheck && remaining.length)}>
            {submitLabel}
          </button>
        </footer>
      )}
    </>
  );
}
