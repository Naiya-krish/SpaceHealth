/**
 * Scan sequence state machine, kept in its own module so the component file
 * only exports components (React Fast Refresh requirement).
 *
 * States: idle -> scanning -> complete. Total 4 to 6 seconds, always skippable
 * (button and Escape). Under reduced motion the final state appears instantly.
 *
 * The scan is PRESENTATION ONLY. It never invents or randomises values: the
 * results come from the real engine and the entered or sensor data.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { content } from '../content';
import type { RegionKey } from '../content/types';

export type ScanPhase = 'idle' | 'scanning' | 'complete';

export const SCAN_DURATION_MS = 4800;

export interface ScanState {
  phase: ScanPhase;
  /** 0 to 1 progress of the beam. */
  progress: number;
  locked: ReadonlySet<RegionKey>;
  start: () => void;
  skip: () => void;
  reset: () => void;
}

/**
 * The scan state machine. `onComplete` fires once when the sequence ends,
 * whether it finished naturally or was skipped.
 */
export function useScanSequence(onComplete: () => void, reducedMotion: boolean): ScanState {
  const [phase, setPhase] = useState<ScanPhase>('idle');
  const [progress, setProgress] = useState(0);
  const [locked, setLocked] = useState<ReadonlySet<RegionKey>>(new Set());
  const frame = useRef<number | null>(null);
  const startedAt = useRef<number>(0);
  const completed = useRef(false);

  const finish = useCallback(() => {
    if (completed.current) return;
    completed.current = true;
    if (frame.current !== null) cancelAnimationFrame(frame.current);
    frame.current = null;
    setProgress(1);
    setLocked(new Set(content.regionOrder));
    setPhase('complete');
    onComplete();
  }, [onComplete]);

  const start = useCallback(() => {
    completed.current = false;
    setLocked(new Set());
    setProgress(0);
    setPhase('scanning');
    if (reducedMotion) {
      // Instant final state with a simple fade.
      finish();
      return;
    }
    startedAt.current = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - startedAt.current) / SCAN_DURATION_MS);
      setProgress(p);
      // Lock regions as the beam passes them, in figure order.
      const order = content.regionOrder;
      const next = new Set<RegionKey>();
      order.forEach((key, index) => {
        if (p >= (index + 1) / (order.length + 1)) next.add(key);
      });
      setLocked(next);
      if (p >= 1) {
        finish();
        return;
      }
      frame.current = requestAnimationFrame(tick);
    };
    frame.current = requestAnimationFrame(tick);
  }, [finish, reducedMotion]);

  const skip = useCallback(() => {
    if (phase === 'scanning') finish();
  }, [finish, phase]);

  const reset = useCallback(() => {
    completed.current = false;
    if (frame.current !== null) cancelAnimationFrame(frame.current);
    frame.current = null;
    setPhase('idle');
    setProgress(0);
    setLocked(new Set());
  }, []);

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

  useEffect(
    () => () => {
      if (frame.current !== null) cancelAnimationFrame(frame.current);
    },
    [],
  );

  return { phase, progress, locked, start, skip, reset };
}
