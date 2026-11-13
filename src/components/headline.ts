/**
 * The status headline text, built from real engine output in plain words.
 * Pure and unit tested. Kept out of the component file so Fast Refresh stays
 * happy and the wording has a single definition.
 */
import { content } from '../content';
import type { MetricKey } from '../content/types';
import type { DayEvaluation } from '../engine';

export type HeadlineState = 'act' | 'watch' | 'ok' | 'incomplete';

export interface Headline {
  state: HeadlineState;
  /** Kicker line, e.g. "ACTION NEEDED". */
  kicker: string;
  /** The sentence itself. */
  text: string;
  /** What the primary button does. */
  action: 'scan' | 'report';
}

/** Plain-language names. "Systolic" is jargon for a crew member. */
const PLAIN_NAMES: Partial<Record<MetricKey, string>> = {
  sys: 'blood pressure (top number)',
  dia: 'blood pressure (bottom number)',
  glu: 'blood sugar',
  ex: 'exercise',
  spo2: 'blood oxygen',
  rr: 'breathing rate',
  co2: 'cabin air',
};

export function plainName(metric: MetricKey): string {
  return PLAIN_NAMES[metric] ?? content.thresholds[metric].label.toLowerCase();
}

function joinWords(parts: string[]): string {
  if (parts.length === 0) return '';
  if (parts.length === 1) return parts[0]!;
  return `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`;
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

const INCOMPLETE: Headline = {
  state: 'incomplete',
  kicker: 'SCAN TO BEGIN',
  text: 'No check-in yet today. It takes about two minutes.',
  action: 'scan',
};

/** Build the headline from the engine's evaluation. */
export function buildHeadline(evaluation: DayEvaluation | null): Headline {
  if (!evaluation) return INCOMPLETE;

  const measured = evaluation.indicators.filter((i) => i.measured);
  if (measured.length === 0) return INCOMPLETE;

  const act = measured.filter((i) => i.status === 2);
  const watch = measured.filter((i) => i.status === 1);

  if (act.length > 0) {
    const names = joinWords(act.map((i) => plainName(i.metric)));
    const verb = act.length > 1 ? 'are' : 'is';
    return {
      state: 'act',
      kicker: 'ACTION NEEDED',
      text: `${capitalize(names)} ${verb} in the red zone. Contact the flight surgeon.`,
      action: 'report',
    };
  }

  if (watch.length > 0) {
    const primary = watch[0]!;
    const name = plainName(primary.metric);
    const t = content.thresholds[primary.metric];
    const value = primary.value ?? 0;
    const direction = value < t.normal[0] ? 'a little low' : 'a little high';
    const extra = watch.length > 1 ? ` ${watch.length - 1} more to watch.` : '';
    return {
      state: 'watch',
      kicker: 'KEEP AN EYE ON IT',
      text: `${capitalize(name)} is ${direction}.${extra}`,
      action: 'scan',
    };
  }

  return {
    state: 'ok',
    kicker: 'ALL GOOD',
    text: 'Everything you measured is in range.',
    action: 'scan',
  };
}
