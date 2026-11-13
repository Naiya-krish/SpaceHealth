/**
 * Engine entry point: one call evaluates a whole day.
 *
 * `evaluateDay` is the only function the UI and the store need. It returns the
 * per-indicator and per-region results, combination flags, the escalation
 * decision, the overall banner status and the flight-surgeon report.
 *
 * Pure functions. No React, no DOM, no I/O.
 */
import { content } from '../content';
import type { CheckIn, EnvironmentKey, MetricKey, RegionKey } from '../content/types';
import { combinationFlags, type CombinationFlag } from './combinations';
import {
  evaluateRegion,
  overallStatus,
  type IndicatorResult,
  type OverallStatus,
  type RegionResult,
} from './engine';
import { decideEscalation, type Escalation } from './escalation';
import { generateReport } from './report';

export interface DayEvaluation {
  day: number;
  date: string;
  regions: RegionResult[];
  indicators: IndicatorResult[];
  flags: CombinationFlag[];
  escalation: Escalation;
  overall: OverallStatus;
  report: string;
  synthetic: boolean;
}

export interface EvaluateOptions {
  crewName?: string;
  environment?: EnvironmentKey;
  /** ISO timestamp for the report header. Defaults to a fixed value for purity. */
  generatedAt?: string;
}

/** Evaluate the day at `index` in `history`. */
export function evaluateDay(
  history: readonly CheckIn[],
  index: number,
  options: EvaluateOptions = {},
): DayEvaluation {
  const record = history[index];
  if (!record) {
    throw new Error(`evaluateDay: no record at index ${index}`);
  }
  const environment = options.environment ?? content.defaultEnvironment;
  const crewName = options.crewName ?? 'Crew member';

  const regions = content.regionOrder.map((r) => evaluateRegion(history, r, index));
  const indicators = regions.flatMap((r) => r.indicators);
  const flags = combinationFlags(history, index);
  const escalation = decideEscalation({ regions, flags, environment });
  const overall = overallStatus(regions);

  const report = generateReport({
    crewName,
    environment,
    history,
    currentIndex: index,
    regions,
    flags,
    escalation,
    generatedAt: options.generatedAt ?? `${record.date}T00:00:00Z`,
  });

  return {
    day: record.day,
    date: record.date,
    regions,
    indicators,
    flags,
    escalation,
    overall,
    report,
    synthetic: Boolean(record.synthetic),
  };
}

/** Evaluate the most recent day in a history. */
export function evaluateLatest(
  history: readonly CheckIn[],
  options: EvaluateOptions = {},
): DayEvaluation {
  if (history.length === 0) throw new Error('evaluateLatest: history is empty');
  return evaluateDay(history, history.length - 1, options);
}

/**
 * Find the first day at or after `fromIndex` where the overall status reaches
 * `target`. Used to prove a decline is detected within a few days of onset.
 */
export function firstDayAtOrAbove(
  history: readonly CheckIn[],
  target: 1 | 2,
  fromIndex = 0,
  options: EvaluateOptions = {},
): number | null {
  for (let i = fromIndex; i < history.length; i += 1) {
    if (evaluateDay(history, i, options).overall.status >= target) return history[i]!.day;
  }
  return null;
}

/** Convenience: status of one region on the latest day. */
export function regionStatus(history: readonly CheckIn[], region: RegionKey): 0 | 1 | 2 {
  return evaluateLatest(history).regions.find((r) => r.region === region)?.status ?? 0;
}

/** Convenience: status of one metric on the latest day. */
export function metricStatus(history: readonly CheckIn[], metric: MetricKey): 0 | 1 | 2 {
  return evaluateLatest(history).indicators.find((i) => i.metric === metric)?.status ?? 0;
}

export * from './engine';
export * from './combinations';
export * from './escalation';
export * from './report';
