/**
 * Phase 4 gate tests: the store must survive a broken storage backend, and
 * export/import must round-trip without losing or inventing data.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useAppStore } from '../store/store';
import {
  MAX_CHECKINS,
  MAX_IMPORT_BYTES,
  exportFileName,
  importData,
  normaliseHistory,
  parseCsv,
  toCsv,
  toJson,
  validateCheckIn,
  type ExportEnvelope,
} from '../store/export';
import { STORAGE_KEY, isStorageAvailable, readJson, removeKey, writeJson } from '../store/storage';
import { generateSaraScenario } from '../data/synthetic';
import type { CheckIn } from '../content/types';

const sample: CheckIn[] = [
  {
    day: 1,
    date: '2026-08-11',
    values: { hr: 70, sys: 118, sleep: 7.5, mood: 8 },
    synthetic: false,
  },
  { day: 2, date: '2026-08-12', values: { hr: 72, temp: 36.6 }, synthetic: false },
  { day: 3, date: '2026-08-13', values: { mood: 6 }, note: 'steady', synthetic: false },
];

const baseInput = {
  crewName: 'Sara',
  environment: 'transit' as const,
  exportedAt: '2026-11-13T08:00:00Z',
  history: sample,
};

// ---------------------------------------------------------------------------
// Safe storage wrappers
// ---------------------------------------------------------------------------

describe('storage wrappers', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('reports storage as available in a normal browser', () => {
    expect(isStorageAvailable()).toBe(true);
  });

  it('round-trips JSON', () => {
    expect(writeJson({ a: 1 }).ok).toBe(true);
    const read = readJson<{ a: number }>();
    expect(read.ok).toBe(true);
    expect(read.value).toEqual({ a: 1 });
  });

  it('returns null (not an error) when nothing is stored', () => {
    const read = readJson();
    expect(read.ok).toBe(true);
    expect(read.value).toBeNull();
  });

  it('returns ok:false on corrupt JSON instead of throwing', () => {
    window.localStorage.setItem(STORAGE_KEY, '{not json');
    const read = readJson();
    expect(read.ok).toBe(false);
    expect(read.value).toBeNull();
    expect(read.error).toBeTruthy();
  });

  it('returns ok:false (never throws) when setItem throws', () => {
    const spy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('QuotaExceededError');
    });
    const result = writeJson({ a: 1 });
    expect(result.ok).toBe(false);
    expect(result.error).toBeTruthy();
    spy.mockRestore();
  });

  it('returns ok:false (never throws) when removeItem throws', () => {
    const spy = vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    const result = removeKey();
    expect(result.ok).toBe(false);
    spy.mockRestore();
  });

  it('reports unavailable when the probe itself throws', () => {
    const spy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('SecurityError');
    });
    expect(isStorageAvailable()).toBe(false);
    spy.mockRestore();
  });
});

// ---------------------------------------------------------------------------
// Simulated storage failure (Phase 4 gate)
// ---------------------------------------------------------------------------

describe('storage failure simulation', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    window.localStorage.clear();
  });

  it('keeps working in memory when every storage call throws', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('SecurityError');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('SecurityError');
    });
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
      throw new DOMException('SecurityError');
    });

    // The app must still be able to add a check-in without throwing.
    const before = useAppStore.getState().history.length;
    expect(() => useAppStore.getState().addCheckIn({ hr: 70, mood: 7 })).not.toThrow();
    expect(useAppStore.getState().history.length).toBe(before + 1);

    // And it must record that saving failed rather than pretending it worked.
    expect(useAppStore.getState().storageError).toBeTruthy();
  });

  it('stores a readable error when a write is rejected mid-session', () => {
    useAppStore.setState({ storageError: null });
    const spy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('QuotaExceededError');
    });
    useAppStore.getState().setCrewName('Mira');
    expect(useAppStore.getState().crewName).toBe('Mira'); // state still updates
    expect(useAppStore.getState().storageError).toMatch(/quota|storage|failed/i);
    spy.mockRestore();
  });

  it('retryStorage reports failure while still blocked, and success after', () => {
    const spy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('SecurityError');
    });
    expect(useAppStore.getState().retryStorage()).toBe(false);
    expect(useAppStore.getState().storageBlocked).toBe(true);

    spy.mockRestore();
    expect(useAppStore.getState().retryStorage()).toBe(true);
    expect(useAppStore.getState().storageBlocked).toBe(false);
    expect(useAppStore.getState().storageError).toBeNull();
  });
});

// ---------------------------------------------------------------------------
// Export
// ---------------------------------------------------------------------------

describe('export', () => {
  it('writes a versioned envelope with every record', () => {
    const envelope = JSON.parse(toJson(baseInput)) as ExportEnvelope;
    expect(envelope.format).toBe('astronaut-health');
    expect(envelope.version).toBe(1);
    expect(envelope.crewName).toBe('Sara');
    expect(envelope.checkIns).toHaveLength(3);
    expect(envelope.synthetic).toBe(false);
  });

  it('labels an all-synthetic export as synthetic', () => {
    const envelope = JSON.parse(
      toJson({ ...baseInput, history: generateSaraScenario() }),
    ) as ExportEnvelope;
    expect(envelope.synthetic).toBe(true);
  });

  it('writes CSV with one row per check-in and empty cells for missing metrics', () => {
    const csv = toCsv(sample);
    const lines = csv.split('\r\n');
    expect(lines[0]).toMatch(/^day,date,note,synthetic,/);
    expect(lines).toHaveLength(4);
    // Day 1 has hr but no temp; the temp cell is empty, never 0.
    const day1 = lines[1]!.split(',');
    expect(day1[0]).toBe('1');
    expect(day1).not.toContain('0');
  });

  it('quotes and escapes fields that contain commas or quotes', () => {
    const tricky: CheckIn[] = [
      { day: 1, date: '2026-08-11', values: { mood: 5 }, note: 'said "fine", then left' },
    ];
    const csv = toCsv(tricky);
    expect(csv).toContain('"said ""fine"", then left"');
  });

  it('produces a safe file name', () => {
    expect(exportFileName('Sara', 'json', '2026-11-13')).toBe(
      'astronaut-health-sara-2026-11-13.json',
    );
    expect(exportFileName('Crew 2 / A', 'csv', '2026-11-13')).toBe(
      'astronaut-health-crew-2-a-2026-11-13.csv',
    );
  });
});

// ---------------------------------------------------------------------------
// Import: validation (untrusted input)
// ---------------------------------------------------------------------------

describe('import validation', () => {
  it('accepts a well-formed record', () => {
    const result = validateCheckIn({ day: 5, hr: 70, mood: 8 }, 1);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.record.day).toBe(5);
      expect(result.record.values.hr).toBe(70);
    }
  });

  it('rejects a record with no valid day', () => {
    expect(validateCheckIn({ hr: 70 }, 1).ok).toBe(false);
    expect(validateCheckIn({ day: 0, hr: 70 }, 1).ok).toBe(false);
    expect(validateCheckIn({ day: -3, hr: 70 }, 1).ok).toBe(false);
  });

  it('drops impossible values instead of clamping them', () => {
    const result = validateCheckIn({ day: 2, hr: 900, mood: 7, temp: 50 }, 1);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.record.values.hr).toBeUndefined();
      expect(result.record.values.temp).toBeUndefined();
      expect(result.record.values.mood).toBe(7);
      expect(result.dropped).toEqual(expect.arrayContaining(['hr', 'temp']));
    }
  });

  it('rejects a record whose every value is impossible', () => {
    expect(validateCheckIn({ day: 2, hr: 900, temp: 50 }, 1).ok).toBe(false);
  });

  it('ignores unknown fields rather than spreading them into state', () => {
    const result = validateCheckIn(
      { day: 1, hr: 70, __proto__: { polluted: true }, evil: '<script>' } as unknown,
      1,
    );
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(Object.keys(result.record)).not.toContain('evil');
      expect(({} as Record<string, unknown>).polluted).toBeUndefined();
    }
  });

  it('caps a very long note', () => {
    const result = validateCheckIn({ day: 1, mood: 5, note: 'x'.repeat(2000) }, 1);
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.record.note!.length).toBe(500);
  });
});

describe('importData: JSON', () => {
  const fallback = { crewName: 'Crew', environment: 'station' as const };

  it('round-trips an exported JSON file exactly', () => {
    const exported = toJson(baseInput);
    const result = importData(exported, 'json', fallback);
    expect(result.ok).toBe(true);
    expect(result.data!.checkIns).toEqual(sample);
    expect(result.data!.crewName).toBe('Sara');
    expect(result.data!.environment).toBe('transit');
  });

  it('refuses an empty file', () => {
    expect(importData('   ', 'json', fallback).ok).toBe(false);
  });

  it('refuses a file that is not JSON', () => {
    const result = importData('not json at all', 'json', fallback);
    expect(result.ok).toBe(false);
    expect(result.errors[0]).toMatch(/not valid JSON/i);
  });

  it('refuses a JSON file from another app', () => {
    const result = importData('{"hello":"world"}', 'json', fallback);
    expect(result.ok).toBe(false);
    expect(result.errors.join(' ')).toMatch(/not an Astronaut Health export/i);
  });

  it('refuses a future export version', () => {
    const future = JSON.parse(toJson(baseInput)) as ExportEnvelope;
    future.version = 99;
    const result = importData(JSON.stringify(future), 'json', fallback);
    expect(result.ok).toBe(false);
    expect(result.errors.join(' ')).toMatch(/Unsupported export version/i);
  });

  it('refuses an oversized file', () => {
    const huge = 'x'.repeat(MAX_IMPORT_BYTES + 1);
    const result = importData(huge, 'json', fallback);
    expect(result.ok).toBe(false);
    expect(result.errors.join(' ')).toMatch(/limit/i);
  });

  it('refuses a file with too many check-ins', () => {
    const many = Array.from({ length: MAX_CHECKINS + 1 }, (_, i) => ({
      day: i + 1,
      date: '2026-08-11',
      values: { mood: 7 },
    }));
    const result = importData(
      JSON.stringify({ format: 'astronaut-health', version: 1, checkIns: many }),
      'json',
      fallback,
    );
    expect(result.ok).toBe(false);
    expect(result.errors.join(' ')).toMatch(/Too many check-ins/i);
  });

  it('warns about, but keeps, the valid records in a mixed file', () => {
    const mixed = JSON.stringify({
      format: 'astronaut-health',
      version: 1,
      crewName: 'Sara',
      environment: 'transit',
      checkIns: [{ day: 1, hr: 70 }, { hr: 80 }, { day: 3, hr: 900, mood: 6 }],
    });
    const result = importData(mixed, 'json', fallback);
    expect(result.ok).toBe(true);
    expect(result.data!.checkIns).toHaveLength(2);
    expect(result.warnings.length).toBeGreaterThan(0);
  });

  it('falls back to the current crew and environment when absent', () => {
    const minimal = JSON.stringify({
      format: 'astronaut-health',
      version: 1,
      checkIns: [{ day: 1, mood: 7 }],
    });
    const result = importData(minimal, 'json', fallback);
    expect(result.ok).toBe(true);
    expect(result.data!.crewName).toBe('Crew');
    expect(result.data!.environment).toBe('station');
  });

  it('refuses an unknown environment instead of trusting it', () => {
    const bad = JSON.stringify({
      format: 'astronaut-health',
      version: 1,
      environment: 'atlantis',
      checkIns: [{ day: 1, mood: 7 }],
    });
    const result = importData(bad, 'json', fallback);
    expect(result.ok).toBe(true);
    expect(result.data!.environment).toBe('station');
  });
});

describe('importData: CSV', () => {
  const fallback = { crewName: 'Crew', environment: 'transit' as const };

  it('round-trips our own CSV export', () => {
    const csv = toCsv(sample);
    const result = importData(csv, 'csv', fallback);
    expect(result.ok).toBe(true);
    expect(result.data!.checkIns).toHaveLength(3);
    expect(result.data!.checkIns[0]!.values.hr).toBe(70);
    expect(result.data!.checkIns[2]!.note).toBe('steady');
  });

  it('parses quoted fields containing commas and newlines', () => {
    const parsed = parseCsv('a,b\r\n"x,y","line1\nline2"');
    expect(parsed.header).toEqual(['a', 'b']);
    expect(parsed.rows[0]).toEqual(['x,y', 'line1\nline2']);
  });

  it('refuses a CSV without a day column', () => {
    const result = importData('hr,mood\n70,8', 'csv', fallback);
    expect(result.ok).toBe(false);
    expect(result.errors.join(' ')).toMatch(/no "day" column/i);
  });

  it('skips unreadable rows but keeps the rest, with warnings', () => {
    const csv = 'day,hr,mood\n1,70,8\nnotaday,70,8\n3,900,6';
    const result = importData(csv, 'csv', fallback);
    expect(result.ok).toBe(true);
    expect(result.data!.checkIns).toHaveLength(2);
    expect(result.warnings.join(' ')).toMatch(/ignored hr/i);
  });

  it('refuses a CSV with no readable rows', () => {
    const result = importData('day,hr\nnotaday,70', 'csv', fallback);
    expect(result.ok).toBe(false);
  });
});

describe('normaliseHistory', () => {
  it('sorts by day and keeps the last record for a duplicate day', () => {
    const result = normaliseHistory([
      { day: 3, date: '2026-08-13', values: { mood: 5 } },
      { day: 1, date: '2026-08-11', values: { mood: 8 } },
      { day: 3, date: '2026-08-13', values: { mood: 7 } },
    ]);
    expect(result.map((r) => r.day)).toEqual([1, 3]);
    expect(result[1]!.values.mood).toBe(7);
  });
});

// ---------------------------------------------------------------------------
// Store integration
// ---------------------------------------------------------------------------

describe('store import and baseline reset', () => {
  beforeEach(() => {
    window.localStorage.clear();
    useAppStore.setState({ history: [], storageError: null, synthetic: false });
  });

  it('importHistory loads the records and reports how many', () => {
    const data = importData(toJson(baseInput), 'json', {
      crewName: 'Crew',
      environment: 'station',
    }).data!;
    const count = useAppStore.getState().importHistory(data);
    expect(count).toBe(3);
    expect(useAppStore.getState().history).toHaveLength(3);
    expect(useAppStore.getState().crewName).toBe('Sara');
    expect(useAppStore.getState().environment).toBe('transit');
  });

  it('importHistory marks an all-synthetic import as synthetic', () => {
    const data = importData(toJson({ ...baseInput, history: generateSaraScenario() }), 'json', {
      crewName: 'Crew',
      environment: 'station',
    }).data!;
    useAppStore.getState().importHistory(data);
    expect(useAppStore.getState().synthetic).toBe(true);
  });

  it('resetBaseline clears the history but keeps crew and settings', () => {
    useAppStore
      .getState()
      .importHistory(
        importData(toJson(baseInput), 'json', { crewName: 'Crew', environment: 'station' }).data!,
      );
    useAppStore.getState().setTheme('light');
    useAppStore.getState().resetBaseline();

    expect(useAppStore.getState().history).toHaveLength(0);
    expect(useAppStore.getState().crewName).toBe('Sara');
    expect(useAppStore.getState().environment).toBe('transit');
    expect(useAppStore.getState().theme).toBe('light');
  });

  it('a stored history survives a persist/read cycle', () => {
    useAppStore
      .getState()
      .importHistory(
        importData(toJson(baseInput), 'json', { crewName: 'Crew', environment: 'station' }).data!,
      );
    const stored = readJson<{ history: CheckIn[] }>();
    expect(stored.ok).toBe(true);
    expect(stored.value!.history).toHaveLength(3);
  });
});
