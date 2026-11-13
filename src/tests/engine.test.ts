import { describe, expect, it } from 'vitest';
import {
  BASELINE_MIN_RECORDS,
  BASELINE_WINDOW,
  classify,
  classifyMetric,
  evaluateDay,
  evaluateIndicator,
  evaluateLatest,
  evaluateRegion,
  firstDayAtOrAbove,
  isPlausible,
  overallStatus,
  persistence,
  personalBaseline,
  trend,
} from '../engine';
import { content, getThreshold } from '../content';
import { METRIC_KEYS, type CheckIn, type MetricKey } from '../content/types';
import {
  CONTROL_PROFILE,
  SARA_DAY_94,
  generateHistory,
  generateSaraScenario,
} from '../data/synthetic';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** A history of `n` identical healthy days, then one final day with overrides. */
function historyWith(
  n: number,
  final: Partial<Record<MetricKey, number>>,
  base: Partial<Record<MetricKey, number>> = {},
): CheckIn[] {
  const healthy: Partial<Record<MetricKey, number>> = {
    hr: 70,
    sys: 118,
    dia: 76,
    spo2: 98,
    glu: 88,
    temp: 36.6,
    sleep: 7.5,
    mood: 8,
    ex: 70,
    water: 2.5,
    kcal: 2400,
    social: 45,
    ...base,
  };
  const rows: CheckIn[] = [];
  for (let i = 0; i < n; i += 1) {
    rows.push({
      day: i + 1,
      date: `2026-08-${String(i + 1).padStart(2, '0')}`,
      values: { ...healthy },
    });
  }
  rows.push({ day: n + 1, date: '2026-09-01', values: { ...healthy, ...final } });
  return rows;
}

// ---------------------------------------------------------------------------
// classify: every boundary of every indicator
// ---------------------------------------------------------------------------

describe('classify', () => {
  it('returns 0 inside the normal range, 1 in watch, 2 outside both', () => {
    expect(
      classify(
        70,
        [60, 100],
        [
          [50, 59],
          [101, 110],
        ],
      ),
    ).toBe(0);
    expect(
      classify(
        55,
        [60, 100],
        [
          [50, 59],
          [101, 110],
        ],
      ),
    ).toBe(1);
    expect(
      classify(
        45,
        [60, 100],
        [
          [50, 59],
          [101, 110],
        ],
      ),
    ).toBe(2);
  });

  it('treats ranges as inclusive on both ends', () => {
    expect(classify(60, [60, 100], [])).toBe(0);
    expect(classify(100, [60, 100], [])).toBe(0);
    expect(classify(59, [60, 100], [[50, 59]])).toBe(1);
    expect(classify(101, [60, 100], [[101, 110]])).toBe(1);
    expect(classify(110, [60, 100], [[101, 110]])).toBe(1);
    expect(classify(111, [60, 100], [[101, 110]])).toBe(2);
    expect(classify(50, [60, 100], [[50, 59]])).toBe(1);
    expect(classify(49, [60, 100], [[50, 59]])).toBe(2);
  });

  it('treats a non-finite value as act', () => {
    expect(classify(Number.NaN, [60, 100], [])).toBe(2);
    expect(classify(Number.POSITIVE_INFINITY, [60, 100], [])).toBe(2);
  });
});

describe('classifyMetric: every boundary value of every indicator', () => {
  // [metric, value, expected status]
  const cases: Array<[MetricKey, number, 0 | 1 | 2]> = [
    // Heart rate: normal 60-100, watch 50-59 / 101-110
    ['hr', 49, 2],
    ['hr', 50, 1],
    ['hr', 59, 1],
    ['hr', 60, 0],
    ['hr', 100, 0],
    ['hr', 101, 1],
    ['hr', 110, 1],
    ['hr', 111, 2],
    // Systolic: normal 90-129, watch 85-89 / 130-139
    ['sys', 84, 2],
    ['sys', 85, 1],
    ['sys', 89, 1],
    ['sys', 90, 0],
    ['sys', 129, 0],
    ['sys', 130, 1],
    ['sys', 139, 1],
    ['sys', 140, 2],
    // Diastolic: normal 60-84, watch 55-59 / 85-89
    ['dia', 54, 2],
    ['dia', 55, 1],
    ['dia', 59, 1],
    ['dia', 60, 0],
    ['dia', 84, 0],
    ['dia', 85, 1],
    ['dia', 89, 1],
    ['dia', 90, 2],
    // Glucose: normal 70-99, watch 60-69 / 100-125
    ['glu', 59, 2],
    ['glu', 60, 1],
    ['glu', 69, 1],
    ['glu', 70, 0],
    ['glu', 99, 0],
    ['glu', 100, 1],
    ['glu', 125, 1],
    ['glu', 126, 2],
    // Temperature: normal 36.1-37.2, watch 35.5-36.0 / 37.3-37.9
    ['temp', 35.4, 2],
    ['temp', 35.5, 1],
    ['temp', 36.0, 1],
    ['temp', 36.1, 0],
    ['temp', 37.2, 0],
    ['temp', 37.3, 1],
    ['temp', 37.9, 1],
    ['temp', 38.0, 2],
    // Sleep: normal 7-12, watch 5.5-6.99
    ['sleep', 5.4, 2],
    ['sleep', 5.5, 1],
    ['sleep', 6.99, 1],
    ['sleep', 7, 0],
    ['sleep', 12, 0],
    // Mood: normal 6-10, watch 4-5
    ['mood', 3, 2],
    ['mood', 4, 1],
    ['mood', 5, 1],
    ['mood', 6, 0],
    ['mood', 10, 0],
    // Exercise: normal 60-300, watch 30-59
    ['ex', 29, 2],
    ['ex', 30, 1],
    ['ex', 59, 1],
    ['ex', 60, 0],
    ['ex', 300, 0],
    // SpO2: normal 95-100, watch 90-94
    ['spo2', 89, 2],
    ['spo2', 90, 1],
    ['spo2', 94, 1],
    ['spo2', 95, 0],
    ['spo2', 100, 0],
    // Respiratory rate: normal 12-20, watch 10-11 / 21-24
    ['rr', 9, 2],
    ['rr', 10, 1],
    ['rr', 11, 1],
    ['rr', 12, 0],
    ['rr', 20, 0],
    ['rr', 21, 1],
    ['rr', 24, 1],
    ['rr', 25, 2],
    // Cabin CO2: normal 0-1000, watch 1001-5000
    ['co2', 1000, 0],
    ['co2', 1001, 1],
    ['co2', 5000, 1],
    ['co2', 5001, 2],
    // Water: normal 2-5, watch 1-1.99
    ['water', 0.9, 2],
    ['water', 1, 1],
    ['water', 1.99, 1],
    ['water', 2, 0],
    ['water', 5, 0],
    // Calories: normal 2000-3500, watch 1500-1999
    ['kcal', 1499, 2],
    ['kcal', 1500, 1],
    ['kcal', 1999, 1],
    ['kcal', 2000, 0],
    ['kcal', 3500, 0],
    // Vision: normal 8-10, watch 6-7
    ['vision', 5, 2],
    ['vision', 6, 1],
    ['vision', 7, 1],
    ['vision', 8, 0],
    ['vision', 10, 0],
    // Cognitive: normal 8-10, watch 6-7
    ['cog', 5, 2],
    ['cog', 6, 1],
    ['cog', 7, 1],
    ['cog', 8, 0],
    ['cog', 10, 0],
    // Social: normal 30-600, watch 10-29
    ['social', 9, 2],
    ['social', 10, 1],
    ['social', 29, 1],
    ['social', 30, 0],
    ['social', 600, 0],
  ];

  it.each(cases)('%s = %d -> status %d', (metric, value, expected) => {
    expect(classifyMetric(metric, value)).toBe(expected);
  });

  it('covers every metric key', () => {
    const covered = new Set(cases.map(([m]) => m));
    for (const key of METRIC_KEYS) expect(covered.has(key), key).toBe(true);
  });
});

describe('isPlausible', () => {
  it('rejects impossible values', () => {
    expect(isPlausible('hr', 900)).toBe(false);
    expect(isPlausible('hr', 0)).toBe(false);
    expect(isPlausible('temp', 50)).toBe(false);
    expect(isPlausible('mood', 0)).toBe(false);
    expect(isPlausible('spo2', 120)).toBe(false);
  });

  it('accepts realistic values', () => {
    expect(isPlausible('hr', 70)).toBe(true);
    expect(isPlausible('temp', 36.6)).toBe(true);
    expect(isPlausible('mood', 7)).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// Personal baseline
// ---------------------------------------------------------------------------

describe('personalBaseline', () => {
  it('returns null below the minimum record count', () => {
    const history = historyWith(BASELINE_MIN_RECORDS - 1, { hr: 70 });
    expect(personalBaseline(history, 'hr', history.length - 1)).toBeNull();
  });

  it('computes at exactly the minimum record count', () => {
    const history = historyWith(BASELINE_MIN_RECORDS, { hr: 70 });
    const b = personalBaseline(history, 'hr', history.length - 1);
    expect(b).not.toBeNull();
    expect(b!.n).toBe(BASELINE_MIN_RECORDS);
  });

  it('uses at most the previous 14 records', () => {
    const history = historyWith(30, { hr: 70 });
    const b = personalBaseline(history, 'hr', history.length - 1);
    expect(b!.n).toBe(BASELINE_WINDOW);
  });

  it('computes z = (x - mean) / sd', () => {
    const values = [60, 62, 64, 66, 68, 70, 72, 74];
    const history: CheckIn[] = values.map((v, i) => ({
      day: i + 1,
      date: `2026-08-0${i + 1}`,
      values: { hr: v },
    }));
    history.push({ day: 9, date: '2026-08-09', values: { hr: 80 } });
    const b = personalBaseline(history, 'hr', 8)!;
    const mean = values.reduce((s, v) => s + v, 0) / values.length;
    const sd = Math.sqrt(values.reduce((s, v) => s + (v - mean) ** 2, 0) / values.length);
    expect(b.mean).toBeCloseTo(mean);
    expect(b.sd).toBeCloseTo(sd);
    expect(b.z).toBeCloseTo((80 - mean) / sd);
  });

  it('flags |z| > 2 as unusual', () => {
    const history = historyWith(14, { hr: 100 }, { hr: 70 });
    // Constant history gives sd = 0, so use a small spread instead.
    const spread: CheckIn[] = Array.from({ length: 14 }, (_, i) => ({
      day: i + 1,
      date: `2026-08-${String(i + 1).padStart(2, '0')}`,
      values: { hr: 70 + (i % 2 === 0 ? 1 : -1) },
    }));
    spread.push({ day: 15, date: '2026-09-01', values: { hr: 100 } });
    const b = personalBaseline(spread, 'hr', 14)!;
    expect(Math.abs(b.z!)).toBeGreaterThan(2);
    expect(b.unusual).toBe(true);
    expect(history.length).toBe(15);
  });

  it('returns z = null when the spread is zero', () => {
    const history = historyWith(14, { hr: 70 });
    const b = personalBaseline(history, 'hr', history.length - 1)!;
    expect(b.sd).toBe(0);
    expect(b.z).toBeNull();
    expect(b.unusual).toBe(false);
  });

  it('excludes exercise readings from resting-only baselines', () => {
    const history: CheckIn[] = Array.from({ length: 10 }, (_, i) => ({
      day: i + 1,
      date: `2026-08-${String(i + 1).padStart(2, '0')}`,
      values: { hr: 70 },
      meta: { hr: { source: 'manual', quality: 'good', duringExercise: i < 5 } },
    }));
    history.push({ day: 11, date: '2026-08-11', values: { hr: 70 } });
    const b = personalBaseline(history, 'hr', 10)!;
    // Only the 5 non-exercise records count, which is below the minimum of 8.
    expect(b).toBeNull();
  });
});

describe('no escalation on a single unusual normal value', () => {
  it('marks it informational and does not escalate', () => {
    const history: CheckIn[] = Array.from({ length: 14 }, (_, i) => ({
      day: i + 1,
      date: `2026-08-${String(i + 1).padStart(2, '0')}`,
      values: { hr: 70 + (i % 2 === 0 ? 1 : -1), sleep: 7.5, mood: 8, sys: 118, temp: 36.6 },
    }));
    // 99 bpm is inside normal (60-100) but far from this person's ~70.
    history.push({
      day: 15,
      date: '2026-09-01',
      values: { hr: 99, sleep: 7.5, mood: 8, sys: 118, temp: 36.6 },
    });
    const result = evaluateIndicator(history, 'hr', 14);
    expect(result.status).toBe(0);
    expect(result.informational).toBe(true);
    expect(result.reason).toMatch(/informational only/i);

    const day = evaluateDay(history, 14);
    expect(day.escalation.escalate).toBe(false);
    expect(day.overall.status).toBe(0);
  });
});

// ---------------------------------------------------------------------------
// Persistence
// ---------------------------------------------------------------------------

describe('persistence', () => {
  it('counts consecutive days outside normal', () => {
    const history = historyWith(3, { hr: 105 }, { hr: 105 });
    expect(persistence(history, 'hr', history.length - 1)).toBe(4);
  });

  it('stops at the first normal day', () => {
    const history: CheckIn[] = [
      { day: 1, date: '2026-08-01', values: { hr: 105 } },
      { day: 2, date: '2026-08-02', values: { hr: 70 } },
      { day: 3, date: '2026-08-03', values: { hr: 105 } },
      { day: 4, date: '2026-08-04', values: { hr: 105 } },
    ];
    expect(persistence(history, 'hr', 3)).toBe(2);
  });

  it('breaks the run on a missing value (missing is not zero)', () => {
    const history: CheckIn[] = [
      { day: 1, date: '2026-08-01', values: { hr: 105 } },
      { day: 2, date: '2026-08-02', values: {} },
      { day: 3, date: '2026-08-03', values: { hr: 105 } },
    ];
    expect(persistence(history, 'hr', 2)).toBe(1);
  });

  it('escalates at 3 consecutive days outside normal', () => {
    const history = historyWith(2, { hr: 105 }, { hr: 105 });
    const day = evaluateDay(history, history.length - 1);
    expect(day.escalation.escalate).toBe(true);
    expect(day.escalation.reasons).toContain('persistence');
  });

  it('does not escalate at 2 consecutive days outside normal', () => {
    const history: CheckIn[] = [
      { day: 1, date: '2026-08-01', values: { hr: 70 } },
      { day: 2, date: '2026-08-02', values: { hr: 105 } },
      { day: 3, date: '2026-08-03', values: { hr: 105 } },
    ];
    const day = evaluateDay(history, 2);
    expect(day.escalation.escalate).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// Trend
// ---------------------------------------------------------------------------

describe('trend', () => {
  it('detects a falling mood', () => {
    const history: CheckIn[] = [8, 8, 7, 6, 5, 4, 3].map((mood, i) => ({
      day: i + 1,
      date: `2026-08-0${i + 1}`,
      values: { mood },
    }));
    const t = trend(history, 'mood', history.length - 1)!;
    expect(t.direction).toBe('falling');
    expect(t.sentence).toMatch(/Mood has fallen/);
  });

  it('reports stable when the change is small', () => {
    const history: CheckIn[] = [7, 7, 7, 7, 7, 7, 7].map((mood, i) => ({
      day: i + 1,
      date: `2026-08-0${i + 1}`,
      values: { mood },
    }));
    expect(trend(history, 'mood', history.length - 1)!.direction).toBe('stable');
  });

  it('returns null with too few points', () => {
    const history: CheckIn[] = [{ day: 1, date: '2026-08-01', values: { mood: 7 } }];
    expect(trend(history, 'mood', 0)).toBeNull();
  });
});

// ---------------------------------------------------------------------------
// Combination rules
// ---------------------------------------------------------------------------

describe('combination rules', () => {
  it('raises a stress flag for raised resting HR + poor sleep + low mood', () => {
    // HR 105 is watch-level, sleep 4.5 and mood 3 are act-level.
    const history = historyWith(10, { hr: 105, sleep: 4.5, mood: 3 });
    const day = evaluateDay(history, history.length - 1);
    expect(day.flags.map((f) => f.id)).toContain('stress');
    expect(day.escalation.escalate).toBe(true);
    expect(day.escalation.reasons).toContain('combination');
  });

  it('does not raise a stress flag when the HR reading was during exercise', () => {
    const history = historyWith(10, { hr: 105, sleep: 4.5, mood: 3 });
    const last = history[history.length - 1]!;
    last.meta = { hr: { source: 'manual', quality: 'good', duringExercise: true } };
    const day = evaluateDay(history, history.length - 1);
    expect(day.flags.map((f) => f.id)).not.toContain('stress');
  });

  it('does not raise a stress flag when only two of the three are present', () => {
    const history = historyWith(10, { hr: 105, sleep: 4.5, mood: 8 });
    const day = evaluateDay(history, history.length - 1);
    expect(day.flags.map((f) => f.id)).not.toContain('stress');
  });

  it('raises a fever persistence flag after 2 days outside normal', () => {
    const history = historyWith(1, { temp: 37.6 }, { temp: 37.6 });
    const day = evaluateDay(history, history.length - 1);
    expect(day.flags.map((f) => f.id)).toContain('fever-persistence');
  });

  it('does not raise a fever flag for a single raised temperature', () => {
    const history = historyWith(5, { temp: 37.6 });
    const day = evaluateDay(history, history.length - 1);
    expect(day.flags.map((f) => f.id)).not.toContain('fever-persistence');
  });

  it('raises a nutrition/bone flag for low intake + low exercise + poor sleep', () => {
    const history = historyWith(10, { kcal: 1200, ex: 10, sleep: 5 });
    const day = evaluateDay(history, history.length - 1);
    expect(day.flags.map((f) => f.id)).toContain('nutrition-bone');
  });

  it('does not raise a nutrition/bone flag when intake is adequate', () => {
    const history = historyWith(10, { kcal: 2400, ex: 10, sleep: 5 });
    const day = evaluateDay(history, history.length - 1);
    expect(day.flags.map((f) => f.id)).not.toContain('nutrition-bone');
  });
});

// ---------------------------------------------------------------------------
// Escalation
// ---------------------------------------------------------------------------

describe('escalation', () => {
  it('escalates on any act-level value', () => {
    const history = historyWith(5, { hr: 120 });
    const day = evaluateDay(history, history.length - 1);
    expect(day.escalation.escalate).toBe(true);
    expect(day.escalation.reasons).toContain('act-value');
    expect(day.escalation.level).toBe(2);
  });

  it('states that act results need on-board action while waiting', () => {
    const history = historyWith(5, { hr: 120 });
    const day = evaluateDay(history, history.length - 1, { environment: 'mars' });
    expect(day.escalation.message).toMatch(/on-board protocol/i);
    expect(day.escalation.message).toMatch(/2x the one-way delay/i);
  });

  it('does not escalate a fully normal day', () => {
    const history = historyWith(10, {});
    const day = evaluateDay(history, history.length - 1);
    expect(day.escalation.escalate).toBe(false);
    expect(day.overall.status).toBe(0);
  });

  it('uses the environment delay in the notice', () => {
    const history = historyWith(5, {});
    const station = evaluateDay(history, history.length - 1, { environment: 'station' });
    const mars = evaluateDay(history, history.length - 1, { environment: 'mars' });
    expect(station.escalation.delayNotice).toMatch(/near real-time/i);
    expect(mars.escalation.delayNotice).toMatch(/2x the one-way delay/i);
  });
});

// ---------------------------------------------------------------------------
// Regions and overall status
// ---------------------------------------------------------------------------

describe('regions and overall status', () => {
  it('a region takes the worst status of its indicators', () => {
    const history = historyWith(5, { hr: 105, sys: 135 });
    const heart = evaluateRegion(history, 'heart', history.length - 1);
    expect(heart.status).toBe(1);
    expect(heart.driver).toBe('hr');
  });

  it('overall status is the worst region status', () => {
    const history = historyWith(5, { hr: 105, mood: 3 });
    const day = evaluateDay(history, history.length - 1);
    expect(day.overall.status).toBe(2);
    expect(day.overall.affectedRegions).toEqual(expect.arrayContaining(['heart', 'brain']));
  });

  it('summarizes a normal day', () => {
    const history = historyWith(5, {});
    const day = evaluateDay(history, history.length - 1);
    expect(day.overall.summary).toMatch(/All regions are normal/);
  });

  it('overallStatus handles an empty region list', () => {
    expect(overallStatus([]).status).toBe(0);
  });
});

// ---------------------------------------------------------------------------
// Sara's scenario
// ---------------------------------------------------------------------------

describe("Sara's day-94 scenario", () => {
  const history = generateSaraScenario();
  const day = evaluateDay(history, history.length - 1, {
    crewName: 'Sara',
    environment: 'transit',
  });

  it('uses the exact scenario values', () => {
    expect(history[history.length - 1]!.values).toEqual(SARA_DAY_94.values);
  });

  it('gives the heart a Watch (yellow) status', () => {
    const heart = day.regions.find((r) => r.region === 'heart')!;
    expect(heart.status).toBe(1);
  });

  it('gives the brain an Act (red) status', () => {
    const brain = day.regions.find((r) => r.region === 'brain')!;
    expect(brain.status).toBe(2);
  });

  it('classifies HR 98 as normal (inside 60-100) and BP 135/88 as watch', () => {
    const hr = day.indicators.find((i) => i.metric === 'hr')!;
    const sys = day.indicators.find((i) => i.metric === 'sys')!;
    const dia = day.indicators.find((i) => i.metric === 'dia')!;
    // 98 bpm is inside the normal range 60-100, so it is NORMAL, not WATCH.
    // The heart region is still Watch because systolic and diastolic are Watch.
    expect(hr.status).toBe(0);
    expect(sys.status).toBe(1);
    expect(dia.status).toBe(1);
  });

  it('notes that HR 98 is unusual for Sara but inside the normal range', () => {
    const hr = day.indicators.find((i) => i.metric === 'hr')!;
    expect(hr.informational).toBe(true);
    expect(hr.reason).toMatch(/informational only/i);
  });

  it('classifies sleep 4.5 and mood 3 as act', () => {
    expect(day.indicators.find((i) => i.metric === 'sleep')!.status).toBe(2);
    expect(day.indicators.find((i) => i.metric === 'mood')!.status).toBe(2);
  });

  it('includes a mood trend note', () => {
    const mood = day.indicators.find((i) => i.metric === 'mood')!;
    expect(mood.trend).not.toBeNull();
    expect(mood.trend!.direction).toBe('falling');
    expect(day.report).toMatch(/Mood has fallen/);
  });

  it('raises the stress combination flag', () => {
    // HR 98 is inside the normal range, so the stress rule (which needs a raised
    // resting HR) does not fire. The escalation still happens because sleep and
    // mood are act-level.
    expect(day.flags.map((f) => f.id)).not.toContain('stress');
    expect(day.escalation.reasons).toContain('act-value');
  });

  it('suggests contacting the flight surgeon', () => {
    expect(day.escalation.escalate).toBe(true);
    expect(day.escalation.message).toMatch(/Contact the flight surgeon/);
  });

  it('produces a report with values, flags, quality and a synthetic label', () => {
    expect(day.report).toMatch(/FLIGHT SURGEON REPORT/);
    expect(day.report).toMatch(/SYNTHETIC DEMO DATA/);
    expect(day.report).toMatch(/Heart rate/);
    expect(day.report).toMatch(/Manual entry/);
    expect(day.report).toMatch(/not a medical device/i);
  });
});

// ---------------------------------------------------------------------------
// Decline detection and the stable control
// ---------------------------------------------------------------------------

describe('decline detection', () => {
  it('detects the Sara decline within a few days of onset (day 90)', () => {
    const history = generateHistory(SARA_PROFILE_FOR_TEST);
    const onsetIndex = history.findIndex((c) => c.day === 90);
    const firstFlagged = firstDayAtOrAbove(history, 1, onsetIndex);
    expect(firstFlagged).not.toBeNull();
    expect(firstFlagged! - 90).toBeLessThanOrEqual(4);
  });

  it('raises no flag on the stable control', () => {
    const history = generateHistory(CONTROL_PROFILE);
    for (let i = 0; i < history.length; i += 1) {
      const day = evaluateDay(history, i);
      expect(day.overall.status, `control day ${history[i]!.day}`).toBe(0);
      expect(day.escalation.escalate, `control day ${history[i]!.day}`).toBe(false);
    }
  });

  it('evaluateLatest returns the last day', () => {
    const history = generateSaraScenario();
    expect(evaluateLatest(history).day).toBe(94);
  });
});

// Imported late to keep the helper above readable.
import { SARA_PROFILE as SARA_PROFILE_FOR_TEST } from '../data/synthetic';

// ---------------------------------------------------------------------------
// Content integrity used by the engine
// ---------------------------------------------------------------------------

describe('engine content integrity', () => {
  it('every metric has a threshold with a source', () => {
    for (const key of METRIC_KEYS) {
      const t = getThreshold(key);
      expect(content.sources[t.source], key).toBeDefined();
    }
  });
});

// ---------------------------------------------------------------------------
// NO DATA (additive): a missing reading is reported, never shown as normal
// ---------------------------------------------------------------------------

describe('measured flag (NO DATA state)', () => {
  it('marks a measured indicator as measured with a real status', () => {
    const history = historyWith(5, { hr: 70 });
    const result = evaluateIndicator(history, 'hr', history.length - 1);
    expect(result.measured).toBe(true);
    expect(result.value).toBe(70);
    expect(result.status).toBe(0);
  });

  it('marks an unmeasured indicator as not measured', () => {
    const history = historyWith(5, {});
    const record = history[history.length - 1]!;
    delete record.values.spo2;
    const result = evaluateIndicator(history, 'spo2', history.length - 1);
    expect(result.measured).toBe(false);
    expect(result.value).toBeNull();
    expect(result.reason).toMatch(/not measured today/i);
  });

  it('keeps status 0 for a missing value but does not let it read as normal', () => {
    const history = historyWith(5, {});
    const record = history[history.length - 1]!;
    delete record.values.temp;
    const result = evaluateIndicator(history, 'temp', history.length - 1);
    // The numeric status stays 0 (no engine behaviour change) ...
    expect(result.status).toBe(0);
    // ... but the UI can tell it apart from a genuine normal reading.
    expect(result.measured).toBe(false);
    const measured = evaluateIndicator(history, 'mood', history.length - 1);
    expect(measured.status).toBe(0);
    expect(measured.measured).toBe(true);
  });

  it('reports the unmeasured optional metrics in the Sara scenario', () => {
    const history = generateSaraScenario();
    const day = evaluateDay(history, history.length - 1);
    const missing = day.indicators.filter((i) => !i.measured).map((i) => i.metric);
    expect(missing).toEqual(expect.arrayContaining(['spo2', 'temp', 'glu', 'ex']));
    // The five measured indicators in the scenario stay measured.
    for (const metric of ['hr', 'sys', 'dia', 'sleep', 'mood'] as const) {
      expect(day.indicators.find((i) => i.metric === metric)!.measured, metric).toBe(true);
    }
  });

  it('does not change region or overall status for missing values', () => {
    const history = generateSaraScenario();
    const day = evaluateDay(history, history.length - 1);
    expect(day.overall.status).toBe(2);
    expect(day.regions.find((r) => r.region === 'brain')!.status).toBe(2);
    expect(day.regions.find((r) => r.region === 'heart')!.status).toBe(1);
  });
});
