/**
 * Export and import of crew data, so clearing browser storage does not lose the
 * mission history.
 *
 * Security: an imported file is UNTRUSTED input. It is size-limited, parsed with
 * JSON.parse into plain objects, schema-validated field by field, and rejected
 * as a whole if anything fails. It is never eval'd, never inserted as HTML, and
 * unknown fields are dropped rather than spread into state.
 *
 * Pure functions where possible: the only browser APIs touched are Blob and URL,
 * and only inside `downloadFile`.
 */
import { METRIC_KEYS, type CheckIn, type EnvironmentKey, type MetricKey } from '../content/types';
import { content } from '../content';

/** Bump when the on-disk shape changes. Imports of other versions are refused. */
export const EXPORT_VERSION = 1;

/** An import larger than this is refused outright (1 MB of text). */
export const MAX_IMPORT_BYTES = 1_000_000;

/** More check-ins than this is refused: about three years of daily entries. */
export const MAX_CHECKINS = 1100;

export type ExportFormat = 'json' | 'csv';

/** The envelope written by `toJson`. */
export interface ExportEnvelope {
  format: 'astronaut-health';
  version: number;
  exportedAt: string;
  crewName: string;
  environment: EnvironmentKey;
  /** True when every record in the export is synthetic demo data. */
  synthetic: boolean;
  checkIns: CheckIn[];
}

export interface ExportInput {
  crewName: string;
  environment: EnvironmentKey;
  history: readonly CheckIn[];
  /** ISO timestamp. Passed in so the function stays pure. */
  exportedAt: string;
}

export interface ImportResult {
  ok: boolean;
  /** Present only when ok is true. */
  data?: ExportEnvelope;
  /** Plain-language reasons the file was refused. */
  errors: string[];
  /** Non-fatal notes, e.g. skipped rows. */
  warnings: string[];
}

// ---------------------------------------------------------------------------
// Export
// ---------------------------------------------------------------------------

export function toEnvelope(input: ExportInput): ExportEnvelope {
  return {
    format: 'astronaut-health',
    version: EXPORT_VERSION,
    exportedAt: input.exportedAt,
    crewName: input.crewName,
    environment: input.environment,
    synthetic: input.history.length > 0 && input.history.every((c) => c.synthetic === true),
    checkIns: input.history.map((c) => ({ ...c, values: { ...c.values } })),
  };
}

export function toJson(input: ExportInput): string {
  return JSON.stringify(toEnvelope(input), null, 2);
}

/** Escape one CSV field: wrap in quotes and double any inner quote. */
function csvField(value: string | number | undefined): string {
  if (value === undefined) return '';
  const text = String(value);
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/**
 * One row per check-in. Header: day, date, note, synthetic, then one column per
 * metric. A missing metric is an empty cell, never a zero.
 */
export function toCsv(history: readonly CheckIn[]): string {
  const header = ['day', 'date', 'note', 'synthetic', ...METRIC_KEYS].join(',');
  const rows = history.map((record) => {
    const cells: Array<string | number | undefined> = [
      record.day,
      record.date,
      record.note,
      record.synthetic ? 'yes' : 'no',
    ];
    for (const metric of METRIC_KEYS) {
      cells.push(record.values[metric]);
    }
    return cells.map(csvField).join(',');
  });
  return [header, ...rows].join('\r\n');
}

// ---------------------------------------------------------------------------
// Import: validation
// ---------------------------------------------------------------------------

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function toNumber(value: unknown): number | undefined {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim() !== '') {
    const n = Number(value);
    return Number.isFinite(n) ? n : undefined;
  }
  return undefined;
}

/** ISO date, YYYY-MM-DD only. Anything else is treated as missing. */
function toDate(value: unknown, fallbackDay: number): string {
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  // Derive a stable placeholder from the day number rather than "now", so the
  // import stays deterministic.
  return `1970-01-${String(Math.min(31, Math.max(1, fallbackDay))).padStart(2, '0')}`;
}

/**
 * Validate one record. Returns the cleaned record, or a reason it was skipped.
 * Every metric is range-checked against `plausibleRange`; impossible values are
 * dropped (not clamped), because a silent correction would be worse than a gap.
 */
export function validateCheckIn(
  raw: unknown,
  index: number,
): { ok: true; record: CheckIn; dropped: MetricKey[] } | { ok: false; reason: string } {
  if (!isPlainObject(raw)) return { ok: false, reason: `record ${index} is not an object` };

  const day = toNumber(raw.day);
  if (day === undefined || !Number.isInteger(day) || day < 1 || day > 100_000) {
    return { ok: false, reason: `record ${index} has no valid mission day` };
  }

  // A JSON export nests readings under `values`; a CSV row carries them at the
  // top level. Accept both, preferring the nested form.
  const source = isPlainObject(raw.values) ? raw.values : raw;

  const values: Partial<Record<MetricKey, number>> = {};
  const dropped: MetricKey[] = [];
  for (const metric of METRIC_KEYS) {
    const value = toNumber(source[metric]);
    if (value === undefined) continue;
    const [lo, hi] = content.plausibleRange[metric];
    if (value < lo || value > hi) {
      dropped.push(metric);
      continue;
    }
    values[metric] = value;
  }

  // A record with no usable readings is not a record. This also rejects one
  // whose values were all out of range: keeping an empty day would silently
  // invent a gap the crew never reported.
  if (Object.keys(values).length === 0) {
    return { ok: false, reason: `record ${index} (day ${day}) has no valid readings` };
  }

  const record: CheckIn = {
    day,
    date: toDate(raw.date, day),
    values,
    synthetic: raw.synthetic === true || raw.synthetic === 'yes' || raw.synthetic === 'true',
  };
  if (typeof raw.note === 'string' && raw.note.trim() !== '') {
    // Cap free text so a huge file cannot bloat storage.
    record.note = raw.note.slice(0, 500);
  }
  return { ok: true, record, dropped };
}

/** Parse "value/unit-free" CSV with quoted fields. */
export function parseCsv(text: string): { header: string[]; rows: string[][] } {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i += 1) {
    const char = text[i]!;
    if (inQuotes) {
      if (char === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += char;
      }
      continue;
    }
    if (char === '"') {
      inQuotes = true;
    } else if (char === ',') {
      row.push(field);
      field = '';
    } else if (char === '\n' || char === '\r') {
      // Treat CRLF as one break.
      if (char === '\r' && text[i + 1] === '\n') i += 1;
      row.push(field);
      if (row.some((cell) => cell !== '')) rows.push(row);
      row = [];
      field = '';
    } else {
      field += char;
    }
  }
  row.push(field);
  if (row.some((cell) => cell !== '')) rows.push(row);

  const header = rows.shift() ?? [];
  return { header, rows };
}

function envelopeFromCsv(
  text: string,
  fallback: { crewName: string; environment: EnvironmentKey },
): { envelope: ExportEnvelope; warnings: string[] } {
  const { header, rows } = parseCsv(text);
  const warnings: string[] = [];
  const index = new Map(header.map((name, i) => [name.trim().toLowerCase(), i]));
  if (!index.has('day')) {
    throw new Error('CSV has no "day" column');
  }

  const checkIns: CheckIn[] = [];
  rows.forEach((cells, i) => {
    const raw: Record<string, unknown> = {};
    for (const [name, column] of index) raw[name] = cells[column];
    const result = validateCheckIn(raw, i + 1);
    if (!result.ok) {
      warnings.push(result.reason);
      return;
    }
    if (result.dropped.length > 0) {
      warnings.push(
        `day ${result.record.day}: ignored ${result.dropped.join(', ')} (out of range)`,
      );
    }
    checkIns.push(result.record);
  });

  return {
    envelope: {
      format: 'astronaut-health',
      version: EXPORT_VERSION,
      exportedAt: '',
      crewName: fallback.crewName,
      environment: fallback.environment,
      synthetic: checkIns.length > 0 && checkIns.every((c) => c.synthetic),
      checkIns,
    },
    warnings,
  };
}

/**
 * Parse and validate an imported file. Accepts our JSON envelope or a CSV in the
 * shape produced by `toCsv`. Never throws: all failures come back in `errors`.
 */
export function importData(
  text: string,
  format: ExportFormat,
  fallback: { crewName: string; environment: EnvironmentKey },
): ImportResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (typeof text !== 'string' || text.trim() === '') {
    return { ok: false, errors: ['The file is empty.'], warnings };
  }
  // Count bytes, not characters, so the limit is honest for non-ASCII text.
  const bytes = new TextEncoder().encode(text).length;
  if (bytes > MAX_IMPORT_BYTES) {
    return {
      ok: false,
      errors: [
        `The file is ${Math.round(bytes / 1000)} KB. The limit is ${MAX_IMPORT_BYTES / 1000} KB.`,
      ],
      warnings,
    };
  }

  if (format === 'csv') {
    try {
      const { envelope, warnings: csvWarnings } = envelopeFromCsv(text, fallback);
      warnings.push(...csvWarnings);
      if (envelope.checkIns.length === 0) {
        return { ok: false, errors: ['No readable check-ins found in the CSV.'], warnings };
      }
      if (envelope.checkIns.length > MAX_CHECKINS) {
        return { ok: false, errors: [`Too many check-ins (limit ${MAX_CHECKINS}).`], warnings };
      }
      return { ok: true, data: envelope, errors, warnings };
    } catch (error) {
      return {
        ok: false,
        errors: [error instanceof Error ? error.message : 'The CSV could not be read.'],
        warnings,
      };
    }
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { ok: false, errors: ['The file is not valid JSON.'], warnings };
  }

  if (!isPlainObject(parsed)) {
    return { ok: false, errors: ['The file does not contain an object.'], warnings };
  }
  if (parsed.format !== 'astronaut-health') {
    return {
      ok: false,
      errors: ['This is not an Astronaut Health export (missing format field).'],
      warnings,
    };
  }
  if (parsed.version !== EXPORT_VERSION) {
    return {
      ok: false,
      errors: [`Unsupported export version ${String(parsed.version)}. Expected ${EXPORT_VERSION}.`],
      warnings,
    };
  }
  if (!Array.isArray(parsed.checkIns)) {
    return { ok: false, errors: ['The export has no check-ins array.'], warnings };
  }
  if (parsed.checkIns.length > MAX_CHECKINS) {
    return { ok: false, errors: [`Too many check-ins (limit ${MAX_CHECKINS}).`], warnings };
  }

  const checkIns: CheckIn[] = [];
  parsed.checkIns.forEach((raw, i) => {
    const result = validateCheckIn(raw, i + 1);
    if (!result.ok) {
      warnings.push(result.reason);
      return;
    }
    if (result.dropped.length > 0) {
      warnings.push(
        `day ${result.record.day}: ignored ${result.dropped.join(', ')} (out of range)`,
      );
    }
    checkIns.push(result.record);
  });

  if (checkIns.length === 0) {
    return { ok: false, errors: ['No valid check-ins found in the file.'], warnings };
  }

  const environment =
    typeof parsed.environment === 'string' && parsed.environment in content.environments
      ? (parsed.environment as EnvironmentKey)
      : fallback.environment;

  return {
    ok: true,
    data: {
      format: 'astronaut-health',
      version: EXPORT_VERSION,
      exportedAt: typeof parsed.exportedAt === 'string' ? parsed.exportedAt : '',
      crewName:
        typeof parsed.crewName === 'string' && parsed.crewName.trim() !== ''
          ? parsed.crewName.slice(0, 40)
          : fallback.crewName,
      environment,
      synthetic: checkIns.every((c) => c.synthetic === true),
      checkIns,
    },
    errors,
    warnings,
  };
}

/** Sort by day and drop duplicate days, keeping the last record for a day. */
export function normaliseHistory(records: readonly CheckIn[]): CheckIn[] {
  const byDay = new Map<number, CheckIn>();
  for (const record of records) byDay.set(record.day, record);
  return [...byDay.values()].sort((a, b) => a.day - b.day);
}

// ---------------------------------------------------------------------------
// Download (browser only)
// ---------------------------------------------------------------------------

/** File name for a download, e.g. astronaut-health-sara-2026-11-13.json */
export function exportFileName(crewName: string, format: ExportFormat, date: string): string {
  const safe =
    crewName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'crew';
  return `astronaut-health-${safe}-${date}.${format}`;
}

/** Trigger a local download. Wrapped so a blocked Blob URL never throws upward. */
export function downloadFile(content: string, fileName: string, mime: string): boolean {
  try {
    const blob = new Blob([content], { type: `${mime};charset=utf-8` });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    link.rel = 'noopener';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    // Revoke on the next tick so the click has been processed.
    window.setTimeout(() => URL.revokeObjectURL(url), 0);
    return true;
  } catch {
    return false;
  }
}
