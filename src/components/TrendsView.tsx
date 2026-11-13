/**
 * TrendsView: every core indicator as a chart with a normal band, a trend
 * arrow and a trend sentence.
 */
import { content } from '../content';
import { CORE_METRICS } from '../content/types';
import type { DayEvaluation } from '../engine';
import { useAppStore } from '../store/store';
import { HudPanel } from './HudPanel';
import { TrendChart } from './TrendChart';

export function TrendsView({ evaluation }: { evaluation: DayEvaluation }) {
  const history = useAppStore((s) => s.history);
  return (
    <div className="bottom-row">
      {CORE_METRICS.map((metric) => {
        const indicator = evaluation.indicators.find((i) => i.metric === metric);
        if (!indicator) return null;
        return (
          <HudPanel
            key={metric}
            title={content.thresholds[metric].label}
            status={indicator.status}
            statusContext={content.thresholds[metric].label}
            headingLevel={2}
          >
            <TrendChart metric={metric} history={history} trend={indicator.trend} days={30} />
          </HudPanel>
        );
      })}
    </div>
  );
}
