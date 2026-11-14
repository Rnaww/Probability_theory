import { accumulator, simulateTrajectory, summarize } from '../analysis/shuffleStatistics';
import { cryptoRandom } from '../algorithms/randomGenerator';
self.onmessage = (event: MessageEvent<{ count: number }>) => {
  const count = event.data.count;
  if (!Number.isInteger(count) || count < 100 || count > 50000) {
    self.postMessage({ type: 'error', message: '实验次数必须介于 100 与 50,000 之间。' });
    return;
  }
  try {
    const rng = cryptoRandom();
    const gsr = Array.from({ length: 13 }, accumulator),
      baseline = accumulator();
    for (let i = 0; i < count; i++) {
      simulateTrajectory(gsr, baseline, rng);
      if ((i + 1) % 100 === 0) self.postMessage({ type: 'progress', value: (i + 1) / count });
    }
    self.postMessage({
      type: 'complete',
      result: {
        simulationCount: count,
        completedAt: new Date().toISOString(),
        gsr: gsr.map(summarize),
        baseline: summarize(baseline),
      },
    });
  } catch {
    self.postMessage({ type: 'error', message: '本轮统计未能完成，请重新运行。' });
  }
};
