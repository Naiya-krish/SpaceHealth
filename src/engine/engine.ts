/**
 * Decision engine: pure functions, no React, no DOM, no I/O.
 *
 * Pipeline per indicator:
 *   validate -> classify (0 normal, 1 watch, 2 act) -> personal baseline
 *   -> persistence -> combination rules -> escalation -> report.
 *
 * Rules are the source of truth. Every alert carries its value, comparison,
 * reason and source. Nothing here diagnoses.
 */
import { content, getThreshold } from '../content';
import {
  METRIC_KEYS,
  type CheckIn,
  type HazardKey,
  type MetricKey,
  type Range,
  type RegionKey,
  type StatusLevel,
} from '../content/types';

// ---------------------------------------------------------------------------
// Classification
// ---------------------------------------------------------------------------

function inRange(value: number, range: Range): boolean {
  return value >= range[0] && value <= range[1];
}

/**
 * Classify a value: 0 normal, 1 watch, 2 act.
 * Ranges are inclusive. Act is anything outside normal and watch.
 */
export function classify(value: number, normal: Range, watch: readonly Range[]): StatusLevel {
  if (!Number.isFinite(value)) return 2;
  if (inRange(value, normal)) return 0;
  for (const range of watch) {
    if (inRange(value, range)) return 1;
  }
  return 2;
}

/** Classify one metric using its configured thresholds. */
export function classifyMetric(metric: MetricKey, value: number): StatusLevel {
  const t = getThreshold(metric);
  return classify(value, t.normal, t.watch);
}

/** True when the value is physically possible for this metric. */
export function isPlausible(metric: MetricKey, value: number): boolean {
  if (!Number.isFinite(value)) return false;
  return inRange(value, content.plausibleRange[metric]);
}

// ---------------------------------------------------------------------------
// Personal baseline
// ---------------------------------------------------------------------------

export const BASELINE_WINDOW = 14;
export const BASELINE_MIN_RECORDS = 8;
export const BASELINE_Z_THRESHOLD = 2;

export interface Baseline {
  mean: number;
  sd: number;
  n: number;
  /** Standardized score of the current value, or null when not computable. */
  z: number | null;
  /** True when |z| > 2. Informational only; never escalates by itself. */
  unusual: boolean;
}

/**
 * Personal baseline from the person's previous records.
 *
 * Uses up to the last 14 records before `currentIndex`, and only computes when
 * at least 8 exist. Resting-only metrics skip readings marked `duringExercise`.
 * Returns null when there are too few records or the spread is zero.
 */
export function personalBaseline(
  history: readonly CheckIn[],
  metric: MetricKey,
  currentIndex: number,
): Baseline | null {
  const threshold = getThreshold(metric);
  const previous = history.slice(0, currentIndex);
  const values: number[] = [];

  for (let i = previous.length - 1; i >= 0 && values.length < BASELINE_WINDOW; i -= 1) {
    const record = previous[i]!;
    const value = record.values[metric];
    if (value === undefined || !Number.isFinite(value)) continue;
    if (threshold.restingOnly && record.meta?.[metric]?.duringExercise) continue;
    values.push(value);
  }

  if (values.length < BASELINE_MIN_RECORDS) return null;

  const mean = values.reduce((s, v) => s + v, 0) / values.length;
  const variance = values.reduce((s, v) => s + (v - mean) ** 2, 0) / values.length;
  const sd = Math.sqrt(variance);
  if (sd === 0) return { mean, sd, n: values.length, z: null, unusual: false };

  const current = history[currentIndex]?.values[metric];
  const z = current === undefined ? null : (current - mean) / sd;
  return {
    mean,
    sd,
    n: values.length,
    z,
    unusual: z !== null && Math.abs(z) > BASELINE_Z_THRESHOLD,
  };
}

// ---------------------------------------------------------------------------
// Persistence
// ---------------------------------------------------------------------------

/**
 * Count consecutive records ending at `currentIndex` whose value is outside the
 * normal range. A missing value breaks the run (missing is not zero).
 */
export function persistence(
  history: readonly CheckIn[],
  metric: MetricKey,
  currentIndex: number,
): number {
  const threshold = getThreshold(metric);
  let count = 0;
  for (let i = currentIndex; i >= 0; i -= 1) {
    const value = history[i]?.values[metric];
    if (value === undefined || !Number.isFinite(value)) break;
    if (inRange(value, threshold.normal)) break;
    count += 1;
  }
  return count;
}

// ---------------------------------------------------------------------------
// Trend
// ---------------------------------------------------------------------------

export type TrendDirection = 'rising' | 'falling' | 'stable';

export interface Trend {
  direction: TrendDirection;
  /** Change over the window, in the metric's unit. */
  delta: number;
  /** Number of points used. */
  n: number;
  /** Plain-language sentence, e.g. "Mood has fallen 2.4 points over 5 days." */
  sentence: string;
}

/**
 * Compare the mean of the last `window` values with the mean of the `window`
 * values before them. A change smaller than `minDelta` is "stable".
 */
export function trend(
  history: readonly CheckIn[],
  metric: MetricKey,
  currentIndex: number,
  window = 5,
  minDelta = 0.5,
): Trend | null {
  const values: number[] = [];
  for (let i = currentIndex; i >= 0 && values.length < window * 2; i -= 1) {
    const v = history[i]?.values[metric];
    if (v !== undefined && Number.isFinite(v)) values.push(v);
  }
  if (values.length < window + 2) return null;

  const recent = values.slice(0, window);
  const earlier = values.slice(window, window * 2);
  const mean = (xs: number[]) => xs.reduce((s, v) => s + v, 0) / xs.length;
  const delta = mean(recent) - mean(earlier);
  const t = getThreshold(metric);
  const direction: TrendDirection =
    Math.abs(delta) < minDelta ? 'stable' : delta > 0 ? 'rising' : 'falling';

  const label = t.label.toLowerCase();
  const unit = t.unit === '/10' ? 'points' : t.unit;
  const days = recent.length;
  const sentence =
    direction === 'stable'
      ? `${t.label} has been stable over the last ${days} days.`
      : `${t.label} has ${direction === 'rising' ? 'risen' : 'fallen'} ${Math.abs(delta).toFixed(
        t.precision,
      )} ${unit} over the last ${days} days.`;

  return { direction, delta, n: values.length, sentence: sentence.replace(label, t.label) };
}

// ---------------------------------------------------------------------------
// Per-indicator evaluation
// ---------------------------------------------------------------------------

export interface IndicatorResult {
  metric: MetricKey;
  label: string;
  unit: string;
  /** Latest value, or null when not measured. */
  value: number | null;
  status: StatusLevel;
  /** Human-readable comparison, e.g. "98 bpm is above the normal range 60-100". */
  reason: string;
  source: string;
  reviewStatus: string;
  baseline: Baseline | null;
  persistenceDays: number;
  trend: Trend | null;
  /** True when the value is unusual for this person but inside normal limits. */
  informational: boolean;
  /** True when the reading was taken during exercise and excluded from baselines. */
  excludedFromBaseline: boolean;
  /**
   * False when nothing was measured today, so there is no status to show.
   * Additive: `status` is still 0 in that case, but a UI must render a
   * NO DATA state rather than green. Missing is not normal.
   */
  measured: boolean;
}

function formatValue(metric: MetricKey, value: number): string {
  const t = getThreshold(metric);
  return `${value.toFixed(t.precision)} ${t.unit}`;
}

function describeComparison(metric: MetricKey, value: number, status: StatusLevel): string {
  const t = getThreshold(metric);
  const shown = formatValue(metric, value);
  const normal = `${t.normal[0]}-${t.normal[1]} ${t.unit}`;
  if (status === 0) return `${shown} is inside the normal range ${normal}.`;
  const side = value < t.normal[0] ? 'below' : 'above';
  const word = status === 1 ? 'slightly' : 'well';
  return `${shown} is ${word} ${side} the normal range ${normal}.`;
}

export function evaluateIndicator(
  history: readonly CheckIn[],
  metric: MetricKey,
  currentIndex: number,
): IndicatorResult {
  const t = getThreshold(metric);
  const record = history[currentIndex];
  const value = record?.values[metric];
  const excluded = Boolean(t.restingOnly && record?.meta?.[metric]?.duringExercise);

  if (value === undefined || !Number.isFinite(value)) {
    return {
      metric,
      label: t.label,
      unit: t.unit,
      value: null,
      status: 0,
      reason: `${t.label} was not measured today. Missing is not treated as zero.`,
      source: t.source,
      reviewStatus: t.reviewStatus,
      baseline: null,
      persistenceDays: 0,
      trend: trend(history, metric, currentIndex),
      informational: false,
      excludedFromBaseline: false,
      measured: false,
    };
  }

  const status = classifyMetric(metric, value);
  const baseline = personalBaseline(history, metric, currentIndex);
  const persistenceDays = persistence(history, metric, currentIndex);
  const informational = status === 0 && baseline?.unusual === true;

  let reason = describeComparison(metric, value, status);
  if (informational && baseline?.z != null) {
    reason += ` Unusual for you (z = ${baseline.z.toFixed(1)}), but inside the normal range, so this is informational only.`;
  }
  if (persistenceDays >= 3) {
    reason += ` Outside the normal range for ${persistenceDays} days in a row.`;
  }
  if (excluded) {
    reason += ' Taken during exercise, so it is excluded from your resting baseline.';
  }

  return {
    metric,
    label: t.label,
    unit: t.unit,
    value,
    status,
    reason,
    source: t.source,
    reviewStatus: t.reviewStatus,
    baseline,
    persistenceDays,
    trend: trend(history, metric, currentIndex),
    informational,
    excludedFromBaseline: excluded,
    measured: true,
  };
}

// ---------------------------------------------------------------------------
// Region status
// ---------------------------------------------------------------------------

export interface RegionResult {
  region: RegionKey;
  label: string;
  status: StatusLevel;
  indicators: IndicatorResult[];
  hazards: readonly HazardKey[];
  /** The indicator that drives the region status. */
  driver: MetricKey | null;
}

/** A region takes the worst status of its indicators. */
export function evaluateRegion(
  history: readonly CheckIn[],
  region: RegionKey,
  currentIndex: number,
): RegionResult {
  const def = content.regions[region];
  const indicators = def.indicators.map((m) => evaluateIndicator(history, m, currentIndex));
  let status: StatusLevel = 0;
  let driver: MetricKey | null = null;
  for (const r of indicators) {
    if (r.status > status) {
      status = r.status;
      driver = r.metric;
    }
  }
  return { region, label: def.label, status, indicators, hazards: def.hazards, driver };
}

// ---------------------------------------------------------------------------
// Overall status
// ---------------------------------------------------------------------------

export interface OverallStatus {
  status: StatusLevel;
  /** Regions that are not normal. */
  affectedRegions: RegionKey[];
  /** One-sentence summary for the banner. */
  summary: string;
}

export function overallStatus(regions: readonly RegionResult[]): OverallStatus {
  let status: StatusLevel = 0;
  const affected: RegionKey[] = [];
  for (const r of regions) {
    if (r.status > status) status = r.status;
    if (r.status > 0) affected.push(r.region);
  }
  const names = affected.map((r) => content.regions[r].label).join(', ');
  const summary =
    status === 0
      ? 'All regions are normal. Continue your routine.'
      : status === 1
        ? `Watch: ${names}. Take the suggested actions and keep monitoring.`
        : `Act: ${names}. Follow the on-board protocol and contact the flight surgeon.`;
  return { status, affectedRegions: affected, summary };
}

/** All metrics that are not normal, in region order. */
export function abnormalIndicators(regions: readonly RegionResult[]): IndicatorResult[] {
  return regions.flatMap((r) => r.indicators.filter((i) => i.status > 0));
}

export { METRIC_KEYS };
