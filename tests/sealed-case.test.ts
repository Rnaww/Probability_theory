import { it, expect } from 'vitest';
import { operate, firstDeal, matches } from '../src/mystery/machine';
import { fresh, ask, hint } from '../src/mystery/session';
import { assess } from '../src/mystery/host';
it('reboots both inputs while continuous rounds advance the generator', () => {
  const a = firstDeal(),
    b = operate('advance', a);
  expect(b.cursor).not.toBe(a.cursor);
  expect(matches(b.deck)).toBeLessThan(52);
  expect(operate('restart', b)).toEqual(a);
  expect(matches(operate('input', b).deck)).toBe(50);
  expect(matches(operate('program', b).deck)).toBeLessThan(52);
  expect(operate('restore', b)).toEqual(a);
});
it('separates ambiguous questions, negative questions, hints and partial deductions', () => {
  expect(ask(fresh(), '他以前看过牌吗？').entries[0].choices?.length).toBe(2);
  expect(ask(fresh(), '他没有碰过牌吗？').entries[0].text).toContain('没有接触');
  expect(ask(fresh(), '他抄了上次的记录').entries[0].label).toBe('部分正确');
  expect(ask(fresh(), '申请完整重启').entries[0].label).toBe('实验记录');
  expect(hint(fresh()).entries[0].fact).toBeUndefined();
  expect(assess('伪随机种子').complete).toBe(false);
  expect(assess('以前的记录预测了今天。相同牌序和相同初值让过程重复。').complete).toBe(true);
});
