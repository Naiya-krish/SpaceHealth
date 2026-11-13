/**
 * Core data model. Pure types and constants only: no React, no DOM.
 *
 * A raw sensor value is not a measurement. Every reading carries its source and
 * a quality label so the UI and the report can show how much to trust it.
 */

/** Metric keys used across content, engine, store and UI. */
export const METRIC_KEYS = [
  'hr',
  'sys',
  'dia',
  'glu',
  'temp',
  'sleep',
  'mood',
  'ex',
  'spo2',
  'rr',
  'co2',
  'water',
  'kcal',
  'vision',
  'cog',
  'social',
] as const;

export type MetricKey = (typeof METRIC_KEYS)[number];

/** The eight indicators shown on the main dashboard. */
export const CORE_METRICS: readonly MetricKey[] = [
  'hr',
  'sys',
  'spo2',
  'temp',
  'glu',
  'sleep',
  'mood',
  'ex',
];

/** Quality label that travels with every reading into the UI and the report. */
export type Quality = 'good' | 'noisy' | 'manual';

export const QUALITY_LABELS: Record<Quality, string> = {
  good: 'Good',
  noisy: 'Noisy',
  manual: 'Manual entry',
};

/** Where a reading came from. Adapters are added in Phase 3. */
export type ReadingSource =
  'manual' | 'simulated' | 'ble-heart-rate' | 'file-import' | 'camera-ppg' | 'device';

export const SOURCE_LABELS: Record<ReadingSource, string> = {
  manual: 'Manual entry',
  simulated: 'Simulated (synthetic)',
  'ble-heart-rate': 'Bluetooth heart-rate strap',
  'file-import': 'Imported file',
  'camera-ppg': 'Camera pulse (experimental)',
  device: 'On-board device',
};

/** A single measurement. */
export interface Reading {
  metric: MetricKey;
  value: number;
  unit: string;
  /** ISO-8601 timestamp, stamped on receipt. */
  timestamp: string;
  source: ReadingSource;
  quality: Quality;
  /** True when the reading was taken during exercise and must not enter a resting baseline. */
  duringExercise?: boolean;
}

/** One day of check-in data. Missing means missing, never zero. */
export interface CheckIn {
  /** Mission day, 1-based. */
  day: number;
  /** ISO-8601 date (YYYY-MM-DD) the check-in belongs to. */
  date: string;
  values: Partial<Record<MetricKey, number>>;
  /** Per-metric source and quality. Absent entries default to manual/good. */
  meta?: Partial<
    Record<MetricKey, { source: ReadingSource; quality: Quality; duringExercise?: boolean }>
  >;
  /** Free-text note from the crew member. Never rendered as HTML. */
  note?: string;
  /** True when this record is synthetic demo data. */
  synthetic?: boolean;
}

/** Status levels. 0 normal, 1 watch, 2 act. */
export type StatusLevel = 0 | 1 | 2;

export const STATUS_WORDS: Record<StatusLevel, string> = {
  0: 'NORMAL',
  1: 'WATCH',
  2: 'ACT',
};

/** The five NASA HRP hazards. */
export const HAZARD_KEYS = [
  'space-radiation',
  'isolation-confinement',
  'distance-from-earth',
  'altered-gravity',
  'hostile-environment',
] as const;

export type HazardKey = (typeof HAZARD_KEYS)[number];

export const HAZARD_LABELS: Record<HazardKey, string> = {
  'space-radiation': 'Space radiation',
  'isolation-confinement': 'Isolation and confinement',
  'distance-from-earth': 'Distance from Earth',
  'altered-gravity': 'Altered gravity',
  'hostile-environment': 'Hostile closed environment',
};

export type RegionKey = 'brain' | 'heart' | 'immune' | 'metabolism' | 'bones';

export type EnvironmentKey = 'transit' | 'station' | 'rover' | 'moon' | 'mars';

/** Inclusive numeric range. */
export type Range = readonly [min: number, max: number];

/** Threshold definition for one indicator. */
export interface IndicatorThreshold {
  id: MetricKey;
  label: string;
  shortLabel: string;
  unit: string;
  precision: number;
  direction: 'high-bad' | 'low-bad';
  /** Inclusive normal range. */
  normal: Range;
  /** Inclusive watch ranges, outside the normal range. */
  watch: readonly Range[];
  /** Act is anything outside normal and watch. */
  act: 'outside-watch';
  /** True when only resting values may be used (heart rate, blood pressure). */
  restingOnly: boolean;
  optional?: boolean;
  source: string;
  reviewStatus: string;
}

export interface Explanation {
  what: string;
  howToMeasure: readonly string[];
  whyInSpace: string;
  hazards: readonly HazardKey[];
}

export interface PreventiveAction {
  id: string;
  title: string;
  detail: string;
  durationMin: number;
  completable: boolean;
  source: string;
}

export interface ActionRule {
  id: string;
  when: string;
  indicators: readonly MetricKey[];
  actions: readonly string[];
  source: string;
}

export interface Environment {
  id: EnvironmentKey;
  label: string;
  shortLabel: string;
  gravity: 'microgravity' | 'partial';
  gravityFraction: number;
  oneWayDelaySeconds: number;
  delayLabel: string;
  emphasis: readonly HazardKey[];
  note: string;
  source: string;
}

export interface Region {
  id: RegionKey;
  label: string;
  function: string;
  indicators: readonly MetricKey[];
  hazards: readonly HazardKey[];
  source: string;
}

export interface SourceRef {
  id: string;
  title: string;
  publisher: string;
  url: string;
  reviewStatus: string;
  note: string;
}

/** A reply from Earth can never arrive in less than twice the one-way delay. */
export function minimumReplySeconds(oneWayDelaySeconds: number): number {
  return 2 * oneWayDelaySeconds;
}

/** Human-readable delay, e.g. "20 min" or "1.3 s". */
export function formatDelay(seconds: number): string {
  if (seconds < 1) return `${Math.round(seconds * 1000)} ms`;
  if (seconds < 120) return `${seconds.toFixed(seconds < 10 ? 1 : 0)} s`;
  return `${Math.round(seconds / 60)} min`;
}
