/**
 * EcgTrace: a stylised ECG line. The scroll animation is disabled under
 * reduced motion. The trace is decoration; the bpm number is the real value.
 */
export interface EcgTraceProps {
  /** Heart rate in bpm, used for the label only. */
  bpm: number | null;
  reducedMotion: boolean;
}

const BEAT = 'l0,0 l6,0 l2,-10 l2,20 l2,-14 l2,4 l8,0 l6,0 l2,-6 l2,12 l2,-8 l2,2 l8,0';

function buildPath(): string {
  // Two identical halves so the scroll loop is seamless.
  const half = Array.from({ length: 6 }, () => BEAT).join(' ');
  return `M0,28 ${half} ${half}`;
}

export function EcgTrace({ bpm, reducedMotion }: EcgTraceProps) {
  const d = buildPath();
  return (
    <svg
      className="ecg"
      viewBox="0 0 240 56"
      preserveAspectRatio="none"
      role="img"
      aria-label={bpm === null ? 'Heart trace, no reading' : `Heart trace at ${bpm} beats per minute`}
    >
      {[14, 28, 42].map((y) => (
        <line key={y} className="ecg__grid" x1={0} y1={y} x2={240} y2={y} />
      ))}
      <g className={reducedMotion ? undefined : 'ecg__line--scrolling'}>
        <path className="ecg__line" d={d} />
      </g>
    </svg>
  );
}
