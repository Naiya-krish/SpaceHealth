/**
 * ScanOverlay: the beam, its trail and the scan status text.
 *
 * Rendered INSIDE the scanner stage (it used to sit after it, outside the
 * stacking context the beam needs). The beam's position comes from `--beam-y`,
 * which the scan loop in useScanSequence.ts writes on the stage, not from an
 * inline style: the figure is centred and letterboxed inside the stage, so a
 * percentage of the stage only lines up with the body if the whole overlay uses
 * the same stage-relative coordinates.
 *
 * The state machine lives in useScanSequence.ts.
 */
import type { ScanPhase } from './useScanSequence';

export interface ScanOverlayProps {
  phase: ScanPhase;
  onSkip: () => void;
}

export function ScanOverlay({ phase, onSkip }: ScanOverlayProps) {
  if (phase === 'idle') return null;
  return (
    <>
      {phase === 'scanning' ? (
        <div className="scan-beam" aria-hidden="true">
          <div className="scan-beam__trail" />
          <div className="scan-beam__core" />
        </div>
      ) : null}
      <div className="scan-status">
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
