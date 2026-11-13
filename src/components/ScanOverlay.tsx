/**
 * ScanOverlay: the beam and the status text drawn over the body figure.
 * The state machine lives in useScanSequence.ts.
 */
import type { ScanPhase } from './useScanSequence';

export interface ScanOverlayProps {
  phase: ScanPhase;
  progress: number;
  onSkip: () => void;
}

export function ScanOverlay({ phase, progress, onSkip }: ScanOverlayProps) {
  if (phase === 'idle') return null;
  return (
    <>
      {phase === 'scanning' ? (
        <div className="scan-beam" style={{ top: `${8 + progress * 84}%` }} aria-hidden="true">
          <div className="scan-beam__trail" style={{ bottom: 0 }} />
        </div>
      ) : null}
      <div className="row" style={{ justifyContent: 'space-between', marginTop: 8 }}>
        <span className="label" aria-hidden="true">
          {phase === 'scanning' ? 'SCAN IN PROGRESS' : 'SCAN COMPLETE'}
        </span>
        {phase === 'scanning' ? (
          <button type="button" className="btn btn--sm btn--ghost" onClick={onSkip}>
            Skip scan
          </button>
        ) : null}
      </div>
    </>
  );
}
