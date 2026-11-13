/**
 * Flight-surgeon report: a concise plain-text summary with values, trends,
 * flags, data-quality labels and a synthetic-data label.
 *
 * Pure functions. No React, no DOM. The text is plain: it is never rendered as
 * HTML, so there is no injection surface.
 */
import { content, getThreshold } from '../content';
import { QUALITY_LABELS, SOURCE_LABELS, type CheckIn, type EnvironmentKey } from '../content/types';
import type { CombinationFlag } from './combinations';
import type { IndicatorResult, RegionResult } from './engine';
import type { Escalation } from './escalation';

export interface ReportInput {
  crewName: string;
  environment: EnvironmentKey;
  history: readonly CheckIn[];
  currentIndex: number;
  regions: readonly RegionResult[];
  flags: readonly CombinationFlag[];
  escalation: Escalation;
  /** ISO timestamp of generation. Passed in so the function stays pure. */
  generatedAt: string;
}

const STATUS_TEXT = ['NORMAL', 'WATCH', 'ACT'] as const;

function pad(value: string, width: number): string {
  return value.length >= width ? value : value + ' '.repeat(width - value.length);
}

function formatValue(metric: IndicatorResult['metric'], value: number | null): string {
  if (value === null) return 'not measured';
  const t = getThreshold(metric);
  return `${value.toFixed(t.precision)} ${t.unit}`;
}

function qualityLabel(record: CheckIn | undefined, metric: IndicatorResult['metric']): string {
  const meta = record?.meta?.[metric];
  if (!meta) return 'manual entry';
  return `${QUALITY_LABELS[meta.quality]} (${SOURCE_LABELS[meta.source]})`;
}

/**
 * Build the report text. Sections: header, overall status, escalation, region
 * summary, indicator table, flags, trends, data quality, disclaimer.
 */
export function generateReport(input: ReportInput): string {
  const { crewName, environment, history, currentIndex, regions, flags, escalation } = input;
  const record = history[currentIndex];
  const env = content.environments[environment];
  const synthetic = history.some((c) => c.synthetic);
  const lines: string[] = [];

  lines.push('FLIGHT SURGEON REPORT');
  lines.push('=====================');
  lines.push(`Crew member: ${crewName}`);
  lines.push(`Mission day: ${record?.day ?? 'unknown'} (${record?.date ?? 'unknown date'})`);
  lines.push(`Environment: ${env.label} (one-way delay ${env.delayLabel})`);
  lines.push(`Generated: ${input.generatedAt}`);
  if (synthetic) {
    lines.push('DATA: SYNTHETIC DEMO DATA - not a real crew member.');
  }
  lines.push('');

  let worst: 0 | 1 | 2 = 0;
  for (const region of regions) {
    if (region.status > worst) worst = region.status;
  }
  lines.push(`OVERALL STATUS: ${STATUS_TEXT[worst]}`);
  lines.push('');

  lines.push('ESCALATION');
  lines.push(
    escalation.escalate ? '  Contact the flight surgeon: YES' : '  Contact the flight surgeon: NO',
  );
  lines.push(`  ${escalation.message}`);
  lines.push('');

  lines.push('REGIONS');
  for (const region of regions) {
    const driver = region.driver ? ` (driver: ${content.thresholds[region.driver].label})` : '';
    lines.push(`  ${pad(region.label, 18)} ${STATUS_TEXT[region.status]}${driver}`);
  }
  lines.push('');

  lines.push('INDICATORS');
  lines.push(`  ${pad('Indicator', 26)}${pad('Value', 14)}${pad('Status', 8)}Quality`);
  for (const region of regions) {
    for (const ind of region.indicators) {
      if (ind.value === null) continue;
      lines.push(
        `  ${pad(ind.label, 26)}${pad(formatValue(ind.metric, ind.value), 14)}${pad(
          STATUS_TEXT[ind.status],
          8,
        )}${qualityLabel(record, ind.metric)}`,
      );
    }
  }
  lines.push('');

  if (flags.length > 0) {
    lines.push('COMBINATION FLAGS');
    for (const flag of flags) {
      lines.push(`  - ${flag.title}: ${flag.reason}`);
    }
    lines.push('');
  }

  // Trends: always include indicators that are not normal, then the largest
  // remaining changes. Mood and sleep are the signals that matter most.
  const allTrends = regions
    .flatMap((r) => r.indicators)
    .filter((i) => i.trend && i.trend.direction !== 'stable');
  const abnormalTrends = allTrends.filter((i) => i.status > 0);
  const otherTrends = allTrends
    .filter((i) => i.status === 0)
    .sort((a, b) => Math.abs(b.trend!.delta) - Math.abs(a.trend!.delta));
  const trends = [...abnormalTrends, ...otherTrends].slice(0, 6);
  if (trends.length > 0) {
    lines.push('TRENDS');
    for (const ind of trends) {
      lines.push(`  - ${ind.trend!.sentence}`);
    }
    lines.push('');
  }

  const informational = regions.flatMap((r) => r.indicators).filter((i) => i.informational);
  if (informational.length > 0) {
    lines.push('UNUSUAL FOR THIS PERSON (informational, inside normal limits)');
    for (const ind of informational) {
      lines.push(`  - ${ind.label}: ${ind.reason}`);
    }
    lines.push('');
  }

  const missing = regions
    .flatMap((r) => r.indicators)
    .filter((i) => i.value === null)
    .map((i) => i.label);
  if (missing.length > 0) {
    lines.push(`NOT MEASURED TODAY: ${missing.join(', ')}`);
    lines.push('');
  }

  lines.push('NOTE');
  lines.push('  Decision support only, not a diagnosis and not a medical device. Thresholds are');
  lines.push('  illustrative Earth references and have not been tested with astronauts.');
  lines.push('');

  return lines.join('\n');
}
