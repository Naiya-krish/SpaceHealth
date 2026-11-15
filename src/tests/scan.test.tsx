/**
 * Scan sequence: on the Body page, pressing Start scan must move the scanner
 * through idle -> scanning -> complete, and must finish inside 6 seconds. The
 * animation is driven by requestAnimationFrame + performance.now, so the test
 * mocks both and advances time by hand.
 *
 * The scan lives on /body (the Dashboard shows only a still preview), so the
 * store is put on the body view; the page header's Start scan button is the
 * trigger.
 */
import { describe, expect, it, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, act, fireEvent } from '@testing-library/react';
import { App } from '../App';
import { useAppStore } from '../store/store';
import { generateSaraScenario } from '../data/synthetic';
import { SCAN_DURATION_MS, SCAN_MAX_MS } from '../components/useScanSequence';

/** A frame loop the test drives: `advance(ms)` runs every queued rAF callback. */
function installFrameClock() {
  let now = 0;
  let nextId = 1;
  const callbacks = new Map<number, FrameRequestCallback>();

  vi.spyOn(performance, 'now').mockImplementation(() => now);
  vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
    const id = nextId++;
    callbacks.set(id, cb);
    return id;
  });
  vi.stubGlobal('cancelAnimationFrame', (id: number) => callbacks.delete(id));

  return {
    advance(ms: number) {
      const target = now + ms;
      // 16ms frames, running whatever is queued, until `target` is reached.
      while (now < target && callbacks.size > 0) {
        now = Math.min(target, now + 16);
        for (const [id, cb] of [...callbacks]) {
          if (!callbacks.has(id)) continue;
          callbacks.delete(id);
          act(() => cb(now));
        }
      }
      now = target;
    },
  };
}

/** Clicks use fireEvent: user-event runs its own timers and this suite owns the clock. */
function startScan() {
  fireEvent.click(screen.getByRole('button', { name: /^(start|replay) scan$/i }));
}

function neutralStore(reducedMotion: boolean, view: 'body' | 'dashboard' = 'body') {
  useAppStore.setState({
    crewName: 'Sara',
    environment: 'transit',
    history: [
      { day: 1, date: '2026-08-01', values: { hr: 70, sys: 118, dia: 76, sleep: 7.5, mood: 8, ex: 70 } },
    ],
    theme: 'dark',
    palette: 'default',
    textScale: 100,
    reducedMotion,
    scanlines: true,
    completedActions: {},
    selectedRegion: 'brain',
    view,
    synthetic: true,
    storageBlocked: false,
    storageError: null,
    announcement: '',
    lastScan: null,
    autoScan: false,
  });
}

const stage = () => document.querySelector<HTMLElement>('.scanner__stage');

describe('scan sequence', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  // Renders the whole app and steps ~5 s of frames 16 ms at a time, so it needs
  // more than the 5 s default when the suite runs in parallel.
  it('moves idle -> scanning -> complete within 6 seconds, with the beam and locks visible', { timeout: 20000 }, () => {
    const clock = installFrameClock();
    neutralStore(false);
    render(<App />);

    expect(stage()).not.toBeNull();
    expect(stage()!.dataset.scanState).toBe('idle');

    startScan();

    // The click is wired and the state machine entered `scanning`.
    expect(stage()!.dataset.scanState).toBe('scanning');
    expect(document.querySelector('.scan-beam')).not.toBeNull();

    clock.advance(SCAN_DURATION_MS / 2);

    // Half way: the beam is on the figure and at least one region has locked.
    expect(stage()!.style.getPropertyValue('--beam-y')).toMatch(/%$/);
    expect(stage()!.dataset.locked?.length ?? 0).toBeGreaterThan(0);
    const midway = Number(stage()!.dataset.scanProgress);
    expect(midway).toBeGreaterThan(0);
    expect(midway).toBeLessThan(1);

    clock.advance(SCAN_DURATION_MS);

    expect(stage()!.dataset.scanState).toBe('complete');
    expect(stage()!.dataset.scanProgress).toBe('1.000');
    expect(stage()!.dataset.locked).toBe('brain immune heart bones metabolism');
    expect(document.querySelector('.scan-beam')).toBeNull();
    expect(SCAN_DURATION_MS).toBeLessThanOrEqual(SCAN_MAX_MS);
    expect(SCAN_MAX_MS).toBeLessThanOrEqual(6000);
    // The result is announced once, for the live region.
    expect(useAppStore.getState().announcement).toMatch(/Scan complete\. Overall status:/);
  });

  it('completes instantly, without a beam, when the in-app Motion toggle is off', () => {
    neutralStore(true);
    render(<App />);

    startScan();

    expect(stage()!.dataset.scanState).toBe('complete');
    expect(document.querySelector('.scan-beam')).toBeNull();
  });

  it('plays the scan when the OS asks for reduced motion but Motion is on', () => {
    // A Windows "show animations off" profile: the OS media query is reduced.
    vi.stubGlobal(
      'matchMedia',
      vi.fn().mockImplementation((query: string) => ({
        matches: query.includes('prefers-reduced-motion'),
        media: query,
        addEventListener: () => { },
        removeEventListener: () => { },
        addListener: () => { },
        removeListener: () => { },
        onchange: null,
        dispatchEvent: () => false,
      })),
    );
    const clock = installFrameClock();
    neutralStore(false);
    render(<App />);

    startScan();

    // The in-app toggle is the source of truth, so the beam still runs.
    expect(stage()!.dataset.scanState).toBe('scanning');
    clock.advance(1000);
    expect(document.querySelector('.scan-beam')).not.toBeNull();
    clock.advance(SCAN_DURATION_MS);
    expect(stage()!.dataset.scanState).toBe('complete');
  });

  it('skips to the final state on Escape', () => {
    installFrameClock();
    neutralStore(false);
    render(<App />);

    startScan();
    expect(stage()!.dataset.scanState).toBe('scanning');

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(stage()!.dataset.scanState).toBe('complete');
  });

  it('finishes through the safety timer even if no frame ever arrives', () => {
    vi.useFakeTimers();
    // A throttled tab or a stalled compositor: rAF is never called back.
    vi.stubGlobal('requestAnimationFrame', () => 1);
    neutralStore(false);
    render(<App />);

    startScan();
    expect(stage()!.dataset.scanState).toBe('scanning');
    act(() => {
      vi.advanceTimersByTime(SCAN_MAX_MS);
    });
    expect(stage()!.dataset.scanState).toBe('complete');
    vi.useRealTimers();
  });

  it('renders the Sara scenario values in the callouts (no fabricated numbers)', () => {
    useAppStore.setState({
      history: generateSaraScenario(),
      reducedMotion: true,
      selectedRegion: 'brain',
      view: 'body',
      announcement: '',
    });
    render(<App />);
    const callouts = [...document.querySelectorAll('.callout')].map((c) => c.textContent ?? '');
    expect(callouts.some((t) => t.includes('4.5 h'))).toBe(true);
    expect(callouts.some((t) => t.includes('135'))).toBe(true);
  });
});
