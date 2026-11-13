/**
 * VitalChip: the compact secondary-vitals row (SpO2, temperature, glucose,
 * exercise). Each chip shows the value or a NO DATA state with a Measure
 * button. A chip never shows a fake "normal".
 */
import { content } from '../content';
import type { MetricKey } from '../content/types';
import type { IndicatorResult } from '../engine';
import { StatusChip } from './StatusChip';
import { chipKey } from './statusMeta';
import { DashedCircleIcon } from './icons';

export interface VitalChipProps {
  indicator: IndicatorResult;
  onOpen: (metric: MetricKey) => void;
  onMeasure: (metric: MetricKey) => void;
}

export function VitalChip({ indicator, onOpen, onMeasure }: VitalChipProps) {
  const t = content.thresholds[indicator.metric];
  const key = chipKey(indicator.measured, indicator.status);

  if (!indicator.measured) {
    // A whole chip that is itself the action, so there is no nested button.
    // Kept compact: the icon carries the NO DATA state, the label is visible
    // text, and "Measure" is the action word.
    return (
      <button
        type="button"
        className="vital-chip vital-chip--muted"
        data-status="none"
        onClick={() => onMeasure(indicator.metric)}
        aria-label={`${t.label}: no data. Measure now.`}
      >
        <DashedCircleIcon size={12} />
        <span className="vital-chip__name">{t.shortLabel}</span>
        <span className="vital-chip__measure">Measure</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      className="vital-chip"
      data-status={key}
      onClick={() => onOpen(indicator.metric)}
      aria-label={`${t.label}: ${indicator.value!.toFixed(t.precision)} ${t.unit}, ${['normal', 'watch', 'act'][indicator.status]}. Show details.`}
    >
      <span className="vital-chip__name">{t.shortLabel}</span>
      <span className="vital-chip__value">
        {indicator.value!.toFixed(t.precision)} {t.unit}
      </span>
      <StatusChip status={key} />
    </button>
  );
}

export interface VitalChipRowProps {
  indicators: readonly IndicatorResult[];
  onOpen: (metric: MetricKey) => void;
  onMeasure: (metric: MetricKey) => void;
  label: string;
}

export function VitalChipRow({ indicators, onOpen, onMeasure, label }: VitalChipRowProps) {
  return (
    <div className="vital-chips" role="group" aria-label={label}>
      {indicators.map((indicator) => (
        <VitalChip
          key={indicator.metric}
          indicator={indicator}
          onOpen={onOpen}
          onMeasure={onMeasure}
        />
      ))}
    </div>
  );
}
