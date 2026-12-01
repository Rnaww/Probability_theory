import type { Session } from './session';

export const samplePositions = [0, 25, 51];
export const checkedLetter = '今天的出牌对照';
export const oldPrintout = '上周的出牌清单';
export const bootLogs = '两场演示的启动记录';

export function caseProgress(s: Session) {
  return {
    compared: s.entries.some(
      (entry) => entry.label === '已收录' && entry.question === checkedLetter,
    ),
    printout: s.entries.some((entry) => entry.label === '已收录' && entry.question === oldPrintout),
    advanced: s.entries.some((entry) => entry.operation === 'advance'),
    restarted: s.entries.some((entry) => entry.operation === 'restart'),
    logs: s.entries.some((entry) => entry.label === '已收录' && entry.question === bootLogs),
  };
}

export const archivedFiles = [
  { id: 'staff', title: '今天 · 工作人员签到簿', description: '记录今天谁负责装牌。' },
  { id: 'printout', title: '上周 · 发牌机打印件', description: '逐条记录上一场实际发出的牌。' },
  { id: 'ticket', title: '上周 · 观众入场券', description: '印着演示时间和座位号。' },
] as const;

export const tasks = {
  compare: {
    number: '01',
    title: '核对密封信',
    goal: '把信和今天的出牌记录并排。核对第 1、26、52 张，再提交结果。',
  },
  records: {
    number: '02',
    title: '找出预测的来源',
    goal: '林先生留下了上一场演示的资料。找到能复原上周出牌顺序的那一份，与信对照。',
  },
  machine: {
    number: '03',
    title: '查明机器何时重复',
    goal: '分别让机器接着发第二轮、关机重开再发第一轮。比较结果，再查两场的启动记录。',
  },
  conclusion: {
    number: '04',
    title: '用证据重建经过',
    goal: '选出能解释林先生怎么写信的证据，再解释机器为什么发出了同一副牌。',
  },
};
