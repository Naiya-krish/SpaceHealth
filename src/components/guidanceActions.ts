/**
 * Which actions the guidance card should show for a day.
 * Shared with the actions list on the same screen so nothing is repeated.
 */
import { content } from '../content';
import type { DayEvaluation } from '../engine';

/**
 * The action ids the guidance card shows, in rule order. An action appears once
 * even if several rules suggest it.
 */
export function guidanceActionIds(evaluation: DayEvaluation, limit = 2): string[] {
  const abnormal = evaluation.indicators.filter((i) => i.status > 0).map((i) => i.metric);
  const rules = content.actionRules.filter((rule) =>
    rule.indicators.some((m) => abnormal.includes(m)),
  );
  return Array.from(new Set(rules.flatMap((r) => r.actions))).slice(0, limit);
}
