/**
 * Scan sequence state machine, kept in its own module so the component file
 * only exports components (React Fast Refresh requirement).
 *
 * States: idle -> scanning -> complete. Total 4 to 6 seconds, always skippable
 * (button and Escape). With Motion off the final state appears instantly.
 *
 * The scan is PRESENTATION ONLY. It never invents or randomises values: the
 * results come from the real engine and the entered or sensor data.
 *
 * Progress is driven from JavaScript, not from CSS keyframes: a
 * requestAnimationFrame loop writes `--scan` (0 to 1) on the stage element that
 * owns the ref, so the beam, the reveal and the lock-ons all read the same
 * number. That keeps the animation reliable even when a browser profile or an
 * extension suppresses CSS animations.
 */
import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { BODY_HOTSPOTS, SCAN_BOTTOM, SCAN_TOP } from '../config/bodyHotspots';
import type { RegionKey } from '../content/types';

export type ScanPhase = 'idle' | 'scanning' | 'complete';

/** A short initialise, then the beam, then a beat to settle the result. */
export const SCAN_DURATION_MS = 5200;
/** The scan never runs longer than this, even if a frame is dropped. */
export const SCAN_MAX_MS = 6000;
/** The beam starts and ends just outside the figure, head to feet. */
const BEAM_START = SCAN_TOP * 100;
const BEAM_END = SCAN_BOTTOM * 100;
/** Ease in/out, so the beam accelerates away from the head and settles at the feet. */
function ease(t: number): number {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

export interface ScanState {
  phase: ScanPhase;
  /** 0 to 1 progress of the sequence. */
  progress: number;
  locked: ReadonlySet<RegionKey>;
  start: () => void;
  skip: () => void;
  reset: () => void;
}

/**
/**
 * A region locks when the beam has passed its own hotspot y, read from the one
 * hotspot config (src/config/bodyHotspots.ts). No region locks before the beam
 * has crossed it.
 */
const LOCK_AT: Array<[RegionKey, number]> = (['brain', 'immune', 'heart', 'bones', 'metabolism'] as RegionKey[]).map(
  (key) => [key, BODY_HOTSPOTS[key].y / 100],
);

function beamAt(progress: number): number {
  return BEAM_START + (BEAM_END - BEAM_START) * ease(progress);
}

/**
 * The figure box inside the stage, as percentages of the stage.
 *
 * Measured from the real `.figure` element rather than derived from an assumed
 * ratio: the box and the image have the same 440:1296 shape, but the stage is
 * wider, so the figure is a centred strip with space at the sides. The earlier
 * version guessed the box from the stage width and drifted off the body, the
 * same mistake that put the hotspots off their organs.
 */
function figureBounds(stage: HTMLElement | null): { top: number; height: number } {
  if (!stage) return { top: 0, height: 100 };
  const bounds = stage.getBoundingClientRect();
  if (!bounds.width || !bounds.height) return { top: 0, height: 100 };
  const figure = stage.querySelector<HTMLElement>('.figure');
  const box = figure?.getBoundingClientRect();
  if (!box || !box.height) {
    // No figure box (a still preview or a bare stage): the whole stage is the
    // best available frame.
    return { top: 0, height: 100 };
  }
  const fraction = Math.max(0, Math.min(1, box.height / bounds.height));
  return { top: ((1 - fraction) / 2) * 100, height: fraction * 100 };
}

/**
 * The scan state machine. `onComplete` fires once when the sequence ends,
 * whether it finished naturally or was skipped.
 *
 * `motionEnabled` comes from the in-app Motion toggle, which is the source of
 * truth: Motion on plays the scan even when the OS asks for reduced motion.
 * When Motion is off the final state appears instantly.
 */
export function useScanSequence(
  onComplete: () => void,
  motionEnabled: boolean,
  stageRef?: RefObject<HTMLElement | null>,
): ScanState {
  const [phase, setPhase] = useState<ScanPhase>('idle');
  const [progress, setProgress] = useState(0);
  const [locked, setLocked] = useState<ReadonlySet<RegionKey>>(() => new Set());
  const frame = useRef<number | null>(null);
  const startedAt = useRef<number>(0);
  const completed = useRef(false);
  /** Mirror of `phase` for the animation loop, which must not re-subscribe. */
  const scanning = useRef(false);
  const onCompleteRef = useRef(onComplete);

  // Keep the latest callback without writing the ref during render.
  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  /** Publish progress to the DOM so the visuals and the tests can read it. */
  const publish = useCallback(
    (p: number, lockedNow: ReadonlySet<RegionKey>, done = false) => {
      const stage = stageRef?.current;
      if (!stage) return;
      const { top, height } = figureBounds(stage);
      const beam = done ? BEAM_END : beamAt(p);
      // Beam: head to toe, in stage coordinates (used by the status text).
      const beamStage = top + (height * beam) / 100;
      // Reveal: the same point inside the figure box, so the image is uncovered
      // exactly where the beam has passed (clip-path: inset(0 0 X% 0)).
      const hiddenBelow = 100 - (done ? 100 : beam);
      stage.style.setProperty('--scan', (done ? 1 : p).toFixed(4));
      stage.style.setProperty('--beam-y', `${beamStage.toFixed(2)}%`);
      stage.style.setProperty('--beam-in-figure', `${beam.toFixed(2)}%`);
      stage.style.setProperty('--reveal-clip', `${Math.max(0, hiddenBelow).toFixed(2)}%`);
      // A custom property rather than a data attribute: one write, no mutation
      // of the stage node's dataset, and CSS can read it directly.
      stage.style.setProperty('--scan-locked', [...lockedNow].join(' '));
    },
    [stageRef],
  );

  const finish = useCallback(() => {
    if (!scanning.current) return;
    scanning.current = false;
    if (frame.current !== null) cancelAnimationFrame(frame.current);
    frame.current = null;
    setProgress(1);
    setLocked(new Set(LOCK_AT.map(([key]) => key)));
    setPhase('complete');
    publish(1, new Set(LOCK_AT.map(([key]) => key)), true);
    // The announcement lives in the caller; guarantee it fires exactly once
    // per scan, whichever way the scan ended.
    if (!completed.current) {
      completed.current = true;
      onCompleteRef.current();
    }
  }, [publish]);

  const start = useCallback(() => {
    if (scanning.current) return;
    completed.current = false;
    scanning.current = true;
    setLocked(new Set());
    setProgress(0);
    setPhase('scanning');
    publish(0, new Set());
    if (!motionEnabled) {
      // Instant final state with a simple fade.
      finish();
      return;
    }
    startedAt.current = performance.now();
    const tick = (now: number) => {
      // A dropped or throttled frame must never leave the scan hanging.
      const p = Math.min(1, Math.max(0, (now - startedAt.current) / SCAN_DURATION_MS));
      const beam = beamAt(p);
      const next = new Set<RegionKey>();
      for (const [key, y] of LOCK_AT) {
        if (beam / 100 >= y) next.add(key);
      }
      setProgress(p);
      setLocked(next);
      publish(p, next);
      if (p >= 1) {
        finish();
        return;
      }
      frame.current = requestAnimationFrame(tick);
    };
    frame.current = requestAnimationFrame(tick);
  }, [finish, motionEnabled, publish]);

  const skip = useCallback(() => {
    if (scanning.current) finish();
  }, [finish]);

  const reset = useCallback(() => {
    scanning.current = false;
    completed.current = false;
    if (frame.current !== null) cancelAnimationFrame(frame.current);
    frame.current = null;
    setPhase('idle');
    setProgress(0);
    setLocked(new Set());
    publish(0, new Set());
  }, [publish]);

  // Escape skips the scan.
  useEffect(() => {
    if (phase !== 'scanning') return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') skip();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, skip]);

  // Pause when the tab is hidden: finish immediately rather than run in the
  // background, so the user never returns to a half-played animation.
  useEffect(() => {
    if (phase !== 'scanning') return;
    const onVisibility = () => {
      if (document.hidden) finish();
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, [phase, finish]);

  // A safety net: if rAF stops firing (throttled tab, a stalled compositor) the
  // scan still completes and the announcement still happens on time.
  useEffect(() => {
    if (phase !== 'scanning') return;
    const id = window.setTimeout(finish, SCAN_MAX_MS);
    return () => window.clearTimeout(id);
  }, [phase, finish]);

  useEffect(
    () => () => {
      scanning.current = false;
      if (frame.current !== null) cancelAnimationFrame(frame.current);
    },
    [],
  );

  return { phase, progress, locked, start, skip, reset };
}
