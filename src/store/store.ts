/**
 * Application state. Zustand with safe persistence.
 *
 * - Every read and write goes through the try/catch wrappers in storage.ts.
 * - When storage is empty or blocked, the app starts from clearly labeled
 *   synthetic demo data (Sara's 94-day history).
 * - The engine is the only source of status; the store never computes status.
 */
import { create } from 'zustand';
import type { CheckIn, EnvironmentKey, MetricKey, RegionKey } from '../content/types';
import { content } from '../content';
import { evaluateDay, type DayEvaluation } from '../engine';
import { SARA_PROFILE, generateSaraScenario } from '../data/synthetic';
import { readJson, writeJson, isStorageAvailable } from './storage';
import { normaliseHistory, type ExportEnvelope } from './export';

export type Theme = 'dark' | 'light';
export type Palette = 'default' | 'cb-safe';
export type TextScale = 100 | 125 | 150;
export type View =
  'dashboard' | 'checkin' | 'body' | 'trends' | 'actions' | 'report' | 'guide' | 'settings';

export interface PersistedState {
  crewName: string;
  environment: EnvironmentKey;
  history: CheckIn[];
  theme: Theme;
  palette: Palette;
  textScale: TextScale;
  reducedMotion: boolean;
  scanlines: boolean;
  completedActions: Record<string, string[]>;
  selectedRegion: RegionKey;
  view: View;
}

export interface AppState extends PersistedState {
  /** True when the current history is synthetic demo data. */
  synthetic: boolean;
  /** True when storage is unavailable; the app still works. */
  storageBlocked: boolean;
  /** Last storage error, shown in Settings. */
  storageError: string | null;
  /** Set after a scan completes, for the live region. */
  announcement: string;
  /**
   * Time of the last completed scan (hh:mm), shown as "SCAN COMPLETE hh:mm".
   * UI-only and deliberately not persisted, so it cannot leak into exports.
   */
  lastScan: string | null;
  /**
   * One-shot request: open the Body page and play the scan straight away.
   * Cleared as soon as the Body page consumes it.
   */
  autoScan: boolean;

  setCrewName: (name: string) => void;
  setEnvironment: (env: EnvironmentKey) => void;
  setTheme: (theme: Theme) => void;
  setPalette: (palette: Palette) => void;
  setTextScale: (scale: TextScale) => void;
  setReducedMotion: (value: boolean) => void;
  setScanlines: (value: boolean) => void;
  setView: (view: View) => void;
  /** Open the Body page and start the scan as soon as it mounts. */
  goToBodyScan: () => void;
  setLastScan: (at: string | null) => void;
  selectRegion: (region: RegionKey) => void;
  addCheckIn: (values: Partial<Record<MetricKey, number>>, note?: string) => void;
  toggleAction: (actionId: string) => void;
  resetToDemo: () => void;
  clearHistory: () => void;
  announce: (message: string) => void;
  /**
   * Replace the history with an imported, already-validated export.
   * Returns the number of records loaded, so the UI can confirm it.
   */
  importHistory: (data: ExportEnvelope) => number;
  /**
   * Forget the personal baseline history but keep the crew member and settings.
   * The engine recomputes a baseline only when 8 records exist, so after this the
   * app has no personal baseline until the history grows again.
   */
  resetBaseline: () => void;
  /** Re-test storage after the user unblocks it (e.g. leaves private browsing). */
  retryStorage: () => boolean;
}

const DEFAULT_STATE: PersistedState = {
  crewName: SARA_PROFILE.name,
  environment: content.defaultEnvironment,
  history: [],
  theme: 'dark',
  palette: 'default',
  textScale: 100,
  reducedMotion: false,
  scanlines: true,
  completedActions: {},
  selectedRegion: 'brain',
  view: 'dashboard',
};

function demoHistory(): CheckIn[] {
  return generateSaraScenario();
}

function loadPersisted(): {
  state: PersistedState;
  synthetic: boolean;
  blocked: boolean;
  error: string | null;
} {
  const available = isStorageAvailable();
  const result = readJson<Partial<PersistedState>>();
  if (!available || !result.ok) {
    return {
      state: { ...DEFAULT_STATE, history: demoHistory() },
      synthetic: true,
      blocked: !available,
      error: result.error ?? (available ? null : 'Browser storage is blocked'),
    };
  }
  const stored = result.value;
  if (!stored || !Array.isArray(stored.history) || stored.history.length === 0) {
    return {
      state: { ...DEFAULT_STATE, history: demoHistory() },
      synthetic: true,
      blocked: false,
      error: null,
    };
  }
  return {
    state: { ...DEFAULT_STATE, ...stored, history: stored.history },
    synthetic: stored.history.some((c) => c.synthetic),
    blocked: false,
    error: null,
  };
}

function persist(state: AppState): void {
  const payload: PersistedState = {
    crewName: state.crewName,
    environment: state.environment,
    history: state.history,
    theme: state.theme,
    palette: state.palette,
    textScale: state.textScale,
    reducedMotion: state.reducedMotion,
    scanlines: state.scanlines,
    completedActions: state.completedActions,
    selectedRegion: state.selectedRegion,
    view: state.view,
  };
  const result = writeJson(payload);
  if (!result.ok) {
    // Fail soft: keep working in memory.
    useAppStore.setState({ storageError: result.error ?? 'Could not save to browser storage' });
  }
}

const initial = loadPersisted();

export const useAppStore = create<AppState>((set, get) => {
  const update = (patch: Partial<AppState>) => {
    set(patch);
    persist(get());
  };

  return {
    ...initial.state,
    synthetic: initial.synthetic,
    storageBlocked: initial.blocked,
    storageError: initial.error,
    announcement: '',
    lastScan: null,
    autoScan: false,

    setCrewName: (crewName) => update({ crewName }),
    setEnvironment: (environment) => update({ environment }),
    setTheme: (theme) => update({ theme }),
    setPalette: (palette) => update({ palette }),
    setTextScale: (textScale) => update({ textScale }),
    setReducedMotion: (reducedMotion) => update({ reducedMotion }),
    setScanlines: (scanlines) => update({ scanlines }),
    setView: (view) => update({ view }),
    goToBodyScan: () => {
      set({ autoScan: true });
      update({ view: 'body' });
    },
    setLastScan: (lastScan) => set({ lastScan }),
    selectRegion: (selectedRegion) => update({ selectedRegion }),

    addCheckIn: (values, note) => {
      const state = get();
      const lastDay = state.history.reduce((max, c) => Math.max(max, c.day), 0);
      const day = lastDay + 1;
      const date = new Date().toISOString().slice(0, 10);
      const meta: CheckIn['meta'] = {};
      for (const key of Object.keys(values) as MetricKey[]) {
        meta[key] = { source: 'manual', quality: 'manual' };
      }
      const record: CheckIn = { day, date, values, meta, synthetic: false };
      if (note) record.note = note;
      update({ history: [...state.history, record] });
    },

    toggleAction: (actionId) => {
      const state = get();
      const day = String(state.history[state.history.length - 1]?.day ?? 0);
      const done = state.completedActions[day] ?? [];
      const next = done.includes(actionId)
        ? done.filter((id) => id !== actionId)
        : [...done, actionId];
      update({ completedActions: { ...state.completedActions, [day]: next } });
    },

    resetToDemo: () => update({ history: demoHistory(), synthetic: true, completedActions: {} }),

    clearHistory: () => update({ history: [], synthetic: false, completedActions: {} }),

    announce: (announcement) => set({ announcement }),

    importHistory: (data) => {
      const history = normaliseHistory(data.checkIns);
      update({
        history,
        crewName: data.crewName,
        environment: data.environment,
        // An import replaces the history, so per-day action ticks no longer apply.
        completedActions: {},
        synthetic: history.length > 0 && history.every((c) => c.synthetic === true),
      });
      return history.length;
    },

    resetBaseline: () => {
      // A personal baseline is computed from the previous 14 records, so
      // clearing the history is what actually resets it. The crew member,
      // environment and display settings are kept.
      update({ history: [], completedActions: {} });
    },

    retryStorage: () => {
      const available = isStorageAvailable();
      if (available) {
        persist(get());
        set({ storageBlocked: false, storageError: null });
        return true;
      }
      set({ storageBlocked: true, storageError: 'Browser storage is still blocked' });
      return false;
    },
  };
});

/** Evaluate the latest day. Returns null when there is no history. */
export function useLatestEvaluation(): DayEvaluation | null {
  const history = useAppStore((s) => s.history);
  const crewName = useAppStore((s) => s.crewName);
  const environment = useAppStore((s) => s.environment);
  if (history.length === 0) return null;
  return evaluateDay(history, history.length - 1, { crewName, environment });
}

/** Completed action ids for the latest day. */
export function useCompletedActions(): string[] {
  const history = useAppStore((s) => s.history);
  const completed = useAppStore((s) => s.completedActions);
  const day = String(history[history.length - 1]?.day ?? 0);
  return completed[day] ?? [];
}
