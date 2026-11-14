import { useEffect, useRef } from 'react';
import * as echarts from 'echarts/core';
import { LineChart, BarChart } from 'echarts/charts';
import { GridComponent, TooltipComponent, LegendComponent } from 'echarts/components';
import { CanvasRenderer } from 'echarts/renderers';
import type { EChartsCoreOption } from 'echarts/core';
echarts.use([
  LineChart,
  BarChart,
  GridComponent,
  TooltipComponent,
  LegendComponent,
  CanvasRenderer,
]);
export function ChartPanel({ option, label }: { option: EChartsCoreOption; label: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!ref.current) return;
    const chart = echarts.init(ref.current, undefined, { renderer: 'canvas' });
    chart.setOption({
      ...option,
      backgroundColor: 'transparent',
      textStyle: { fontFamily: 'system-ui', color: '#9aabb5' },
      animation: !window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    });
    const observer = new ResizeObserver(() => chart.resize());
    observer.observe(ref.current);
    return () => {
      observer.disconnect();
      chart.dispose();
    };
  }, [option]);
  return <div ref={ref} className="chart" role="img" aria-label={label} />;
}
export const chartAxis = {
  axisLine: { lineStyle: { color: '#33414a' } },
  axisTick: { show: false },
  axisLabel: { color: '#91a3af' },
  splitLine: { lineStyle: { color: '#1c2a33' } },
};
