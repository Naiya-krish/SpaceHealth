/**
 * Typed content loader with runtime validation.
 *
 * Configuration over code: thresholds, explanations, actions, environments,
 * regions and sources live in JSON files with a `source` and `reviewStatus`.
 * This module validates them once at import time and throws a readable error if
 * a file is malformed, so a bad threshold can never silently reach the engine.
 *
 * No React, no DOM.
 */
import thresholdsJson from './thresholds.json';
import explanationsJson from './explanations.json';
import actionsJson from './actions.json';
import environmentsJson from './environments.json';
import regionsJson from './regions.json';
import sourcesJson from './sources.json';
import {
  HAZARD_KEYS,
  METRIC_KEYS,
  type ActionRule,
  type Environment,
  type EnvironmentKey,
  type Explanation,
  type HazardKey,
  type IndicatorThreshold,
  type MetricKey,
  type PreventiveAction,
  type Range,
  type Region,
  type RegionKey,
  type SourceRef,
} from './types';

export class ContentError extends Error {
  constructor(message: string) {
    super(`Content validation failed: ${message}`);
    this.name = 'ContentError';
  }
}

function fail(message: string): never {
  throw new ContentError(message);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isRange(value: unknown): value is Range {
  return (
    Array.isArray(value) &&
    value.length === 2 &&
    typeof value[0] === 'number' &&
    typeof value[1] === 'number' &&
    Number.isFinite(value[0]) &&
    Number.isFinite(value[1]) &&
    value[0] <= value[1]
  );
}

function isMetricKey(value: unknown): value is MetricKey {
  return typeof value === 'string' && (METRIC_KEYS as readonly string[]).includes(value);
}

function isHazardKey(value: unknown): value is HazardKey {
  return typeof value === 'string' && (HAZARD_KEYS as readonly string[]).includes(value);
}

function requireString(obj: Record<string, unknown>, key: string, where: string): string {
  const value = obj[key];
  if (typeof value !== 'string' || value.trim() === '') {
    fail(`${where}.${key} must be a non-empty string`);
  }
  return value;
}

function requireStringArray(
  obj: Record<string, unknown>,
  key: string,
  where: string,
): readonly string[] {
  const value = obj[key];
  if (!Array.isArray(value) || value.length === 0 || !value.every((v) => typeof v === 'string')) {
    fail(`${where}.${key} must be a non-empty array of strings`);
  }
  return value as string[];
}

// ---------------------------------------------------------------------------
// Sources
// ---------------------------------------------------------------------------

const sourcesRaw = sourcesJson as unknown;
if (!isRecord(sourcesRaw) || !isRecord(sourcesRaw.sources)) {
  fail('sources.json must contain a "sources" object');
}
const sources: Record<string, SourceRef> = {};
for (const [id, raw] of Object.entries(sourcesRaw.sources)) {
  if (!isRecord(raw)) fail(`sources.${id} must be an object`);
  sources[id] = {
    id: requireString(raw, 'id', `sources.${id}`),
    title: requireString(raw, 'title', `sources.${id}`),
    publisher: requireString(raw, 'publisher', `sources.${id}`),
    url: typeof raw.url === 'string' ? raw.url : '',
    reviewStatus: requireString(raw, 'reviewStatus', `sources.${id}`),
    note: typeof raw.note === 'string' ? raw.note : '',
  };
  if (sources[id]!.id !== id) fail(`sources.${id}.id must equal its key`);
}

function requireKnownSource(id: string, where: string): void {
  if (!(id in sources)) fail(`${where} references unknown source "${id}"`);
}

// ---------------------------------------------------------------------------
// Thresholds
// ---------------------------------------------------------------------------

const thresholdsRaw = thresholdsJson as unknown;
if (!isRecord(thresholdsRaw) || !isRecord(thresholdsRaw.indicators)) {
  fail('thresholds.json must contain an "indicators" object');
}

const thresholds: Record<MetricKey, IndicatorThreshold> = {} as Record<
  MetricKey,
  IndicatorThreshold
>;

for (const [key, raw] of Object.entries(thresholdsRaw.indicators)) {
  const where = `thresholds.${key}`;
  if (!isMetricKey(key)) fail(`${where} is not a known metric key`);
  if (!isRecord(raw)) fail(`${where} must be an object`);
  if (raw.id !== key) fail(`${where}.id must equal its key`);

  const normal = raw.normal;
  if (!isRange(normal)) fail(`${where}.normal must be an inclusive [min, max] range`);

  const watchRaw = raw.watch;
  if (!Array.isArray(watchRaw) || !watchRaw.every(isRange)) {
    fail(`${where}.watch must be an array of [min, max] ranges`);
  }
  const watch = watchRaw as Range[];

  // Watch ranges must not overlap the normal range or each other.
  const sorted = [...watch].sort((a, b) => a[0] - b[0]);
  for (let i = 0; i < sorted.length; i += 1) {
    const r = sorted[i]!;
    if (r[0] <= normal[1] && r[1] >= normal[0]) {
      fail(`${where}.watch range [${r[0]}, ${r[1]}] overlaps the normal range`);
    }
    const next = sorted[i + 1];
    if (next && next[0] <= r[1]) {
      fail(`${where}.watch ranges [${r[0]}, ${r[1]}] and [${next[0]}, ${next[1]}] overlap`);
    }
  }

  if (raw.act !== 'outside-watch') fail(`${where}.act must be "outside-watch"`);
  if (raw.direction !== 'high-bad' && raw.direction !== 'low-bad') {
    fail(`${where}.direction must be "high-bad" or "low-bad"`);
  }
  if (typeof raw.precision !== 'number' || raw.precision < 0 || raw.precision > 3) {
    fail(`${where}.precision must be a number between 0 and 3`);
  }
  if (typeof raw.restingOnly !== 'boolean') fail(`${where}.restingOnly must be a boolean`);

  const source = requireString(raw, 'source', where);
  requireKnownSource(source, where);

  thresholds[key] = {
    id: key,
    label: requireString(raw, 'label', where),
    shortLabel: requireString(raw, 'shortLabel', where),
    unit: requireString(raw, 'unit', where),
    precision: raw.precision,
    direction: raw.direction,
    normal,
    watch,
    act: 'outside-watch',
    restingOnly: raw.restingOnly,
    optional: raw.optional === true,
    source,
    reviewStatus: requireString(raw, 'reviewStatus', where),
  };
}

for (const key of METRIC_KEYS) {
  if (!(key in thresholds)) fail(`thresholds.json is missing indicator "${key}"`);
}

// Plausible ranges: physically possible values. Anything outside is rejected
// by the quality layer before the engine sees it.
const plausibleRaw = thresholdsRaw.plausibleRange;
if (!isRecord(plausibleRaw)) fail('thresholds.json must contain a "plausibleRange" object');
const plausibleRange: Record<MetricKey, Range> = {} as Record<MetricKey, Range>;
for (const key of METRIC_KEYS) {
  const r = plausibleRaw[key];
  if (!isRange(r)) fail(`plausibleRange.${key} must be an inclusive [min, max] range`);
  plausibleRange[key] = r;
}

// ---------------------------------------------------------------------------
// Explanations
// ---------------------------------------------------------------------------

const explanationsRaw = explanationsJson as unknown;
if (!isRecord(explanationsRaw) || !isRecord(explanationsRaw.indicators)) {
  fail('explanations.json must contain an "indicators" object');
}
const explanations: Record<MetricKey, Explanation> = {} as Record<MetricKey, Explanation>;
for (const key of METRIC_KEYS) {
  const raw = explanationsRaw.indicators[key];
  const where = `explanations.${key}`;
  if (!isRecord(raw)) fail(`${where} is missing`);
  const hazards = requireStringArray(raw, 'hazards', where);
  for (const h of hazards) {
    if (!isHazardKey(h)) fail(`${where}.hazards contains unknown hazard "${h}"`);
  }
  explanations[key] = {
    what: requireString(raw, 'what', where),
    howToMeasure: requireStringArray(raw, 'howToMeasure', where),
    whyInSpace: requireString(raw, 'whyInSpace', where),
    hazards: hazards as HazardKey[],
  };
}

// ---------------------------------------------------------------------------
// Actions
// ---------------------------------------------------------------------------

const actionsRaw = actionsJson as unknown;
if (!isRecord(actionsRaw) || !isRecord(actionsRaw.actions) || !Array.isArray(actionsRaw.rules)) {
  fail('actions.json must contain "actions" and "rules"');
}
const actions: Record<string, PreventiveAction> = {};
for (const [id, raw] of Object.entries(actionsRaw.actions)) {
  const where = `actions.${id}`;
  if (!isRecord(raw)) fail(`${where} must be an object`);
  if (raw.id !== id) fail(`${where}.id must equal its key`);
  if (typeof raw.durationMin !== 'number' || raw.durationMin < 0) {
    fail(`${where}.durationMin must be a non-negative number`);
  }
  const source = requireString(raw, 'source', where);
  requireKnownSource(source, where);
  actions[id] = {
    id,
    title: requireString(raw, 'title', where),
    detail: requireString(raw, 'detail', where),
    durationMin: raw.durationMin,
    completable: raw.completable !== false,
    source,
  };
}

const actionRules: ActionRule[] = actionsRaw.rules.map((raw, index) => {
  const where = `actions.rules[${index}]`;
  if (!isRecord(raw)) fail(`${where} must be an object`);
  const indicators = requireStringArray(raw, 'indicators', where);
  for (const m of indicators) {
    if (!isMetricKey(m)) fail(`${where}.indicators contains unknown metric "${m}"`);
  }
  const actionIds = requireStringArray(raw, 'actions', where);
  for (const a of actionIds) {
    if (!(a in actions)) fail(`${where}.actions references unknown action "${a}"`);
  }
  const source = requireString(raw, 'source', where);
  requireKnownSource(source, where);
  return {
    id: requireString(raw, 'id', where),
    when: requireString(raw, 'when', where),
    indicators: indicators as MetricKey[],
    actions: actionIds,
    source,
  };
});

// ---------------------------------------------------------------------------
// Environments
// ---------------------------------------------------------------------------

const environmentsRaw = environmentsJson as unknown;
if (!isRecord(environmentsRaw) || !isRecord(environmentsRaw.environments)) {
  fail('environments.json must contain an "environments" object');
}
const environments: Record<EnvironmentKey, Environment> = {} as Record<EnvironmentKey, Environment>;
for (const [key, raw] of Object.entries(environmentsRaw.environments)) {
  const where = `environments.${key}`;
  if (!isRecord(raw)) fail(`${where} must be an object`);
  if (raw.id !== key) fail(`${where}.id must equal its key`);
  if (raw.gravity !== 'microgravity' && raw.gravity !== 'partial') {
    fail(`${where}.gravity must be "microgravity" or "partial"`);
  }
  if (
    typeof raw.gravityFraction !== 'number' ||
    raw.gravityFraction < 0 ||
    raw.gravityFraction > 1
  ) {
    fail(`${where}.gravityFraction must be between 0 and 1`);
  }
  if (typeof raw.oneWayDelaySeconds !== 'number' || raw.oneWayDelaySeconds < 0) {
    fail(`${where}.oneWayDelaySeconds must be a non-negative number`);
  }
  const emphasis = requireStringArray(raw, 'emphasis', where);
  for (const h of emphasis) {
    if (!isHazardKey(h)) fail(`${where}.emphasis contains unknown hazard "${h}"`);
  }
  const source = requireString(raw, 'source', where);
  requireKnownSource(source, where);
  environments[key as EnvironmentKey] = {
    id: key as EnvironmentKey,
    label: requireString(raw, 'label', where),
    shortLabel: requireString(raw, 'shortLabel', where),
    gravity: raw.gravity,
    gravityFraction: raw.gravityFraction,
    oneWayDelaySeconds: raw.oneWayDelaySeconds,
    delayLabel: requireString(raw, 'delayLabel', where),
    emphasis: emphasis as HazardKey[],
    note: requireString(raw, 'note', where),
    source,
  };
}

const defaultEnvironment = environmentsRaw.defaultEnvironment;
if (typeof defaultEnvironment !== 'string' || !(defaultEnvironment in environments)) {
  fail('environments.json defaultEnvironment must name an existing environment');
}

// ---------------------------------------------------------------------------
// Regions
// ---------------------------------------------------------------------------

const regionsRaw = regionsJson as unknown;
if (!isRecord(regionsRaw) || !isRecord(regionsRaw.regions) || !Array.isArray(regionsRaw.order)) {
  fail('regions.json must contain "regions" and "order"');
}
const regions: Record<RegionKey, Region> = {} as Record<RegionKey, Region>;
for (const [key, raw] of Object.entries(regionsRaw.regions)) {
  const where = `regions.${key}`;
  if (!isRecord(raw)) fail(`${where} must be an object`);
  if (raw.id !== key) fail(`${where}.id must equal its key`);
  const indicators = requireStringArray(raw, 'indicators', where);
  for (const m of indicators) {
    if (!isMetricKey(m)) fail(`${where}.indicators contains unknown metric "${m}"`);
  }
  const hazards = requireStringArray(raw, 'hazards', where);
  for (const h of hazards) {
    if (!isHazardKey(h)) fail(`${where}.hazards contains unknown hazard "${h}"`);
  }
  const source = requireString(raw, 'source', where);
  requireKnownSource(source, where);
  regions[key as RegionKey] = {
    id: key as RegionKey,
    label: requireString(raw, 'label', where),
    function: requireString(raw, 'function', where),
    indicators: indicators as MetricKey[],
    hazards: hazards as HazardKey[],
    source,
  };
}

const regionOrder = regionsRaw.order as unknown[];
for (const key of regionOrder) {
  if (typeof key !== 'string' || !(key in regions)) {
    fail(`regions.order contains unknown region "${String(key)}"`);
  }
}

// Environmental inputs (e.g. cabin CO2) are context, not body regions.
const environmentalRaw = regionsRaw.environmental ?? [];
if (!Array.isArray(environmentalRaw)) fail('regions.environmental must be an array');
const environmental: MetricKey[] = [];
for (const key of environmentalRaw) {
  if (!isMetricKey(key)) fail(`regions.environmental contains unknown metric "${String(key)}"`);
  environmental.push(key);
}

// Every metric must belong to exactly one region or be an environmental input,
// so the body map can always show a status for it.
for (const metric of METRIC_KEYS) {
  const owners = Object.values(regions).filter((r) => r.indicators.includes(metric));
  const isEnvironmental = environmental.includes(metric);
  if (owners.length + (isEnvironmental ? 1 : 0) !== 1) {
    fail(
      `metric "${metric}" must belong to exactly one region or be environmental, found ${owners.length} region(s)`,
    );
  }
}

// ---------------------------------------------------------------------------
// Exports
// ---------------------------------------------------------------------------

export const content = {
  thresholds,
  plausibleRange,
  explanations,
  actions,
  actionRules,
  environments,
  defaultEnvironment: defaultEnvironment as EnvironmentKey,
  regions,
  regionOrder: regionOrder as RegionKey[],
  environmental,
  sources,
} as const;

export type Content = typeof content;

export function getThreshold(metric: MetricKey): IndicatorThreshold {
  return thresholds[metric];
}

export function getExplanation(metric: MetricKey): Explanation {
  return explanations[metric];
}

export function getEnvironment(key: EnvironmentKey): Environment {
  return environments[key];
}

export function getRegion(key: RegionKey): Region {
  return regions[key];
}

export function getSource(id: string): SourceRef | undefined {
  return sources[id];
}

/** Actions recommended for a rule id, resolved to full action objects. */
export function actionsForRule(ruleId: string): PreventiveAction[] {
  const rule = actionRules.find((r) => r.id === ruleId);
  if (!rule) return [];
  return rule.actions.map((id) => actions[id]).filter((a): a is PreventiveAction => Boolean(a));
}
