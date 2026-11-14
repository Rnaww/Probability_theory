import { it, expect } from 'vitest';
import { initialState, restore } from '../src/state/store';
import { explain, respond } from '../src/assistant/ruleEngine';
import { reportText } from '../src/analysis/report';
import { perfectOutShuffle } from '../src/algorithms/perfectOutShuffle';
it('restores valid progress and recovers corrupt local storage', () => {
  const state = initialState();
  state.introSeen = true;
  state.seed.bits = 226;
  expect(restore(JSON.stringify(state))).toEqual(state);
  expect(restore('{broken')).toEqual(initialState());
  state.riffle.deck[0] = 99;
  expect(restore(JSON.stringify(state))).toEqual(initialState());
  expect(restore('{"version":100}')).toEqual(initialState());
});
it('assistant reads live state, does not invent batch data, and handles unknown questions', () => {
  const s = initialState();
  expect(explain(s, 'case001').text).toContain('尚未完成批量实验');
  s.riffle.count = 3;
  expect(respond('为什么我洗了三次还是有规律？', s, 'case001').text).toContain('3 次');
  s.seed.bits = 226;
  expect(explain(s, 'case003').text).toContain('可达性和均匀性仍需另行检查');
  expect(respond('火星的天气', s).text).toContain('没有找到');
  expect(respond('七次就完全随机了吗？', s, 'case001').text).toContain('不是');
});
it('recognizes actual restoration and builds a report from snapshots rather than subsequent experiments', () => {
  const s = initialState();
  for (let k = 0; k < 8; k++) {
    s.perfect.deck = perfectOutShuffle(s.perfect.deck);
    s.perfect.history.push(s.perfect.deck);
  }
  s.perfect.count = 8;
  expect(explain(s, 'case002').text).toContain('已恢复');
  s.evidence.case002 = { capturedAt: '2026-11-14T12:00:00Z', data: structuredClone(s.perfect) };
  s.perfect.count = 9;
  const text = reportText(s);
  expect(text).toContain('累计操作：8 次');
  expect(text).not.toContain('累计操作：9 次');
  expect(text).not.toContain('案件一：');
});
