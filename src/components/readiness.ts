/**
 * Crew readiness score, 0 to 100, built transparently from the status levels.
 *
 * Each indicator starts at full marks and loses points by status:
 *   NORMAL 0, WATCH 12, ACT 30.
 * The score is the mean over the indicators that were measured, rounded.
 * Missing indicators are excluded, not counted as zero.
 *
 * This is a presentation aid, not a clinical score. The breakdown is shown to
 * the user so the number is never a black box.
 */
import type { IndicatorResult } from '../engine';

export const PENALTY: Record<0 | 1 | 2, number> = { 0: 0, 1: 12, 2: 30 };

export interface ReadinessBreakdown {
  score: number;
  measured: number;
  normal: number;
  watch: number;
  act: number;
  /** One line per measured indicator, for the "how was this computed" view. */
  lines: string[];
}

export function readiness(indicators: readonly IndicatorResult[]): ReadinessBreakdown {
  const measured = indicators.filter((i) => i.value !== null);
  if (measured.length === 0) {
    return { score: 0, measured: 0, normal: 0, watch: 0, act: 0, lines: [] };
  }
  let total = 0;
  let normal = 0;
  let watch = 0;
  let act = 0;
  const lines: string[] = [];
  for (const ind of measured) {
    const penalty = PENALTY[ind.status];
    total += 100 - penalty;
    if (ind.status === 0) normal += 1;
    if (ind.status === 1) watch += 1;
    if (ind.status === 2) act += 1;
    lines.push(`${ind.label}: ${ind.status === 0 ? 'NORMAL' : ind.status === 1 ? 'WATCH' : 'ACT'} (-${penalty})`);
  }
  return {
    score: Math.round(total / measured.length),
    measured: measured.length,
    normal,
    watch,
    act,
    lines,
  };
}
