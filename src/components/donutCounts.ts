/**
 * Pure counting for the status donut: how many indicators are ACT, WATCH,
 * NORMAL and NO DATA. Kept out of the component so it can be unit tested and
 * so the KPI row and the donut provably use the same numbers.
 */
import type { IndicatorResult } from '../engine';
import { chipKey, type ChipKey } from './statusMeta';

export interface DonutCounts {
  act: number;
  watch: number;
  normal: number;
  none: number;
  total: number;
  /** ACT + WATCH: the items that need attention. */
  needAttention: number;
}

export function countStatuses(indicators: readonly IndicatorResult[]): DonutCounts {
  const counts: DonutCounts = {
    act: 0,
    watch: 0,
    normal: 0,
    none: 0,
    total: indicators.length,
    needAttention: 0,
  };
  for (const indicator of indicators) {
    const key: ChipKey = chipKey(indicator.measured, indicator.status);
    if (key === 2) counts.act += 1;
    else if (key === 1) counts.watch += 1;
    else if (key === 0) counts.normal += 1;
    else counts.none += 1;
  }
  counts.needAttention = counts.act + counts.watch;
  return counts;
}

/** The four segments, always in the same order. */
export const DONUT_ORDER: ChipKey[] = [2, 1, 0, 'none'];
