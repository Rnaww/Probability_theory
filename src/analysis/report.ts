import type { AppState } from '../state/types';
import { analyzeDeck } from './sequenceAnalysis';
import { capacity, PERMUTATIONS, scientific } from './permutationAnalysis';
export function reportText(state: AppState): string {
  const { case001: a, case002: b, case003: c } = state.evidence;
  const lines = [
    '随机性调查局 / RANDOMNESS INVESTIGATION BUREAU',
    'CASE 052：谁在操纵这副牌？',
    '说明：虚构调查背景；以下为本机收录的真实实验数据。',
    '',
  ];
  if (a) {
    const d = a.data,
      m = analyzeDeck(d.deck);
    lines.push(
      '案件一：普通交错洗牌',
      `证据收录时间：${a.capturedAt}`,
      `当前 GSR 洗牌次数：${d.count}`,
      `当前顺序链：${m.risingSequences}；当前原始相邻牌对保留率：${(m.adjacencyRetention * 100).toFixed(2)}%`,
    );
    if (d.batch) {
      lines.push(
        `独立轨迹数：${d.batch.simulationCount}；统计完成时间：${d.batch.completedAt}`,
        '次数 | 平均顺序链 | 平均相邻保留率',
      );
      d.batch.gsr.forEach((s, k) =>
        lines.push(`${k} | ${s.meanRising.toFixed(4)} | ${(s.meanAdjacency * 100).toFixed(4)}%`),
      );
      lines.push(
        `Fisher–Yates 基准 | ${d.batch.baseline.meanRising.toFixed(4)} | ${(d.batch.baseline.meanAdjacency * 100).toFixed(4)}%`,
      );
    }
    lines.push(
      `收录牌序（原始编号 1～52）：${d.deck.map((x) => x + 1).join(', ')}`,
      '结论：交错洗牌次数增加会改变混合程度。有限统计指标不能证明严格均匀；七次结论仅适用于相应的 GSR 模型。',
      '',
    );
  }
  if (b) {
    lines.push(
      '案件二：完美外洗牌',
      `证据收录时间：${b.capturedAt}`,
      `累计操作：${b.data.count} 次`,
    );
    b.data.history.forEach((deck, k) =>
      lines.push(`${k} 次：${deck.map((x) => x + 1).join(', ')}`),
    );
    lines.push(
      '结论：52 张牌的完美外洗是确定性置换，完整牌序每八次复原。变化不等于随机性增加。',
      '',
    );
  }
  if (c) {
    const d = c.data,
      cap = capacity(d.bits);
    lines.push(
      '案件三：计算机随机数',
      `证据收录时间：${c.capturedAt}`,
      `查看过的 bit：${d.visited.join(', ')}`,
      `收录时选择：${d.bits} bit；状态数：${cap.states}`,
      `52! = ${PERMUTATIONS} ≈ ${scientific(PERMUTATIONS)}`,
      `当前容量${cap.sufficient ? '足够' : '不足'}；最低门槛：226 bit`,
      `已验证重复运行一致的种子：${d.verifiedSeed}（Mulberry32 + Fisher–Yates）`,
      `最近运行的种子：${d.lastSeed}`,
      `最近生成牌序：${d.deck.map((x) => x + 1).join(', ')}`,
      '结论：若输出仅由有限初始状态决定，较小状态空间无法覆盖所有排列；容量足够也不自动保证可达或均匀。',
      '',
    );
  }
  lines.push(
    'R-52 最终分析',
    '本调查分别考察随机交错的混合、确定置换的周期和有限状态空间的容量。随机性需要结合机制与分布判断，不以外观或单一分数裁定。',
    '参考：Bayer & Diaconis (1992), Trailing the Dovetail Shuffle to Its Lair.',
  );
  return lines.join('\n');
}
