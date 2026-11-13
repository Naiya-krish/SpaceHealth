/**
 * Sparkline: a tiny 14-day line for a vital tile. Hand-drawn SVG, no library.
 * Decorative: the tile already exposes the value and status as text.
 */
export interface SparklineProps {
  values: number[];
  width?: number;
  height?: number;
  /** Normal range, drawn as a faint band. */
  normal?: readonly [number, number];
  label: string;
}

export function Sparkline({ values, width = 200, height = 26, normal, label }: SparklineProps) {
  const points = values.filter((v) => Number.isFinite(v));
  if (points.length < 2) {
    return <div className="vital-tile__spark" aria-hidden="true" />;
  }

  const pad = 2;
  const min = Math.min(...points, normal ? normal[0] : Infinity);
  const max = Math.max(...points, normal ? normal[1] : -Infinity);
  const span = max - min || 1;
  const x = (i: number) => pad + (i / (points.length - 1)) * (width - pad * 2);
  const y = (v: number) => height - pad - ((v - min) / span) * (height - pad * 2);

  const d = points.map((v, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
  const last = points[points.length - 1]!;

  return (
    <svg
      className="vital-tile__spark"
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
      role="img"
      aria-label={`${label}: last ${points.length} days`}
    >
      {normal ? (
        <rect
          x={0}
          y={y(normal[1])}
          width={width}
          height={Math.max(1, y(normal[0]) - y(normal[1]))}
          fill="var(--ok-soft)"
        />
      ) : null}
      <path d={d} fill="none" stroke="var(--accent)" strokeWidth={1.5} strokeLinejoin="round" />
      <circle cx={x(points.length - 1)} cy={y(last)} r={2} fill="var(--status, var(--accent))" />
    </svg>
  );
}
