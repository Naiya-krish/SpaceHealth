/**
 * Combination rules: several indicators together can mean more than each alone.
 *
 * Rules implemented (from the brief):
 *  - Stress flag: raised resting HR + poor sleep + low mood.
 *  - Fever with persistence: temperature outside normal for 2+ days.
 *  - Nutrition / bone risk: low intake + low exercise + poor sleep.
 *
 * Heart rate is judged at rest only: readings marked `duringExercise` are
 * excluded (context gating).
 *
 * Pure functions. No React, no DOM.
 */
import { getThreshold } from '../content';
import type { CheckIn, MetricKey, StatusLevel } from '../content/types';
import { classifyMetric, persistence } from './engine';

export type CombinationId = 'stress' | 'fever-persistence' | 'nutrition-bone';

export interface CombinationFlag {
  id: CombinationId;
  title: string;
  /** Plain-language explanation of what was observed. */
  reason: string;
  /** Indicators that contributed. */
  indicators: MetricKey[];
  /** Suggested action rule ids from content/actions.json. */
  actionRules: string[];
  severity: StatusLevel;
}

function valueAt(history: readonly CheckIn[], index: number, metric: MetricKey): number | null {
  const record = history[index];
  const value = record?.values[metric];
  if (value === undefined || !Number.isFinite(value)) return null;
  return value;
}

/** True when the metric is outside its normal range at this index. */
function outsideNormal(history: readonly CheckIn[], index: number, metric: MetricKey): boolean {
  const value = valueAt(history, index, metric);
  if (value === null) return false;
  return classifyMetric(metric, value) > 0;
}

/** Resting heart rate: a reading taken during exercise is ignored. */
function restingHr(history: readonly CheckIn[], index: number): number | null {
  const record = history[index];
  if (record?.meta?.hr?.duringExercise) return null;
  return valueAt(history, index, 'hr');
}

/**
 * Stress flag: raised resting HR + poor sleep + low mood on the same day.
 * "Raised" means outside the normal range (watch or act).
 */
export function stressFlag(history: readonly CheckIn[], index: number): CombinationFlag | null {
  const hr = restingHr(history, index);
  if (hr === null) return null;
  const hrStatus = classifyMetric('hr', hr);
  if (hrStatus === 0) return null;
  if (!outsideNormal(history, index, 'sleep')) return null;
  if (!outsideNormal(history, index, 'mood')) return null;

  const sleep = valueAt(history, index, 'sleep');
  const mood = valueAt(history, index, 'mood');
  return {
    id: 'stress',
    title: 'Stress pattern',
    reason: `Resting heart rate ${hr} bpm, sleep ${sleep} h and mood ${mood}/10 are all outside the normal range on the same day. Poor sleep and low mood can raise heart rate, and together they suggest a stress pattern worth acting on.`,
    indicators: ['hr', 'sleep', 'mood'],
    actionRules: ['low-mood-poor-sleep', 'high-heart-rate'],
    severity: 1,
  };
}

/**
 * Fever with persistence: temperature outside normal for 2 or more consecutive
 * days. A single raised temperature is not a combination flag.
 */
export function feverPersistenceFlag(
  history: readonly CheckIn[],
  index: number,
): CombinationFlag | null {
  const days = persistence(history, 'temp', index);
  if (days < 2) return null;
  const temp = valueAt(history, index, 'temp');
  const t = getThreshold('temp');
  return {
    id: 'fever-persistence',
    title: 'Temperature outside normal for several days',
    reason: `Temperature has been outside the normal range ${t.normal[0]}-${t.normal[1]} C for ${days} days in a row (latest ${temp} C). A temperature that persists is worth reporting even if it is only slightly raised.`,
    indicators: ['temp'],
    actionRules: ['low-grade-fever'],
    severity: 1,
  };
}

/**
 * Nutrition / bone risk: low intake (calories or water) + low exercise + poor
 * sleep on the same day.
 */
export function nutritionBoneFlag(
  history: readonly CheckIn[],
  index: number,
): CombinationFlag | null {
  const lowIntake = outsideNormal(history, index, 'kcal') || outsideNormal(history, index, 'water');
  if (!lowIntake) return null;
  if (!outsideNormal(history, index, 'ex')) return null;
  if (!outsideNormal(history, index, 'sleep')) return null;

  const kcal = valueAt(history, index, 'kcal');
  const water = valueAt(history, index, 'water');
  const ex = valueAt(history, index, 'ex');
  const sleep = valueAt(history, index, 'sleep');
  return {
    id: 'nutrition-bone',
    title: 'Nutrition and bone risk pattern',
    reason: `Low intake (${kcal ?? 'not measured'} kcal, ${water ?? 'not measured'} L water), only ${ex} min of exercise and ${sleep} h of sleep on the same day. Low intake and little exercise together work against bone and muscle, and poor sleep makes it harder to recover.`,
    indicators: ['kcal', 'water', 'ex', 'sleep'],
    actionRules: ['low-intake', 'little-exercise'],
    severity: 1,
  };
}

/** Run every combination rule for one day. */
export function combinationFlags(history: readonly CheckIn[], index: number): CombinationFlag[] {
  return [
    stressFlag(history, index),
    feverPersistenceFlag(history, index),
    nutritionBoneFlag(history, index),
  ].filter((f): f is CombinationFlag => f !== null);
}
