/**
 * KpiCard: one idea per card. Icon tile, label, status chip, big number, one
 * plain-words line against the person's usual, and a 14-day mini bar strip.
 *
 * NO DATA state: dashed outline, "Not measured today", a Measure button.
 * A missing reading never shows green.
 *
 * The card and its region always agree, because both come from the same
 * engine output.
 */
import { content } from '../content';
import type { CheckIn, MetricKey } from '../content/types';
import type { IndicatorResult } from '../engine';
import { classifyMetric } from '../engine';
import { StatusChip } from './StatusChip';
import { chipKey } from './statusMeta';
import {
  ActionsIcon,
  BodyIcon,
  CheckCircleIcon,
  GridIcon,
  HeartIcon,
  OctagonIcon,
  TriangleIcon,
  TrendIcon,
} from './icons';
import type { ReactElement, SVGProps } from 'react';

type IconComponent = (
  props: SVGProps<SVGSVGElement> & { size?: number },
) => ReactElement | null;

/** An icon per KPI metric. Original glyphs only. */
const METRIC_ICONS: Partial<Record<MetricKey, IconComponent>> = {
  hr: HeartIcon,
  sys: TrendIcon,
  sleep: BodyIcon,
  mood: CheckCircleIcon,
  ex: ActionsIcon,
  glu: GridIcon,
  temp: TriangleIcon,
  spo2: OctagonIcon,
};

export interface KpiCardProps {
  indicator: IndicatorResult;
  history: readonly CheckIn[];
  onOpen: (metric: MetricKey) => void;
  onMeasure: (metric: MetricKey) => void;
  /** Bars animate in after the scan. */
  drawIn: boolean;
}

/** Last 14 records for a metric, with each day's own status. */
function last14(history: readonly CheckIn[], metric: MetricKey) {
  const rows = history.slice(-14);
  return rows.map((record) => {
    const value = record.values[metric];
    if (value === undefined || !Number.isFinite(value)) {
      return { day: record.day, value: null, status: null as null | 0 | 1 | 2 };
    }
    return { day: record.day, value, status: classifyMetric(metric, value) };
  });
}

/**
 * Short card labels. "HR" and "BP" are the abbreviations crew members already
 * use; the full names appear in the accessible label and the detail drawer, so
 * nothing is lost for a screen reader. Short labels guarantee the card never
 * wraps or truncates at any breakpoint.
 */
const SHORT_LABELS: Partial<Record<MetricKey, string>> = {
  hr: 'HR',
  sys: 'BP',
  sleep: 'Sleep',
  mood: 'Mood',
  ex: 'Exercise',
  glu: 'Glucose',
  temp: 'Temp',
  spo2: 'SpO2',
};

/** Expanded names for the visible sub-label under HR/BP. */
const EXPANSIONS: Partial<Record<MetricKey, string>> = {
  hr: 'Heart rate',
  sys: 'Blood pressure',
};


/** Plain-words comparison against the person's own usual. */
function versusUsual(indicator: IndicatorResult): string {
  const t = content.thresholds[indicator.metric];
  if (indicator.value === null) return 'Not measured today';
  const baseline = indicator.baseline;
  if (!baseline || baseline.n === 0) {
    return indicator.status === 0 ? 'Normal for you' : indicator.reason;
  }
  const delta = indicator.value - baseline.mean;
  if (Math.abs(delta) < (t.precision === 0 ? 2 : 0.25)) return 'About your usual';
  const word = t.precision === 0 ? Math.round(Math.abs(delta)).toString() : Math.abs(delta).toFixed(1);
  // Short enough to fit one line in a narrow card.
  return `${delta > 0 ? '+' : '\u2212'}${word} vs usual`;
}

export function KpiCard({ indicator, history, onOpen, onMeasure, drawIn }: KpiCardProps) {
  const t = content.thresholds[indicator.metric];
  const measured = indicator.measured;
  const key = chipKey(measured, indicator.status);
  const Icon = METRIC_ICONS[indicator.metric] ?? GridIcon;
  const series = last14(history, indicator.metric);
  const max = Math.max(1, ...series.map((s) => (s.value === null ? 0 : s.value)));

  return (
    <button
      type="button"
      className="kpi"
      data-status={key}
      onClick={() => (measured ? onOpen(indicator.metric) : onMeasure(indicator.metric))}
      aria-label={
        measured
          ? `${t.label}: ${indicator.value!.toFixed(t.precision)} ${t.unit}, ${['normal', 'watch', 'act'][indicator.status]}. ${versusUsual(indicator)}. Show details.`
          : `${t.label}: not measured today. Measure now.`
      }
    >
      {/*
       * Row 1: icon tile + label only. Nothing competes with the label, so it
       * always has its full width.
       */}
      <span className="kpi__top">
        <span className="kpi__icon" aria-hidden="true">
          <Icon size={18} />
        </span>
        <span className="kpi__label">
               <span>{SHORT_LABELS[indicator.metric] ?? t.label}</span>
                    {EXPANSIONS[indicator.metric] && (
                          <span className="kpi__expansion">
                          {EXPANSIONS[indicator.metric]}
                      </span>
                      )}
                  </span>
              </span>

      {/* Row 2: the big number, with the status chip pinned to its right. */}
      {measured ? (
        <>
          <span className="kpi__valuerow">
            <span className="kpi__value">
              {indicator.value!.toFixed(t.precision)}
              <span className="kpi__unit">{t.unit}</span>
            </span>
            <span className="kpi__chip">
              <StatusChip status={key} />
            </span>
          </span>
          <p className="kpi__sub kpi__sub--status">{versusUsual(indicator)}</p>
        </>
      ) : (
        <>
          <span className="kpi__valuerow">
            <span className="kpi__value kpi__value--none">Not measured</span>
            <span className="kpi__chip">
              <StatusChip status={key} />
            </span>
          </span>
          <p className="kpi__sub">No reading today</p>
          <span className="kpi__measure">
            <span className="btn btn--sm">Measure now</span>
          </span>
        </>
      )}

      <span className="kpi__bars" aria-hidden="true">
        {series.map((point) => (
          <span
            key={point.day}
            className="kpi__bar"
            data-status={point.status === null ? 'none' : point.status}
            data-today={point.day === series[series.length - 1]?.day}
            data-empty={point.value === null}
            style={{
              height:
                point.value === null ? '20%' : `${Math.max(12, (point.value / max) * 100)}%`,
              transform: drawIn ? 'scaleY(1)' : 'scaleY(0.15)',
              transition: drawIn ? 'transform 420ms cubic-bezier(.2,.7,.2,1)' : undefined,
            }}
          />
        ))}
      </span>
    </button>
  );
}
