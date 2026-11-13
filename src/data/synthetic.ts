/**
 * Deterministic synthetic data generator.
 *
 * Produces a reproducible mission history for the demo:
 *  - Sara: a healthy month, then a decline in sleep and mood that starts on
 *    day 90 and reaches the day-94 scenario (HR 98, BP 135/88, sleep 4.5,
 *    mood 3).
 *  - A stable control crew member with no decline.
 *
 * Same seed and same day count always produce the same values. No Math.random,
 * no Date.now: the generator is pure so tests and screenshots are stable.
 *
 * All output is SYNTHETIC and must be labeled wherever it appears.
 */
import type { CheckIn, MetricKey, ReadingSource } from '../content/types';
import { METRIC_KEYS } from '../content/types';

export interface GeneratorOptions {
  /** Number of mission days to generate, starting at day 1. */
  days: number;
  /** Seed for the deterministic noise. */
  seed: number;
  /** Mission day on which the decline starts (Sara only). */
  declineStartDay?: number;
  /** Whether this crew member declines. */
  declining: boolean;
  /** ISO date of mission day 1. */
  startDate?: string;
}

export interface CrewProfile {
  id: string;
  name: string;
  /** Short description used in the UI and the report. */
  description: string;
  options: GeneratorOptions;
}

/** Sara: the worked example from the problem breakdown. */
export const SARA_PROFILE: CrewProfile = {
  id: 'sara',
  name: 'Sara',
  description: 'Six-month Mars-transit mission. Healthy month, then a decline in sleep and mood.',
  options: {
    days: 94,
    seed: 20261114,
    declineStartDay: 90,
    declining: true,
    startDate: '2026-08-11',
  },
};

/** Stable control: same mission, no decline. Used to prove there is no false alarm. */
export const CONTROL_PROFILE: CrewProfile = {
  id: 'control',
  name: 'Control',
  description: 'Stable control crew member. No decline, no flags expected.',
  options: {
    days: 94,
    seed: 777001,
    declining: false,
    startDate: '2026-08-11',
  },
};

/**
 * Mulberry32: a small, fast, deterministic PRNG. Returns a function producing
 * floats in [0, 1).
 */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Box-Muller transform: standard normal from two uniforms. */
function normal(rand: () => number): number {
  const u1 = Math.max(rand(), 1e-9);
  const u2 = rand();
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function round(value: number, precision: number): number {
  const factor = 10 ** precision;
  return Math.round(value * factor) / factor;
}

/** Add whole days to an ISO date (YYYY-MM-DD) without timezone drift. */
export function addDays(isoDate: string, days: number): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const base = Date.UTC(y ?? 1970, (m ?? 1) - 1, d ?? 1);
  const next = new Date(base + days * 86_400_000);
  return next.toISOString().slice(0, 10);
}

/**
 * How far into the decline we are, 0 before onset and rising to 1 at day 94.
 * A smooth ramp avoids a single-day jump, which is what a real drift looks like.
 */
function declineProgress(day: number, startDay: number): number {
  if (day < startDay) return 0;
  const span = 4; // days from onset to the day-94 scenario
  return clamp((day - startDay + 1) / span, 0, 1);
}

interface DayValues {
  hr: number;
  sys: number;
  dia: number;
  spo2: number;
  glu: number;
  temp: number;
  sleep: number;
  mood: number;
  ex: number;
  water: number;
  kcal: number;
  social: number;
  [optional: string]: number;
}

function generateDay(day: number, rand: () => number, options: GeneratorOptions): DayValues {
  const startDay = options.declineStartDay ?? Number.POSITIVE_INFINITY;
  const p = options.declining ? declineProgress(day, startDay) : 0;

  // Healthy baselines with day-to-day noise. The control profile uses a tighter
  // spread so it stays inside the normal ranges; Sara's healthy month is a
  // little more variable, which is realistic.
  const noise = options.declining ? 0.6 : 0.3;
  const sleep = clamp(7.6 + normal(rand) * 0.5 * noise - 3.1 * p, 3.5, 9.5);
  const mood = clamp(Math.round(7.8 + normal(rand) * 0.7 * noise - 4.8 * p), 1, 10);
  const hr = clamp(70 + normal(rand) * 4 * noise + 28 * p, 45, 130);
  const sys = clamp(116 + normal(rand) * 5 * noise + 19 * p, 80, 180);
  const dia = clamp(74 + normal(rand) * 4 * noise + 14 * p, 50, 120);
  const spo2 = clamp(98 + normal(rand) * 0.8 * noise - 0.5 * p, 90, 100);
  const glu = clamp(88 + normal(rand) * 6 * noise, 55, 160);
  const temp = clamp(36.6 + normal(rand) * 0.2 * noise + 0.2 * p, 35.0, 39.5);
  const ex = clamp(80 + normal(rand) * 12 * noise - 35 * p, 0, 180);
  const water = clamp(2.6 + normal(rand) * 0.4 * noise - 0.5 * p, 0.5, 5);
  const kcal = clamp(2400 + normal(rand) * 200 * noise - 400 * p, 800, 3500);
  const social = clamp(50 + normal(rand) * 15 * noise - 25 * p, 0, 300);

  // Optional metrics are measured on some days only, as on a real mission.
  // Missing means missing: the key is simply absent, never zero.
  const optional: Partial<Record<MetricKey, number>> = {};
  if (rand() < 0.5) optional.spo2 = round(spo2, 0);
  if (rand() < 0.4) optional.rr = round(clamp(16 + normal(rand) * 1.2, 8, 30), 0);
  if (rand() < 0.3) optional.co2 = round(clamp(800 + normal(rand) * 150, 300, 3000), 0);
  if (rand() < 0.3) optional.vision = round(clamp(9 + normal(rand) * 0.5, 1, 10), 0);
  if (rand() < 0.3) optional.cog = round(clamp(9 + normal(rand) * 0.5, 1, 10), 0);

  return {
    hr: round(hr, 0),
    sys: round(sys, 0),
    dia: round(dia, 0),
    spo2: round(spo2, 0),
    glu: round(glu, 0),
    temp: round(temp, 1),
    sleep: round(sleep, 1),
    mood,
    ex: round(ex, 0),
    water: round(water, 1),
    kcal: round(kcal, 0),
    social: round(social, 0),
    ...optional,
  };
}

/**
 * Generate a full mission history. Deterministic for a given profile.
 * Every record is marked `synthetic: true`.
 */
export function generateHistory(profile: CrewProfile): CheckIn[] {
  const { options } = profile;
  const rand = mulberry32(options.seed);
  const startDate = options.startDate ?? '2026-08-11';
  const history: CheckIn[] = [];

  for (let day = 1; day <= options.days; day += 1) {
    const v = generateDay(day, rand, options);
    const values: Partial<Record<MetricKey, number>> = {};
    for (const key of METRIC_KEYS) {
      const value = v[key];
      if (value !== undefined) values[key] = value;
    }
    const meta: Partial<Record<MetricKey, { source: ReadingSource; quality: 'good' }>> = {};
    for (const key of Object.keys(values) as MetricKey[]) {
      meta[key] = { source: 'simulated', quality: 'good' };
    }
    history.push({
      day,
      date: addDays(startDate, day - 1),
      values,
      meta,
      synthetic: true,
    });
  }

  return history;
}

/**
 * The exact day-94 scenario from the problem breakdown, used by the engine
 * tests and the demo. Values are fixed, not generated.
 */
export const SARA_DAY_94: CheckIn = {
  day: 94,
  date: '2026-11-12',
  values: {
    hr: 98,
    sys: 135,
    dia: 88,
    sleep: 4.5,
    mood: 3,
  },
  meta: {
    hr: { source: 'manual', quality: 'manual' },
    sys: { source: 'manual', quality: 'manual' },
    dia: { source: 'manual', quality: 'manual' },
    sleep: { source: 'manual', quality: 'manual' },
    mood: { source: 'manual', quality: 'manual' },
  },
  synthetic: true,
};

/** Convenience: the Sara history with day 94 replaced by the exact scenario. */
export function generateSaraScenario(): CheckIn[] {
  const history = generateHistory(SARA_PROFILE);
  const index = history.findIndex((c) => c.day === SARA_DAY_94.day);
  if (index >= 0) {
    history[index] = { ...SARA_DAY_94 };
  }
  return history;
}
