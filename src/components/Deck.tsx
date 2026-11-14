import { motion, useReducedMotion } from 'framer-motion';
import { analyzeDeck } from '../analysis/sequenceAnalysis';
import { suits, ranks, cardLabel } from './cardData';
export { cardLabel } from './cardData';
export const chainColor = (group: number) => `hsl(${(group * 137.508 + 163) % 360} 61% 61%)`;
export function Deck({
  deck,
  rainbow = false,
  selected,
  onSelect,
  animate = true,
  cut,
}: {
  deck: number[];
  rainbow?: boolean;
  selected?: number;
  onSelect?: (id: number) => void;
  animate?: boolean;
  cut?: number;
}) {
  const { groups } = analyzeDeck(deck),
    reduced = useReducedMotion();
  return (
    <div className={`deck ${rainbow ? 'rainbow' : ''}`} aria-label="当前完整牌序，共 52 张">
      {deck.map((id, index) => (
        <motion.button
          layout={animate && !reduced}
          transition={{ type: 'spring', stiffness: 100, damping: 19 }}
          key={id}
          type="button"
          className={`playing-card ${Math.floor(id / 13) % 2 ? 'red' : ''} ${selected === id ? 'selected' : ''} ${cut !== undefined ? (index < cut ? 'packet-left' : 'packet-right') : ''}`}
          onClick={() => onSelect?.(id)}
          disabled={!onSelect}
          aria-label={`第 ${index + 1} 位，${cardLabel(id)}，原始编号 ${id + 1}${rainbow ? `，顺序链 ${groups[id] + 1}` : ''}`}
          style={
            rainbow
              ? ({ '--chain-color': chainColor(groups[id]) } as React.CSSProperties)
              : undefined
          }
        >
          <span className="card-rank">
            {ranks[id % 13]}
            <small>{suits[Math.floor(id / 13)]}</small>
          </span>
          <span className="card-suit">{suits[Math.floor(id / 13)]}</span>
          <span className="card-id">{String(id + 1).padStart(2, '0')}</span>
          {rainbow && <i title={`顺序链 ${groups[id] + 1}`}>{groups[id] + 1}</i>}
        </motion.button>
      ))}
    </div>
  );
}
