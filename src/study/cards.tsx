import { type CSSProperties } from 'react';
import { cardLabel, ranks, suits } from '../components/cardData';

export const sequenceColor = (group: number) => `hsl(${(170 + group * 137.508) % 360} 62% 58%)`;

const isRed = (id: number) => Math.floor(id / 13) % 2 === 1;

export function Face({
  id,
  back = false,
  number = false,
}: {
  id: number;
  back?: boolean;
  number?: boolean;
}) {
  if (back)
    return (
      <span className="paper-card card-pattern" aria-hidden="true">
        <i>✦</i>
      </span>
    );
  const suit = suits[Math.floor(id / 13)];
  return (
    <span className={`paper-card${isRed(id) ? ' suit-red' : ''}`} aria-hidden="true">
      <span className="paper-rank">
        {ranks[id % 13]}
        <small>{suit}</small>
      </span>
      <span className="paper-suit">{suit}</span>
      {number && <small className="paper-number">{id + 1}</small>}
    </span>
  );
}

export function CardFan({ deck, faceUp }: { deck: number[]; faceUp: boolean }) {
  return (
    <div
      className="study-card-fan"
      aria-label={
        faceUp
          ? '研究牌组前七张：' + deck.slice(0, 7).map(cardLabel).join('、')
          : '一副背面朝上的牌'
      }
      role="img"
    >
      {deck.slice(0, 7).map((id, index) => (
        <div
          key={id}
          style={{ '--offset': index - 3, '--lift': (index - 3) ** 2 } as CSSProperties}
        >
          <Face id={id} back={!faceUp} />
        </div>
      ))}
    </div>
  );
}

export function DeckStrip({
  deck,
  selected,
  groups,
  onSelect,
}: {
  deck: number[];
  selected?: number;
  groups?: number[];
  onSelect?: (id: number) => void;
}) {
  return (
    <div className="study-deck" aria-label={`完整牌序，共 ${deck.length} 张`}>
      {deck.map((id, index) => {
        const group = groups?.[id];
        const style =
          group === undefined
            ? undefined
            : ({ '--sequence': sequenceColor(group) } as CSSProperties);
        const content = (
          <>
            <Face id={id} number />
            <span className="card-position">{index + 1}</span>
          </>
        );
        const label = `第 ${index + 1} 位，${cardLabel(id)}，原始编号 ${id + 1}${group === undefined ? '' : `，顺序链 ${group + 1}`}`;
        return onSelect ? (
          <button
            key={id}
            style={style}
            aria-label={label}
            aria-pressed={selected === id}
            onClick={() => onSelect(id)}
          >
            {content}
          </button>
        ) : (
          <div key={id} style={style} aria-label={label}>
            {content}
          </div>
        );
      })}
    </div>
  );
}
