import { describe, expect, it } from 'vitest';
import {
  content,
  getEnvironment,
  getExplanation,
  getThreshold,
  actionsForRule,
  ContentError,
} from '../content';
import { HAZARD_KEYS, METRIC_KEYS } from '../content/types';

describe('content: thresholds', () => {
  it('defines every metric key', () => {
    for (const key of METRIC_KEYS) {
      expect(content.thresholds[key], key).toBeDefined();
    }
  });

  it('uses the exact Phase 1 boundaries from the brief', () => {
    expect(getThreshold('hr').normal).toEqual([60, 100]);
    expect(getThreshold('hr').watch).toEqual([
      [50, 59],
      [101, 110],
    ]);
    expect(getThreshold('sys').normal).toEqual([90, 129]);
    expect(getThreshold('sys').watch).toEqual([
      [85, 89],
      [130, 139],
    ]);
    expect(getThreshold('glu').normal).toEqual([70, 99]);
    expect(getThreshold('glu').watch).toEqual([
      [60, 69],
      [100, 125],
    ]);
    expect(getThreshold('temp').normal).toEqual([36.1, 37.2]);
    expect(getThreshold('temp').watch).toEqual([
      [35.5, 36.0],
      [37.3, 37.9],
    ]);
    expect(getThreshold('sleep').normal).toEqual([7, 12]);
    expect(getThreshold('sleep').watch).toEqual([[5.5, 6.99]]);
    expect(getThreshold('mood').normal).toEqual([6, 10]);
    expect(getThreshold('mood').watch).toEqual([[4, 5]]);
    expect(getThreshold('ex').normal).toEqual([60, 300]);
    expect(getThreshold('ex').watch).toEqual([[30, 59]]);
  });

  it('gives every threshold a source and a review status', () => {
    for (const key of METRIC_KEYS) {
      const t = getThreshold(key);
      expect(t.source, key).toBeTruthy();
      expect(content.sources[t.source], `${key} source`).toBeDefined();
      expect(t.reviewStatus, key).toMatch(/illustrative, needs clinician approval/);
    }
  });

  it('marks heart rate and blood pressure as resting-only', () => {
    expect(getThreshold('hr').restingOnly).toBe(true);
    expect(getThreshold('sys').restingOnly).toBe(true);
    expect(getThreshold('dia').restingOnly).toBe(true);
    expect(getThreshold('sleep').restingOnly).toBe(false);
  });

  it('keeps plausible ranges wider than the act boundaries', () => {
    for (const key of METRIC_KEYS) {
      const [pMin, pMax] = content.plausibleRange[key];
      const t = getThreshold(key);
      expect(pMin, key).toBeLessThanOrEqual(t.normal[0]);
      expect(pMax, key).toBeGreaterThanOrEqual(t.normal[1]);
    }
  });

  it('rejects an impossible heart rate at the plausible-range level', () => {
    const [min, max] = content.plausibleRange.hr;
    expect(900).toBeGreaterThan(max);
    expect(0).toBeLessThan(min);
  });
});

describe('content: explanations', () => {
  it('has three layers for every indicator', () => {
    for (const key of METRIC_KEYS) {
      const e = getExplanation(key);
      expect(e.what.length, `${key}.what`).toBeGreaterThan(20);
      expect(e.howToMeasure.length, `${key}.howToMeasure`).toBeGreaterThanOrEqual(3);
      expect(e.whyInSpace.length, `${key}.whyInSpace`).toBeGreaterThan(20);
      expect(e.hazards.length, `${key}.hazards`).toBeGreaterThan(0);
    }
  });

  it('links only to known hazards', () => {
    for (const key of METRIC_KEYS) {
      for (const h of getExplanation(key).hazards) {
        expect(HAZARD_KEYS).toContain(h);
      }
    }
  });

  it('never uses diagnosis language', () => {
    // Match diagnosis phrasing, not ordinary English such as "after you have not eaten".
    const banned =
      /\b(you have (a |an )?[a-z]+ (disease|condition|disorder|infection)|diagnos\w*|prescrib\w*|you are suffering)\b/i;
    for (const key of METRIC_KEYS) {
      const e = getExplanation(key);
      const text = [e.what, e.whyInSpace, ...e.howToMeasure].join(' ');
      expect(text, key).not.toMatch(banned);
    }
  });
});

describe('content: actions', () => {
  it('covers the five preventive action groups from the brief', () => {
    const ids = content.actionRules.map((r) => r.id);
    expect(ids).toEqual(
      expect.arrayContaining([
        'low-mood-poor-sleep',
        'little-exercise',
        'rising-bp',
        'low-grade-fever',
        'low-intake',
      ]),
    );
  });

  it('resolves every rule to real actions', () => {
    for (const rule of content.actionRules) {
      const resolved = actionsForRule(rule.id);
      expect(resolved.length, rule.id).toBe(rule.actions.length);
      for (const a of resolved) {
        expect(a.title).toBeTruthy();
        expect(a.detail).toBeTruthy();
      }
    }
  });

  it('includes a 10-minute guided breathing session', () => {
    const breathing = content.actions.breathing;
    expect(breathing).toBeDefined();
    expect(breathing!.durationMin).toBe(10);
    expect(breathing!.completable).toBe(true);
  });

  it('gives every action a known source', () => {
    for (const action of Object.values(content.actions)) {
      expect(content.sources[action.source], action.id).toBeDefined();
    }
  });
});

describe('content: environments', () => {
  it('defines the five environments with delays', () => {
    expect(getEnvironment('station').oneWayDelaySeconds).toBe(0);
    expect(getEnvironment('moon').oneWayDelaySeconds).toBeCloseTo(1.3);
    expect(getEnvironment('mars').oneWayDelaySeconds).toBeGreaterThanOrEqual(180);
    expect(getEnvironment('mars').oneWayDelaySeconds).toBeLessThanOrEqual(1320);
    expect(getEnvironment('transit').gravity).toBe('microgravity');
    expect(getEnvironment('moon').gravityFraction).toBeCloseTo(1 / 6, 2);
    expect(getEnvironment('mars').gravityFraction).toBeCloseTo(3 / 8, 2);
  });

  it('emphasizes only known hazards', () => {
    for (const env of Object.values(content.environments)) {
      for (const h of env.emphasis) expect(HAZARD_KEYS).toContain(h);
    }
  });
});

describe('content: regions', () => {
  it('defines the five body regions in order', () => {
    expect(content.regionOrder).toEqual(['brain', 'heart', 'immune', 'metabolism', 'bones']);
  });

  it('assigns every metric to exactly one region or marks it environmental', () => {
    for (const metric of METRIC_KEYS) {
      const owners = Object.values(content.regions).filter((r) => r.indicators.includes(metric));
      const isEnvironmental = content.environmental.includes(metric);
      expect(owners.length + (isEnvironmental ? 1 : 0), metric).toBe(1);
    }
  });

  it('treats cabin CO2 as environmental context, not a body region', () => {
    expect(content.environmental).toEqual(['co2']);
  });

  it('puts sleep and mood in the brain and HR/BP in the heart', () => {
    expect(content.regions.brain.indicators).toEqual(expect.arrayContaining(['sleep', 'mood']));
    expect(content.regions.heart.indicators).toEqual(expect.arrayContaining(['hr', 'sys']));
    expect(content.regions.immune.indicators).toContain('temp');
    expect(content.regions.metabolism.indicators).toContain('glu');
    expect(content.regions.bones.indicators).toContain('ex');
  });
});

describe('content: sources', () => {
  it('lists the required references', () => {
    const ids = Object.keys(content.sources);
    expect(ids).toEqual(
      expect.arrayContaining([
        'src-nasa-hrp',
        'src-nasa-hrr',
        'src-nasa-std-3001',
        'src-twins-study',
        'src-standard-measures',
        'src-artemis-ii',
        'src-bluetooth-hrp',
      ]),
    );
  });

  it('exposes a readable error type', () => {
    const err = new ContentError('example');
    expect(err.name).toBe('ContentError');
    expect(err.message).toContain('Content validation failed');
  });
});
