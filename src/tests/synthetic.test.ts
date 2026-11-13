import { describe, expect, it } from 'vitest';
import {
  CONTROL_PROFILE,
  SARA_DAY_94,
  SARA_PROFILE,
  addDays,
  generateHistory,
  generateSaraScenario,
  mulberry32,
} from '../data/synthetic';
import { METRIC_KEYS } from '../content/types';

describe('synthetic generator: determinism', () => {
  it('produces identical output for the same profile', () => {
    const a = generateHistory(SARA_PROFILE);
    const b = generateHistory(SARA_PROFILE);
    expect(a).toEqual(b);
  });

  it('produces different output for a different seed', () => {
    const a = generateHistory(SARA_PROFILE);
    const b = generateHistory(CONTROL_PROFILE);
    expect(a[0]!.values).not.toEqual(b[0]!.values);
  });

  it('has a deterministic PRNG', () => {
    const r1 = mulberry32(42);
    const r2 = mulberry32(42);
    const seq1 = Array.from({ length: 5 }, () => r1());
    const seq2 = Array.from({ length: 5 }, () => r2());
    expect(seq1).toEqual(seq2);
    for (const v of seq1) {
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });

  it('adds days without timezone drift', () => {
    expect(addDays('2026-08-11', 0)).toBe('2026-08-11');
    expect(addDays('2026-08-11', 1)).toBe('2026-08-12');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-08-11', 93)).toBe('2026-11-12');
  });
});

describe('synthetic generator: shape', () => {
  it('generates the requested number of days, numbered from 1', () => {
    const history = generateHistory(SARA_PROFILE);
    expect(history).toHaveLength(94);
    expect(history[0]!.day).toBe(1);
    expect(history[93]!.day).toBe(94);
  });

  it('labels every record as synthetic', () => {
    for (const record of generateHistory(SARA_PROFILE)) {
      expect(record.synthetic).toBe(true);
    }
  });

  it('fills every metric with a finite number', () => {
    for (const record of generateHistory(SARA_PROFILE)) {
      for (const key of METRIC_KEYS) {
        const value = record.values[key];
        if (value === undefined) continue; // optional metrics may be absent
        expect(Number.isFinite(value), `day ${record.day} ${key}`).toBe(true);
      }
    }
  });

  it('keeps generated values inside plausible ranges', () => {
    for (const record of generateHistory(SARA_PROFILE)) {
      expect(record.values.hr).toBeGreaterThanOrEqual(20);
      expect(record.values.hr).toBeLessThanOrEqual(250);
      expect(record.values.mood).toBeGreaterThanOrEqual(1);
      expect(record.values.mood).toBeLessThanOrEqual(10);
      expect(record.values.sleep).toBeGreaterThanOrEqual(0);
      expect(record.values.sleep).toBeLessThanOrEqual(24);
    }
  });

  it('marks generated readings as simulated and good quality', () => {
    const record = generateHistory(SARA_PROFILE)[0]!;
    expect(record.meta?.hr).toEqual({ source: 'simulated', quality: 'good' });
  });
});

describe('synthetic generator: Sara decline', () => {
  it('is healthy before the decline starts', () => {
    const history = generateHistory(SARA_PROFILE);
    const healthy = history.slice(0, 60);
    const avgSleep = healthy.reduce((s, r) => s + (r.values.sleep ?? 0), 0) / healthy.length;
    const avgMood = healthy.reduce((s, r) => s + (r.values.mood ?? 0), 0) / healthy.length;
    expect(avgSleep).toBeGreaterThan(6.8);
    expect(avgMood).toBeGreaterThan(6.5);
  });

  it('declines in sleep and mood after onset', () => {
    const history = generateHistory(SARA_PROFILE);
    const before = history.slice(80, 89);
    const after = history.slice(90, 94);
    const avg = (rows: typeof before, key: 'sleep' | 'mood') =>
      rows.reduce((s, r) => s + (r.values[key] ?? 0), 0) / rows.length;
    expect(avg(after, 'sleep')).toBeLessThan(avg(before, 'sleep') - 1);
    expect(avg(after, 'mood')).toBeLessThan(avg(before, 'mood') - 1.5);
  });

  it('does not decline for the stable control', () => {
    const history = generateHistory(CONTROL_PROFILE);
    const before = history.slice(80, 89);
    const after = history.slice(90, 94);
    const avg = (rows: typeof before, key: 'sleep' | 'mood') =>
      rows.reduce((s, r) => s + (r.values[key] ?? 0), 0) / rows.length;
    expect(Math.abs(avg(after, 'sleep') - avg(before, 'sleep'))).toBeLessThan(0.6);
    expect(Math.abs(avg(after, 'mood') - avg(before, 'mood'))).toBeLessThan(1);
  });
});

describe('synthetic generator: day-94 scenario', () => {
  it('pins the exact scenario values', () => {
    expect(SARA_DAY_94.values).toEqual({
      hr: 98,
      sys: 135,
      dia: 88,
      sleep: 4.5,
      mood: 3,
    });
  });

  it('replaces day 94 in the Sara scenario history', () => {
    const history = generateSaraScenario();
    expect(history).toHaveLength(94);
    expect(history[93]!.values).toEqual(SARA_DAY_94.values);
    expect(history[93]!.synthetic).toBe(true);
  });
});
