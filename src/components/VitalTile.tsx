/**
 * VitalTile: big value, unit, 14-day sparkline, delta vs personal baseline and
 * a status chip (icon + word + colour).
 */
import { content } from '../content';
import type { CheckIn, MetricKey } from '../content/types';
import type { IndicatorResult } from '../engine';
import { Sparkline } from './Sparkline';
import { StatusChip } from './StatusChip';

export interface VitalTileProps {
  indicator: IndicatorResult;
  history: readonly CheckIn[];
  onSelect: (metric: MetricKey) => void;
}

function last14(history: readonly CheckIn[], metric: MetricKey): number[] {
  const out: number[] = [];
  for (let i = history.length - 1; i >= 0 && out.length < 14; i -= 1) {
    const v = history[i]?.values[metric];
    if (v !== undefined && Number.isFinite(v)) out.push(v);
  }
  return out.reverse();
}

export function VitalTile({ indicator, history, onSelect }: VitalTileProps) {
  const t = content.thresholds[indicator.metric];
  const series = last14(history, indicator.metric);
  const baseline = indicator.baseline;
  const delta =
    indicator.value !== null && baseline ? indicator.value - baseline.mean : null;

  return (
    <button
      type="button"
      className="vital-tile"
      data-status={indicator.value === null ? undefined : indicator.status}
      data-measured={indicator.value !== null}
      onClick={() => onSelect(indicator.metric)}
      aria-label={`${t.label}: ${
        indicator.value === null
          ? 'not measured today'
          : `${indicator.value.toFixed(t.precision)} ${t.unit}, ${['normal', 'watch', 'act'][indicator.status]}`
      }`}
    >
      <span className="vital-tile__label">{t.label}</span>
      <span className="vital-tile__chip">
        {indicator.value === null ? (
          <span className="status-chip status-chip--none">NOT MEASURED</span>
        ) : (
          <StatusChip status={indicator.status} />
        )}
      </span>
      <span className="vital-tile__value num">
        {indicator.value === null ? '—' : indicator.value.toFixed(t.precision)}
        <span className="vital-tile__unit">{indicator.value === null ? '' : t.unit}</span>
      </span>
      <span className="vital-tile__delta">
        {indicator.value === null
          ? 'not measured today'
          : delta === null
            ? 'no baseline yet'
            : `vs your mean ${delta >= 0 ? '+' : ''}${delta.toFixed(t.precision)}`}
      </span>
      {indicator.value === null ? null : (
        <Sparkline values={series} normal={t.normal} label={t.label} />
      )}
    </button>
  );
}
