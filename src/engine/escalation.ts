/**
 * Escalation: should the crew contact the flight surgeon?
 *
 * Escalate on:
 *  - any Act-level value,
 *  - 3 or more consecutive days outside normal,
 *  - any combination flag.
 *
 * When uncertain, escalate conservatively. When escalating, state that Act-level
 * results require action under on-board protocols while waiting for a delayed
 * reply, because a reply cannot arrive in less than 2x the one-way delay.
 *
 * Pure functions. No React, no DOM.
 */
import { content } from '../content';
import type { EnvironmentKey, MetricKey, StatusLevel } from '../content/types';
import { minimumReplySeconds, formatDelay } from '../content/types';
import type { CombinationFlag } from './combinations';
import type { IndicatorResult, RegionResult } from './engine';

export const PERSISTENCE_ESCALATION_DAYS = 3;

export type EscalationReason = 'act-value' | 'persistence' | 'combination' | 'uncertain' | 'none';

export interface Escalation {
  /** True when the crew should contact the flight surgeon. */
  escalate: boolean;
  /** Highest status that contributed. */
  level: StatusLevel;
  reasons: EscalationReason[];
  /** Plain-language message for the banner and the report. */
  message: string;
  /** Metrics that triggered escalation. */
  metrics: MetricKey[];
  /** Combination flag ids that triggered escalation. */
  flags: string[];
  /** Delay notice for the selected environment. */
  delayNotice: string;
}

/** Delay notice: a reply cannot arrive in less than 2x the one-way delay. */
export function delayNotice(environment: EnvironmentKey): string {
  const env = content.environments[environment];
  const reply = minimumReplySeconds(env.oneWayDelaySeconds);
  if (reply === 0) {
    return `${env.label}: near real-time link. A reply can still take a few minutes.`;
  }
  return `${env.label}: one-way delay ${env.delayLabel}. A reply cannot arrive in less than ${formatDelay(
    reply,
  )} (2x the one-way delay).`;
}

export interface EscalationInput {
  regions: readonly RegionResult[];
  flags: readonly CombinationFlag[];
  environment: EnvironmentKey;
  /** Set when the data is too incomplete to judge confidently. */
  uncertain?: boolean;
}

export function decideEscalation(input: EscalationInput): Escalation {
  const { regions, flags, environment } = input;
  const indicators: IndicatorResult[] = regions.flatMap((r) => r.indicators);

  const actMetrics = indicators.filter((i) => i.status === 2).map((i) => i.metric);
  const persistentMetrics = indicators
    .filter((i) => i.persistenceDays >= PERSISTENCE_ESCALATION_DAYS)
    .map((i) => i.metric);
  const flagIds = flags.map((f) => f.id);

  const reasons: EscalationReason[] = [];
  if (actMetrics.length > 0) reasons.push('act-value');
  if (persistentMetrics.length > 0) reasons.push('persistence');
  if (flagIds.length > 0) reasons.push('combination');
  if (input.uncertain) reasons.push('uncertain');

  const escalate = reasons.length > 0;
  const level: StatusLevel = actMetrics.length > 0 ? 2 : escalate ? 1 : 0;

  const parts: string[] = [];
  if (actMetrics.length > 0) {
    parts.push(
      `Act-level result for ${actMetrics.map((m) => content.thresholds[m].label).join(', ')}.`,
    );
  }
  // Only mention persistence for metrics that are not already named as act-level,
  // so the message never repeats the same indicator twice.
  const persistentOnly = persistentMetrics.filter((m) => !actMetrics.includes(m));
  if (persistentOnly.length > 0) {
    parts.push(
      `${persistentOnly
        .map((m) => content.thresholds[m].label)
        .join(', ')} outside the normal range for ${PERSISTENCE_ESCALATION_DAYS} or more days.`,
    );
  }
  if (flagIds.length > 0) {
    parts.push(`Combination flag: ${flags.map((f) => f.title).join('; ')}.`);
  }
  if (input.uncertain) {
    parts.push('Some readings are missing, so the assessment is uncertain.');
  }

  const message = escalate
    ? `Contact the flight surgeon. ${parts.join(' ')} Act on the on-board protocol while you wait for a reply. ${delayNotice(
        environment,
      )}`
    : `No escalation needed today. ${delayNotice(environment)}`;

  // De-duplicate metrics that are both act-level and persistent.
  const metrics = [...new Set([...actMetrics, ...persistentMetrics])];

  return {
    escalate,
    level,
    reasons,
    message,
    metrics,
    flags: flagIds,
    delayNotice: delayNotice(environment),
  };
}
