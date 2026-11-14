import knowledge from './knowledge.json';
import type { AppState, CaseId } from '../state/types';
import { analyzeDeck, orderedDeck, sameDeck } from '../analysis/sequenceAnalysis';
import { capacity } from '../analysis/permutationAnalysis';
export interface Answer {
  text: string;
  formula?: string | null;
  followUps: string[];
}
export function nextStep(state: AppState, caseId?: CaseId): string {
  if (caseId === 'case001' && !state.riffle.batch)
    return '运行一轮批量实验，对比 0～12 次 GSR 和 Fisher–Yates 基准。';
  if (caseId === 'case002' && state.perfect.count < 8)
    return '继续完美外洗到第八次，检查完整牌序是否复原。';
  if (caseId === 'case003' && state.seed.verifiedSeed === null)
    return '先生成牌序，再用相同种子重放，验证结果能否复现。';
  const missing = (['case001', 'case002', 'case003'] as const).find((id) => !state.evidence[id]);
  return missing
    ? `检查 CASE ${missing.slice(-3)}，满足条件后点击「收录证据」，把发现加入报告。`
    : '三份证据均已收录，可以前往最终裁决生成调查报告。';
}
export function explain(state: AppState, caseId?: CaseId): Answer {
  const followUps = ['下一步做什么？', '七次就完全随机了吗？'];
  if (caseId === 'case001') {
    const { count, deck, batch } = state.riffle,
      m = analyzeDeck(deck);
    return {
      text: `你当前完成了 ${count} 次 GSR 洗牌，检测到 ${m.risingSequences} 条顺序链，原始相邻牌对保留率为 ${(m.adjacencyRetention * 100).toFixed(1)}%。${batch ? `已完成 ${batch.simulationCount.toLocaleString()} 条独立轨迹；相同次数下的平均链数为 ${batch.gsr[count].meanRising.toFixed(2)}，均匀基准为 ${batch.baseline.meanRising.toFixed(2)}。` : '尚未完成批量实验，不能把当前单副牌的结果当作总体分布。'} ${count < 7 ? '牌序改变后仍可能保留大量原有结构。' : '接近基准的个别指标不等于证明整个分布严格均匀。'}`,
      followUps,
    };
  }
  if (caseId === 'case002') {
    const { count, deck, selected } = state.perfect,
      restored = sameDeck(deck, orderedDeck());
    return {
      text: `当前完成 ${count} 次完美外洗，所选原始编号 ${selected + 1} 的牌位于第 ${deck.indexOf(selected) + 1} 位。${count > 0 && restored ? '调查发现：完整牌序已恢复到起点。规则始终确定，完整牌序每八次循环一次。' : '这是确定性置换。观察两叠牌的交错过程，再继续到第八次检查复原。'}`,
      followUps: ['为什么八次会复原？', '下一步做什么？'],
    };
  }
  if (caseId === 'case003') {
    const { bits, lastSeed, verifiedSeed } = state.seed,
      c = capacity(bits);
    return {
      text: `当前选择 ${bits} bit，容量为 2^${bits}。${c.sufficient ? '数量上足以容纳 52! 种排列，但可达性和均匀性仍需另行检查。' : '有效初始状态数量小于 52!，若完整输出只由这些状态决定，就无法覆盖所有排列。'} ${lastSeed === null ? '尚未运行种子实验。' : `最近运行的种子为 ${lastSeed}。`}${verifiedSeed !== null ? `已验证种子 ${verifiedSeed} 的重复运行结果相同。` : ''}`,
      followUps: ['相同种子为什么得到相同牌序？', '下一步做什么？'],
    };
  }
  return {
    text: '我是 R-52，你的本地调查助理。三个案件分别研究混合、周期与状态空间。我会读取当前实验数据，帮助你区分观察到的现象和能够支持的结论。',
    followUps: ['52! 是什么？', '下一步做什么？'],
  };
}
export function respond(question: string, state: AppState, caseId?: CaseId): Answer {
  const q = question.trim().toLowerCase();
  if (/下一步|怎么操作|如何操作|做什么|推荐/.test(q))
    return { text: nextStep(state, caseId), followUps: ['当前实验说明什么？'] };
  if (/当前|结果|现在|我洗|三次|规律|我的|数据|统计/.test(q)) return explain(state, caseId);
  const matches = knowledge
    .map((k) => ({
      k,
      score: k.keywords.reduce((s, w) => s + (q.includes(w.toLowerCase()) ? w.length : 0), 0),
    }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score);
  if (matches.length) {
    const k = matches[0].k;
    return { text: k.explanation, formula: k.formula, followUps: k.followUps };
  }
  return {
    text: '目前知识库中没有找到对应问题。你可以尝试询问当前案件相关的数学原理或实验结果。',
    followUps: ['当前实验说明什么？', '52! 是什么？', '下一步做什么？'],
  };
}
