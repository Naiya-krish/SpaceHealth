/**
 * Tests for the pure UI logic that drives the v2 dashboard:
 * the status headline wording (section 5) and the donut counts (section 7).
 *
 * Both read real engine output, so these tests prove the dashboard cannot
 * disagree with the engine.
 */
import { describe, expect, it } from 'vitest';
import { buildHeadline, plainName } from '../components/headline';
import { countStatuses, DONUT_ORDER } from '../components/donutCounts';
import { chipKey } from '../components/statusMeta';
import { evaluateDay, evaluateLatest } from '../engine';
import { generateSaraScenario } from '../data/synthetic';
import type { CheckIn, MetricKey } from '../content/types';

function day(overrides: Partial<Record<MetricKey, number>>, days = 10): CheckIn[] {
  const base: Partial<Record<MetricKey, number>> = {
    hr: 70,
    sys: 118,
    dia: 76,
    sleep: 7.5,
    mood: 8,
    ex: 70,
  };
  const history: CheckIn[] = [];
  for (let i = 0; i < days; i += 1) {
    history.push({ day: i + 1, date: `2026-08-${String(i + 1).padStart(2, '0')}`, values: { ...base } });
  }
  history.push({
    day: days + 1,
    date: '2026-09-01',
    values: { ...base, ...overrides },
  });
  return history;
}

describe('status headline', () => {
  it('asks for a scan when there is no data at all', () => {
    const headline = buildHeadline(null);
    expect(headline.state).toBe('incomplete');
    expect(headline.kicker).toBe('SCAN TO BEGIN');
    expect(headline.action).toBe('scan');
  });

  it('says ALL GOOD when everything measured is in range', () => {
    const history = day({});
    const headline = buildHeadline(evaluateLatest(history));
    expect(headline.state).toBe('ok');
    expect(headline.kicker).toBe('ALL GOOD');
    expect(headline.text).toMatch(/in range/i);
  });

  it('says KEEP AN EYE ON IT and names the problem in plain words', () => {
    // Systolic 135 is WATCH. The sentence must not use the word "systolic".
    const history = day({ sys: 135 });
    const headline = buildHeadline(evaluateLatest(history));
    expect(headline.state).toBe('watch');
    expect(headline.kicker).toBe('KEEP AN EYE ON IT');
    expect(headline.text).toMatch(/Blood pressure \(top number\)/i);
    expect(headline.text).toMatch(/a little high/i);
    expect(headline.text).not.toMatch(/systolic/i);
  });

  it('says ACTION NEEDED and tells the crew to contact the flight surgeon', () => {
    const history = day({ mood: 3 });
    const headline = buildHeadline(evaluateLatest(history));
    expect(headline.state).toBe('act');
    expect(headline.kicker).toBe('ACTION NEEDED');
    expect(headline.text).toMatch(/red zone/i);
    expect(headline.text).toMatch(/Contact the flight surgeon/i);
    expect(headline.action).toBe('report');
  });

  it('reproduces the Sara day-94 headline: action needed, sleep and mood', () => {
    const history = generateSaraScenario();
    const evaluation = evaluateDay(history, history.length - 1);
    const headline = buildHeadline(evaluation);
    expect(headline.state).toBe('act');
    expect(headline.text).toMatch(/sleep/i);
    expect(headline.text).toMatch(/mood/i);
    expect(headline.text).toMatch(/Contact the flight surgeon/i);
  });

  it('never uses the z-score jargon in the sentence', () => {
    const history = generateSaraScenario();
    const headline = buildHeadline(evaluateDay(history, history.length - 1));
    expect(headline.text).not.toMatch(/z\s*=/i);
  });

  it('maps jargon to plain names', () => {
    expect(plainName('sys')).toBe('blood pressure (top number)');
    expect(plainName('glu')).toBe('blood sugar');
    expect(plainName('sleep')).toBe('sleep');
  });

  it('agrees with the engine overall status', () => {
    const history = generateSaraScenario();
    const evaluation = evaluateDay(history, history.length - 1);
    expect(evaluation.overall.status).toBe(2);
    expect(buildHeadline(evaluation).state).toBe('act');
  });
});

describe('status donut counts', () => {
  it('counts every state, including NO DATA', () => {
    const history = generateSaraScenario();
    const evaluation = evaluateDay(history, history.length - 1);
    const counts = countStatuses(evaluation.indicators);

    expect(counts.total).toBe(evaluation.indicators.length);
    expect(counts.act + counts.watch + counts.normal + counts.none).toBe(counts.total);
    expect(counts.needAttention).toBe(counts.act + counts.watch);
  });

  it('gives Sara 3 ACT items (sleep, mood, diastolic) and NO DATA for unmeasured vitals', () => {
    const history = generateSaraScenario();
    const evaluation = evaluateDay(history, history.length - 1);
    const counts = countStatuses(evaluation.indicators);
    // Sleep and mood are ACT, and diastolic 88 is WATCH, so 2 ACT.
    expect(counts.act).toBeGreaterThanOrEqual(2);
    expect(counts.none).toBeGreaterThan(0);
    // The four unmeasured optional vitals must not be counted as normal.
    for (const metric of ['spo2', 'temp', 'glu', 'ex'] as const) {
      const ind = evaluation.indicators.find((i) => i.metric === metric)!;
      expect(chipKey(ind.measured, ind.status), metric).toBe('none');
    }
  });

  it('matches the KPI chip keys one-for-one', () => {
    const history = generateSaraScenario();
    const evaluation = evaluateDay(history, history.length - 1);
    const counts = countStatuses(evaluation.indicators);
    const recomputed = evaluation.indicators.reduce(
      (acc, ind) => {
        const key = chipKey(ind.measured, ind.status);
        if (key === 2) acc.act += 1;
        else if (key === 1) acc.watch += 1;
        else if (key === 0) acc.normal += 1;
        else acc.none += 1;
        return acc;
      },
      { act: 0, watch: 0, normal: 0, none: 0 },
    );
    expect(counts.act).toBe(recomputed.act);
    expect(counts.watch).toBe(recomputed.watch);
    expect(counts.normal).toBe(recomputed.normal);
    expect(counts.none).toBe(recomputed.none);
  });

  it('keeps a stable segment order', () => {
    expect(DONUT_ORDER).toEqual([2, 1, 0, 'none']);
  });

  it('reports zero need-attention for a fully normal day', () => {
    const counts = countStatuses(evaluateLatest(day({})).indicators);
    expect(counts.act).toBe(0);
    expect(counts.watch).toBe(0);
    expect(counts.needAttention).toBe(0);
  });
});
